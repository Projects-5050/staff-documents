import React, { useEffect, useState } from 'react';
import { listEmployees, listDocuments } from '../lib/api.js';
import { getStatus, DOC_TYPES } from '../lib/status.js';

const T = {
  ar: {
    title: 'التقارير والتصدير',
    desc: 'تصدير الوثائق المنتهية أو القريبة من الانتهاء.',
    filter: 'الحالات المضمنة',
    excel: 'تصدير Excel (CSV)',
    pdf: 'طباعة / حفظ PDF',
    count: 'عدد السجلات',
    headers: ['الموظف', 'القسم', 'نوع الوثيقة', 'الرقم', 'تاريخ الانتهاء', 'الأيام المتبقية', 'الحالة'],
    statusNames: { expired: 'منتهية', urgent: 'عاجل', warning: 'تنبيه', valid: 'سارية' },
  },
  en: {
    title: 'Reports & export',
    desc: 'Export expired or soon-to-expire documents.',
    filter: 'Included statuses',
    excel: 'Export Excel (CSV)',
    pdf: 'Print / save PDF',
    count: 'Records',
    headers: ['Employee', 'Department', 'Document', 'Number', 'Expiry date', 'Days left', 'Status'],
    statusNames: { expired: 'Expired', urgent: 'Urgent', warning: 'Warning', valid: 'Valid' },
  },
};

const ALL_STATUSES = ['expired', 'urgent', 'warning', 'valid'];

export default function Reports({ lang = 'ar' }) {
  const t = T[lang];
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(['expired', 'urgent', 'warning']);

  useEffect(() => {
    (async () => {
      const [emps, docs] = await Promise.all([listEmployees(), listDocuments()]);
      const empMap = Object.fromEntries(emps.map((e) => [e.id, e]));
      setRows(
        docs
          .filter((d) => empMap[d.employee_id])
          .map((d) => {
            const e = empMap[d.employee_id];
            const s = getStatus(d.expiry_date);
            return {
              name: lang === 'ar' ? e.full_name_ar : e.full_name_en || e.full_name_ar,
              department: e.department,
              type: DOC_TYPES[d.doc_type][lang === 'ar' ? 'label_ar' : 'label_en'],
              number: d.doc_number,
              expiry: d.expiry_date,
              days: s.days,
              statusKey: s.key,
              status: t.statusNames[s.key],
            };
          })
          .sort((a, b) => a.days - b.days)
      );
    })();
  }, [lang]);

  const filtered = rows.filter((r) => selected.includes(r.statusKey));

  function toggle(key) {
    setSelected((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));
  }

  function exportCsv() {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      t.headers.map(esc).join(','),
      ...filtered.map((r) => [r.name, r.department, r.type, r.number, r.expiry, r.days, r.status].map(esc).join(',')),
    ];
    // BOM so Excel reads Arabic correctly
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `staff-documents-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">{t.title}</h1>
        <p className="text-sm text-slate-500">{t.desc}</p>
      </div>

      <section className="card space-y-4 p-5">
        <p className="text-sm font-semibold">{t.filter}</p>
        <div className="flex flex-wrap gap-2">
          {ALL_STATUSES.map((k) => (
            <button
              key={k}
              onClick={() => toggle(k)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 transition ${
                selected.includes(k) ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-600 ring-slate-300'
              }`}
            >
              {t.statusNames[k]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-sm text-slate-500">{t.count}: <span className="font-bold tabular-nums">{filtered.length}</span></p>
          <div className="flex gap-2">
            <button className="btn-primary" onClick={exportCsv} disabled={!filtered.length}>{t.excel}</button>
            <button className="btn-ghost ring-1 ring-slate-300" onClick={() => window.print()}>{t.pdf}</button>
          </div>
        </div>
      </section>

      <section className="card overflow-x-auto p-2 print:shadow-none">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-start text-slate-500">
              {t.headers.map((h) => <th key={h} className="px-3 py-2 text-start font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-3 py-2 font-semibold">{r.name}</td>
                <td className="px-3 py-2">{r.department}</td>
                <td className="px-3 py-2">{r.type}</td>
                <td className="px-3 py-2 font-mono" dir="ltr">{r.number}</td>
                <td className="px-3 py-2 tabular-nums" dir="ltr">{r.expiry}</td>
                <td className="px-3 py-2 tabular-nums">{r.days}</td>
                <td className="px-3 py-2">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
