import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { listEmployees, listDocuments, saveDocument, deleteDocument, uploadFile } from '../lib/api.js';
import { getStatus, DOC_TYPES } from '../lib/status.js';

const T = {
  ar: {
    back: 'رجوع للموظفين',
    notFound: 'الموظف غير موجود',
    addDoc: 'إضافة وثيقة',
    docs: 'الوثائق',
    none: 'لا توجد وثائق مسجلة لهذا الموظف.',
    number: 'الرقم',
    issue: 'تاريخ الإصدار',
    expiry: 'تاريخ الانتهاء *',
    country: 'بلد الإصدار',
    visaType: 'نوع التأشيرة *',
    file: 'نسخة الوثيقة (PDF / صورة)',
    type: 'نوع الوثيقة',
    save: 'حفظ',
    cancel: 'إلغاء',
    del: 'حذف',
    confirmDel: 'حذف هذه الوثيقة؟',
    view: 'تعديل',
    days: (n) => (n < 0 ? `منتهية منذ ${Math.abs(n)} يوم` : `متبقي ${n} يوم`),
  },
  en: {
    back: 'Back to employees',
    notFound: 'Employee not found',
    addDoc: 'Add document',
    docs: 'Documents',
    none: 'No documents recorded for this employee.',
    number: 'Number',
    issue: 'Issue date',
    expiry: 'Expiry date *',
    country: 'Issuing country',
    visaType: 'Visa type *',
    file: 'Scan (PDF / image)',
    type: 'Document type',
    save: 'Save',
    cancel: 'Cancel',
    del: 'Delete',
    confirmDel: 'Delete this document?',
    view: 'Edit',
    days: (n) => (n < 0 ? `Expired ${Math.abs(n)} days ago` : `${n} days left`),
  },
};

export default function EmployeeDetail({ lang = 'ar' }) {
  const { id } = useParams();
  const t = T[lang];
  const [emp, setEmp] = useState(null);
  const [docs, setDocs] = useState([]);
  const [editing, setEditing] = useState(null);

  async function refresh() {
    const [emps, all] = await Promise.all([listEmployees(), listDocuments()]);
    setEmp(emps.find((e) => e.id === id) ?? null);
    setDocs(all.filter((d) => d.employee_id === id));
  }

  useEffect(() => { refresh(); }, [id]);

  if (!emp) return <p className="text-sm text-slate-500">{t.notFound}</p>;

  const name = lang === 'ar' ? emp.full_name_ar : emp.full_name_en || emp.full_name_ar;

  async function handleSave(form, file) {
    const payload = { ...form, employee_id: id };
    if (file) payload.file_path = await uploadFile('staff-documents', file);
    await saveDocument(payload);
    setEditing(null);
    refresh();
  }

  async function handleDelete(docId) {
    if (!window.confirm(t.confirmDel)) return;
    await deleteDocument(docId);
    refresh();
  }

  return (
    <div className="space-y-6">
      <Link to="/employees" className="text-sm font-semibold text-indigo-600">← {t.back}</Link>

      <section className="card flex flex-wrap items-center gap-4 p-6">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-amber-400 text-2xl font-bold text-white">
          {emp.full_name_ar?.charAt(0)}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">{name}</h1>
          <p className="text-sm text-slate-500">
            {emp.job_title} · {emp.department} · {emp.nationality}
          </p>
          <p className="text-xs text-slate-400" dir="ltr">{emp.phone} {emp.email}</p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t.docs}</h2>
          <button className="btn-primary" onClick={() => setEditing({ doc_type: 'cpr' })}>+ {t.addDoc}</button>
        </div>

        {docs.length === 0 && <p className="card p-6 text-sm text-slate-500">{t.none}</p>}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {docs.map((d) => {
            const s = getStatus(d.expiry_date);
            const type = DOC_TYPES[d.doc_type];
            return (
              <div key={d.id} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${s.card} p-5 text-white shadow-lg`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm opacity-90">{type.icon} {lang === 'ar' ? type.label_ar : type.label_en}</p>
                    <p className="mt-1 font-mono text-lg font-bold tracking-wide" dir="ltr">{d.doc_number}</p>
                  </div>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                    {lang === 'ar' ? s.label_ar : s.label_en}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs opacity-95">
                  <p>{t.issue}: {d.issue_date || '—'}</p>
                  <p>{t.expiry.replace(' *', '')}: {d.expiry_date}</p>
                  {d.issuing_country && <p>{t.country}: {d.issuing_country}</p>}
                  {d.visa_type && <p>{t.visaType.replace(' *', '')}: {d.visa_type}</p>}
                </div>
                <p className="mt-3 text-sm font-semibold">{t.days(s.days)}</p>
                <div className="mt-4 flex gap-2">
                  <button className="rounded-lg bg-white/20 px-3 py-1 text-xs font-bold hover:bg-white/30" onClick={() => setEditing(d)}>{t.view}</button>
                  <button className="rounded-lg bg-white/20 px-3 py-1 text-xs font-bold hover:bg-white/30" onClick={() => handleDelete(d.id)}>{t.del}</button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {editing && (
        <DocModal t={t} initial={editing} onCancel={() => setEditing(null)} onSave={handleSave} />
      )}
    </div>
  );
}

function DocModal({ t, initial, onCancel, onSave }) {
  const [form, setForm] = useState({ ...initial });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    await onSave(form, file);
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-slate-900/40 p-4" onClick={onCancel}>
      <form className="card max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t.type}</span>
          <select className="input" value={form.doc_type} onChange={set('doc_type')}>
            {Object.entries(DOC_TYPES).map(([k, v]) => (
              <option key={k} value={k}>{v.label_ar}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t.number} *</span>
          <input required className="input" dir="ltr" value={form.doc_number ?? ''} onChange={set('doc_number')} />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{t.issue}</span>
            <input type="date" className="input" value={form.issue_date ?? ''} onChange={set('issue_date')} />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{t.expiry}</span>
            <input required type="date" className="input" value={form.expiry_date ?? ''} onChange={set('expiry_date')} />
          </label>
        </div>

        {form.doc_type === 'passport' && (
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{t.country}</span>
            <input className="input" value={form.issuing_country ?? ''} onChange={set('issuing_country')} />
          </label>
        )}

        {form.doc_type === 'visa' && (
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{t.visaType}</span>
            <select required className="input" value={form.visa_type ?? ''} onChange={set('visa_type')}>
              <option value="">—</option>
              <option value="عمل">عمل</option>
              <option value="زيارة">زيارة</option>
              <option value="إقامة">إقامة</option>
            </select>
          </label>
        )}

        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t.file}</span>
          <input type="file" accept="application/pdf,image/*" className="input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onCancel}>{t.cancel}</button>
          <button type="submit" className="btn-primary" disabled={busy}>{t.save}</button>
        </div>
      </form>
    </div>
  );
}
