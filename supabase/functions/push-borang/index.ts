// Hantar notis Web Push kepada semua telefon owner bila borang baru masuk.
// Deploy dengan Verify JWT = OFF. Secret: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT')!,
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!
);

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  let id: unknown;
  try { id = (await req.json()).id; } catch { return json({ r: 'bad-json' }, 400); }
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return json({ r: 'bad-id' }, 400);

  const { data: row } = await sb.from('inquiries').select('name,biz').eq('id', id).maybeSingle();
  if (!row) return json({ r: 'no-borang' }, 404);

  const { data: subs } = await sb.from('push_subs').select('endpoint,p256dh,auth');
  const payload = JSON.stringify({
    title: '📝 Borang baru dari Aleeyaa Studio',
    body: `${row.biz || row.name} · tekan untuk lihat`,
    url: '/demo/sistem-pengurusan/owner/'
  });

  let sent = 0;
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
      sent++;
    } catch (e) {
      // Langganan dah tak sah (telefon dah buang notis): padam.
      if (e.statusCode === 404 || e.statusCode === 410) await sb.from('push_subs').delete().eq('endpoint', s.endpoint);
    }
  }));
  return json({ sent });
});
