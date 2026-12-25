import React, { useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { getStatus, DOC_TYPES } from '../lib/status.js';
import { mockEmployees, mockDocuments } from '../lib/mockData.js';

const T = {
  ar: {
    title: 'لوحة التحكم',
    total: 'إجمالي الموظفين',
    valid: 'وثائق سارية',
    soon: 'تنتهي خلال 30 يوماً',
    expired: 'وثائق منتهية',
    alerts: 'تنبيهات عاجلة',
    none: 'لا توجد تنبيهات حالياً 🎉',
    days: (n) => (n < 0 ? `منتهية منذ ${Math.abs(n)} يوم` : `متبقي ${n} يوم`),
  },
  en: {
    title: 'Dashboard',
    total: 'Total employees',
    valid: 'Valid documents',
    soon: 'Expiring within 30 days',
    expired: 'Expired documents',
    alerts: 'Urgent alerts',
    none: 'No alerts right now 🎉',
    days: (n) => (n < 0 ? `Expired ${Math.abs(n)} days ago` : `${n} days left`),
  },
};

export default function Dashboard({ lang = 'ar' }) {
  const t = T[lang];
  const [employees, setEmployees] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      if (!isSupabaseConfigured) {
        setEmployees(mockEmployees);
        setDocuments(mockDocuments);
        setLoading(false);
        return;
      }
      const [{ data: emps }, { data: docs }] = await Promise.all([
        supabase.from('employees').select('*').eq('is_active', true),
        supabase.from('documents').select('*'),
      ]);
      setEmployees(emps ?? []);
      setDocuments(docs ?? []);
      setLoading(false);
    }
    load();
  }, []);

  const enriched = useMemo(() => {
    const empMap = Object.fromEntries(employees.map((e) => [e.id, e]));
    return documents
      .filter((d) => empMap[d.employee_id])
      .map((d) => ({ ...d, employee: empMap[d.employee_id], status: getStatus(d.expiry_date) }))
      .sort((a, b) => a.status.days - b.status.days);
  }, [documents, employees]);

  const stats = useMemo(() => {
    const valid = enriched.filter((d) => d.status.key === 'valid' || d.status.key === 'warning').length;
    const soon = enriched.filter((d) => d.status.key === 'urgent' || d.status.key === 'warning').length;
    const expired = enriched.filter((d) => d.status.key === 'expired').length;
    return { total: employees.length, valid, soon, expired };
  }, [enriched, employees]);

  const alerts = enriched.filter((d) => d.status.key !== 'valid').slice(0, 10);

  const statCards = [
    { label: t.total, value: stats.total, gradient: 'from-indigo-500 to-blue-600', icon: '👥' },
    { label: t.valid, value: stats.valid, gradient: 'from-emerald-500 to-teal-600', icon: '✅' },
    { label: t.soon, value: stats.soon, gradient: 'from-amber-400 to-orange-500', icon: '⏳' },
    { label: t.expired, value: stats.expired, gradient: 'from-rose-500 to-red-600', icon: '⛔' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">{t.title}</h1>

      {/* Stat cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((s) => (
          <div
            key={s.label}
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${s.gradient} p-5 text-white shadow-lg`}
          >
            <div className="absolute -end-4 -top-4 text-6xl opacity-20">{s.icon}</div>
            <p className="text-sm font-semibold opacity-90">{s.label}</p>
            <p className="mt-2 text-4xl font-extrabold tabular-nums">{loading ? '…' : s.value}</p>
          </div>
        ))}
      </section>

      {/* Urgent alerts */}
      <section className="card p-5">
        <h2 className="mb-4 text-lg font-bold">{t.alerts}</h2>
        {loading ? (
          <p className="text-sm text-slate-500">…</p>
        ) : alerts.length === 0 ? (
          <p className="text-sm text-slate-500">{t.none}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {alerts.map((d) => {
              const type = DOC_TYPES[d.doc_type];
              const name = lang === 'ar' ? d.employee.full_name_ar : d.employee.full_name_en || d.employee.full_name_ar;
              return (
                <li key={d.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 rounded-full ${d.status.dot}`} />
                    <span className="text-xl">{type.icon}</span>
                    <div>
                      <p className="font-semibold">{name}</p>
                      <p className="text-xs text-slate-500">
                        {lang === 'ar' ? type.label_ar : type.label_en} · {d.doc_number}
                      </p>
                    </div>
                  </div>
                  <div className="text-end">
                    <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${d.status.badge}`}>
                      {lang === 'ar' ? d.status.label_ar : d.status.label_en}
                    </span>
                    <p className="mt-1 text-xs text-slate-500">{t.days(d.status.days)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
