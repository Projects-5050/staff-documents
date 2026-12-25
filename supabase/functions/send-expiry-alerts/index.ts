// Supabase Edge Function: sends expiry alerts at 60, 30 and 7 days before expiry.
// Schedule it daily (pg_cron or Supabase Dashboard → Cron) — NOT deployed yet.
// Requires secrets: RESEND_API_KEY, ALERT_FROM_EMAIL, ALERT_TO_EMAILS (comma-separated)

import { createClient } from 'jsr:@supabase/supabase-js@2';

const THRESHOLDS = [60, 30, 7] as const;

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { data: docs, error } = await supabase
    .from('documents_status_v')
    .select('id, doc_type, doc_number, expiry_date, days_left, full_name_ar, full_name_en')
    .lte('days_left', 60)
    .gte('days_left', 0);

  if (error) return new Response(error.message, { status: 500 });

  const sent: string[] = [];

  for (const d of docs ?? []) {
    // the largest threshold the document has crossed
    const threshold = THRESHOLDS.find((t) => d.days_left <= t);
    if (!threshold) continue;

    // skip if this threshold was already notified
    const { data: already } = await supabase
      .from('document_alerts')
      .select('id')
      .eq('document_id', d.id)
      .eq('threshold', threshold)
      .eq('channel', 'email')
      .maybeSingle();
    if (already) continue;

    const subject = `تنبيه: ${d.full_name_ar} — ${d.doc_type} تنتهي خلال ${d.days_left} يوم`;
    const body = `الموظف: ${d.full_name_ar}\nالوثيقة: ${d.doc_type} (${d.doc_number})\nتاريخ الانتهاء: ${d.expiry_date}\nالأيام المتبقية: ${d.days_left}`;

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: Deno.env.get('ALERT_FROM_EMAIL'),
        to: (Deno.env.get('ALERT_TO_EMAILS') ?? '').split(',').map((s) => s.trim()),
        subject,
        text: body,
      }),
    });

    if (res.ok) {
      await supabase.from('document_alerts').insert({
        document_id: d.id,
        threshold,
        channel: 'email',
      });
      sent.push(d.id);
    }
  }

  return Response.json({ checked: docs?.length ?? 0, sent: sent.length });
});
