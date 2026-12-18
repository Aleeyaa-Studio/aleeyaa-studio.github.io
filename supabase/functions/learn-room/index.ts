// Learning Room: semak link peribadi pembeli, kemudian pulangkan bahan berbayar.
// Deploy dengan Verify JWT = OFF (token dalam link itulah kuncinya).
// Bahan berbayar hanya keluar bila: akses aktif + order dibayar penuh + bukan Batal + produk diterbitkan.
// PDF / video = signed URL bertempoh dari bucket peribadi. Tiada rahsia dalam kod frontend.
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const BUCKET = 'learn-private';
const PDF_TTL = 600;    // 10 minit
const VIDEO_TTL = 3600; // 1 jam

const ALLOW = [/^https:\/\/aleeyaa-studio\.github\.io$/, /^https:\/\/aleeyaa-studio\.pages\.dev$/,
  /^https:\/\/[a-z0-9-]+\.aleeyaa-studio\.pages\.dev$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOW.some(r => r.test(o)) ? o : 'https://aleeyaa-studio.github.io',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Vary': 'Origin'
  };
}
const send = (req: Request, o: unknown, status = 200) =>
  new Response(JSON.stringify(o), {
    status,
    headers: { ...cors(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
// Satu mesej sahaja untuk semua kegagalan: tak bocor sama ada order / link wujud.
const deny = (req: Request, why: string) => { console.log('learn-room tolak:', why); return send(req, { ok: false }, 403); };

async function sha256hex(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const fileName = (t: string) => (t.replace(/[^A-Za-z0-9 ]+/g, '').trim().replace(/\s+/g, '_') || 'ebook') + '.pdf';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== 'POST') return send(req, { ok: false }, 405);

  let slug: unknown, token: unknown;
  try { ({ slug, token } = await req.json()); } catch { return deny(req, 'bad-json'); }
  if (typeof slug !== 'string' || !/^[a-z0-9-]{2,60}$/.test(slug)) return deny(req, 'bad-slug');
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(token)) return deny(req, 'bad-token');

  const { data: a, error } = await sb.from('learn_access')
    .select('id,status,use_count,orders(paid,status),learn_products(slug,title,subtitle,edition,cover_url,prompt,pdf_path,video_path,published)')
    .eq('token_hash', await sha256hex(token)).maybeSingle();
  if (error) { console.error('learn-room db:', error.message); return send(req, { ok: false, r: 'ralat' }, 500); }
  if (!a) return deny(req, 'tiada-token');
  const o = a.orders as { paid: boolean; status: string } | null;
  const lp = a.learn_products as Record<string, any> | null;
  if (a.status !== 'aktif') return deny(req, 'ditarik');
  if (!o || !o.paid || o.status === 'Batal') return deny(req, 'belum-bayar');
  if (!lp || !lp.published || lp.slug !== slug) return deny(req, 'produk');

  const sign = async (path: string | null, ttl: number, download?: string) => {
    if (!path) return null;
    const { data, error: e } = await sb.storage.from(BUCKET).createSignedUrl(path, ttl, download ? { download } : undefined);
    if (e) { console.error('learn-room sign:', path, e.message); return null; }
    return data.signedUrl;
  };
  const [pdfView, pdfDownload, video] = await Promise.all([
    sign(lp.pdf_path, PDF_TTL),
    sign(lp.pdf_path, PDF_TTL, fileName(lp.title)),
    sign(lp.video_path, VIDEO_TTL)
  ]);

  // Rekod penggunaan (tak menghalang jawapan kalau gagal)
  sb.from('learn_access').update({ last_used_at: new Date().toISOString(), use_count: (a.use_count || 0) + 1 }).eq('id', a.id)
    .then(({ error: e }) => { if (e) console.error('learn-room guna:', e.message); });

  return send(req, {
    ok: true,
    title: lp.title, subtitle: lp.subtitle, edition: lp.edition, cover: lp.cover_url,
    prompt: lp.prompt || '',
    pdf: pdfView ? { view: pdfView, download: pdfDownload, ttl: PDF_TTL } : null,
    video: video ? { url: video, ttl: VIDEO_TTL } : null
  });
});
