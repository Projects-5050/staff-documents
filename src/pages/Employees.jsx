import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listEmployees, listDocuments, saveEmployee, deleteEmployee } from '../lib/api.js';
import { getStatus, DOC_TYPES } from '../lib/status.js';

const T = {
  ar: {
    title: 'إدارة الموظفين',
    search: 'ابحث بالاسم أو رقم البطاقة السكانية…',
    empty: 'لا يوجد موظفون مطابقون للبحث.',
    open: 'فتح الملف',
    del: 'حذف',
    confirmDel: 'سيتم حذف الموظف وجميع وثائقه نهائياً. هل أنت متأكد؟',
    noDocs: 'لا توجد وثائق',
    edit: 'تعديل',
    cancel: 'إلغاء',
    save: 'حفظ',
    fields: {
      full_name_ar: 'الاسم (عربي) *',
      full_name_en: 'الاسم (إنجليزي)',
      nationality: 'الجنسية *',
      job_title: 'المسمى الوظيفي *',
      department: 'القسم *',
      phone: 'الهاتف',
      email: 'البريد الإلكتروني',
    },
  },
  en: {
    title: 'Employees',
    search: 'Search by name or CPR number…',
    empty: 'No matching employees.',
    open: 'Open file',
    del: 'Delete',
    confirmDel: 'The employee and all their documents will be permanently deleted. Are you sure?',
    noDocs: 'No documents',
    edit: 'Edit',
    cancel: 'Cancel',
    save: 'Save',
    fields: {
      full_name_ar: 'Name (Arabic) *',
      full_name_en: 'Name (English)',
      nationality: 'Nationality *',
      job_title: 'Job title *',
      department: 'Department *',
      phone: 'Phone',
      email: 'Email',
    },
  },
};

export default function Employees({ lang = 'ar' }) {
  const t = T[lang];
  const [employees, setEmployees] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // employee object or {} for new
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    const [e, d] = await Promise.all([listEmployees(), listDocuments()]);
    setEmployees(e);
    setDocuments(d);
    setLoading(false);
  }

  useEffect(() => { refresh(); }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return employees
      .map((e) => {
        const docs = documents.filter((d) => d.employee_id === e.id);
        const cpr = docs.find((d) => d.doc_type === 'cpr');
        return { ...e, docs, cprNumber: cpr?.doc_number ?? '' };
      })
      .filter((e) => {
        if (!q) return true;
        return (
          e.full_name_ar?.toLowerCase().includes(q) ||
          e.full_name_en?.toLowerCase().includes(q) ||
          e.cprNumber?.toLowerCase().includes(q)
        );
      });
  }, [employees, documents, query]);

  async function handleSave(form) {
    await saveEmployee(form);
    setEditing(null);
    refresh();
  }

  async function handleDelete(id) {
    if (!window.confirm(t.confirmDel)) return;
    await deleteEmployee(id);
    refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t.title}</h1>
        <input
          className="input max-w-xs"
          placeholder={t.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">…</p>
      ) : rows.length === 0 ? (
        <p className="card p-6 text-sm text-slate-500">{t.empty}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((e) => {
            const name = lang === 'ar' ? e.full_name_ar : e.full_name_en || e.full_name_ar;
            return (
              <div key={e.id} className="card flex flex-col gap-4 p-5">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-amber-400 text-lg font-bold text-white">
                    {e.full_name_ar?.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {e.job_title} · {e.department}
                    </p>
                  </div>
                </div>

                <ul className="space-y-1.5">
                  {e.docs.length === 0 && <li className="text-xs text-slate-400">{t.noDocs}</li>}
                  {e.docs.map((d) => {
                    const s = getStatus(d.expiry_date);
                    return (
                      <li key={d.id} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                          {DOC_TYPES[d.doc_type][lang === 'ar' ? 'label_ar' : 'label_en']}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${s.badge}`}>
                          {lang === 'ar' ? s.label_ar : s.label_en}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <Link to={`/employees/${e.id}`} className="btn-primary !py-1.5">{t.open}</Link>
                  <div className="flex gap-1">
                    <button className="btn-ghost" onClick={() => setEditing(e)}>{t.edit}</button>
                    <button className="btn-ghost !text-rose-600" onClick={() => handleDelete(e.id)}>{t.del}</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <EmployeeModal
          t={t}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function EmployeeModal({ t, initial, onCancel, onSave }) {
  const [form, setForm] = useState({ ...initial });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-slate-900/40 p-4" onClick={onCancel}>
      <form
        className="card w-full max-w-lg space-y-4 p-6"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); onSave(form); }}
      >
        <h2 className="text-lg font-bold">{t.edit}</h2>
        {Object.entries(t.fields).map(([k, label]) => (
          <label key={k} className="block space-y-1">
            <span className="text-sm font-semibold text-slate-700">{label}</span>
            <input className="input" value={form[k] ?? ''} onChange={set(k)} required={label.includes('*')} />
          </label>
        ))}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onCancel}>{t.cancel}</button>
          <button type="submit" className="btn-primary">{t.save}</button>
        </div>
      </form>
    </div>
  );
}
