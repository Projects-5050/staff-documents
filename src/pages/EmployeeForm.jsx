import React, { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

const T = {
  ar: {
    title: 'إضافة موظف جديد',
    nameAr: 'الاسم الكامل (عربي)',
    nameEn: 'الاسم الكامل (إنجليزي)',
    nationality: 'الجنسية',
    jobTitle: 'المسمى الوظيفي',
    department: 'القسم',
    phone: 'رقم الهاتف',
    email: 'البريد الإلكتروني',
    photo: 'الصورة الشخصية',
    save: 'حفظ الموظف',
    saving: 'جارٍ الحفظ…',
    saved: 'تم حفظ الموظف بنجاح',
    required: 'الحقول المميزة بـ * مطلوبة',
    demo: 'وضع تجريبي: لن يتم الحفظ الفعلي قبل ربط Supabase.',
  },
  en: {
    title: 'Add new employee',
    nameAr: 'Full name (Arabic)',
    nameEn: 'Full name (English)',
    nationality: 'Nationality',
    jobTitle: 'Job title',
    department: 'Department',
    phone: 'Phone',
    email: 'Email',
    photo: 'Profile photo',
    save: 'Save employee',
    saving: 'Saving…',
    saved: 'Employee saved',
    required: 'Fields marked * are required',
    demo: 'Demo mode: nothing is saved until Supabase is connected.',
  },
};

const EMPTY = {
  full_name_ar: '',
  full_name_en: '',
  nationality: '',
  job_title: '',
  department: '',
  phone: '',
  email: '',
};

export default function EmployeeForm({ lang = 'ar' }) {
  const t = T[lang];
  const [form, setForm] = useState(EMPTY);
  const [photo, setPhoto] = useState(null);
  const [status, setStatus] = useState(null); // 'saving' | 'saved' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus('saving');
    setErrorMsg('');

    if (!isSupabaseConfigured) {
      setTimeout(() => setStatus('saved'), 600);
      return;
    }

    let photo_path = null;
    if (photo) {
      const path = `${crypto.randomUUID()}-${photo.name}`;
      const { error: upErr } = await supabase.storage.from('employee-photos').upload(path, photo);
      if (upErr) {
        setStatus('error');
        setErrorMsg(upErr.message);
        return;
      }
      photo_path = path;
    }

    const { error } = await supabase.from('employees').insert({ ...form, photo_path });
    if (error) {
      setStatus('error');
      setErrorMsg(error.message);
    } else {
      setStatus('saved');
      setForm(EMPTY);
      setPhoto(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold">{t.title}</h1>

      <form onSubmit={handleSubmit} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`${t.nameAr} *`}>
            <input required className="input" value={form.full_name_ar} onChange={set('full_name_ar')} />
          </Field>
          <Field label={t.nameEn}>
            <input className="input" dir="ltr" value={form.full_name_en} onChange={set('full_name_en')} />
          </Field>
          <Field label={`${t.nationality} *`}>
            <input required className="input" value={form.nationality} onChange={set('nationality')} />
          </Field>
          <Field label={`${t.jobTitle} *`}>
            <input required className="input" value={form.job_title} onChange={set('job_title')} />
          </Field>
          <Field label={`${t.department} *`}>
            <input required className="input" value={form.department} onChange={set('department')} />
          </Field>
          <Field label={t.phone}>
            <input className="input" dir="ltr" type="tel" value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label={t.email}>
            <input className="input" dir="ltr" type="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field label={t.photo}>
            <input
              className="input file:me-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1 file:text-indigo-700"
              type="file"
              accept="image/*"
              onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-500">{t.required}</p>
          <div className="flex items-center gap-3">
            {status === 'saved' && <span className="text-sm font-semibold text-emerald-600">{t.saved}</span>}
            {status === 'error' && <span className="text-sm font-semibold text-rose-600">{errorMsg}</span>}
            <button type="submit" className="btn-primary" disabled={status === 'saving'}>
              {status === 'saving' ? t.saving : t.save}
            </button>
          </div>
        </div>

        {!isSupabaseConfigured && <p className="text-xs text-amber-600">{t.demo}</p>}
      </form>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
    </label>
  );
}
