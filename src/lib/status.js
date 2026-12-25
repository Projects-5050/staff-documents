// Document status rules (mirrors public.document_status in schema.sql)
// valid   : more than 60 days left  -> green
// warning : 30 to 60 days left      -> amber
// urgent  : less than 30 days left  -> red
// expired : already past expiry     -> dark red

export const STATUS_STYLES = {
  valid: {
    label_ar: 'سارية',
    label_en: 'Valid',
    card: 'from-emerald-500 to-teal-600',
    badge: 'bg-emerald-100 text-emerald-800',
    dot: 'bg-emerald-500',
  },
  warning: {
    label_ar: 'تنبيه',
    label_en: 'Warning',
    card: 'from-amber-400 to-orange-500',
    badge: 'bg-amber-100 text-amber-800',
    dot: 'bg-amber-500',
  },
  urgent: {
    label_ar: 'عاجل',
    label_en: 'Urgent',
    card: 'from-rose-500 to-red-600',
    badge: 'bg-rose-100 text-rose-800',
    dot: 'bg-rose-500',
  },
  expired: {
    label_ar: 'منتهية',
    label_en: 'Expired',
    card: 'from-slate-700 to-slate-900',
    badge: 'bg-slate-200 text-slate-800',
    dot: 'bg-slate-700',
  },
};

export function getStatus(expiryDate, today = new Date()) {
  const expiry = new Date(expiryDate);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((expiry - startOfToday) / 86400000);
  let key;
  if (days < 0) key = 'expired';
  else if (days < 30) key = 'urgent';
  else if (days <= 60) key = 'warning';
  else key = 'valid';
  return { key, days, ...STATUS_STYLES[key] };
}

export const DOC_TYPES = {
  cpr: { label_ar: 'البطاقة السكانية', label_en: 'CPR', icon: '🪪' },
  passport: { label_ar: 'جواز السفر', label_en: 'Passport', icon: '🛂' },
  visa: { label_ar: 'التأشيرة / الإقامة', label_en: 'Visa', icon: '✈️' },
};
