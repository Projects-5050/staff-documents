import React, { useState } from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import EmployeeForm from './pages/EmployeeForm.jsx';
import Employees from './pages/Employees.jsx';
import EmployeeDetail from './pages/EmployeeDetail.jsx';
import Reports from './pages/Reports.jsx';
import { isSupabaseConfigured } from './lib/supabase.js';

export default function App() {
  const [lang, setLang] = useState('ar');
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  const nav = [
    { to: '/', label: lang === 'ar' ? 'لوحة التحكم' : 'Dashboard', end: true },
    { to: '/employees', label: lang === 'ar' ? 'الموظفون' : 'Employees' },
    { to: '/reports', label: lang === 'ar' ? 'التقارير' : 'Reports' },
  ];

  return (
    <div dir={dir} lang={lang} className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-teal-500 to-amber-400 text-white font-bold">
              ج
            </div>
            <div>
              <p className="text-sm font-extrabold">{lang === 'ar' ? 'تتبع وثائق الموظفين' : 'Staff Documents'}</p>
              {!isSupabaseConfigured && (
                <p className="text-[11px] text-amber-600">
                  {lang === 'ar' ? 'وضع تجريبي — لم يتم ربط Supabase بعد' : 'Demo mode — Supabase not connected'}
                </p>
              )}
            </div>
          </div>

          <nav className="flex items-center gap-1">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    isActive ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-200/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="btn-ghost ms-2"
              aria-label="Toggle language"
            >
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Dashboard lang={lang} />} />
          <Route path="/employees" element={<Employees lang={lang} />} />
          <Route path="/employees/new" element={<EmployeeForm lang={lang} />} />
          <Route path="/employees/:id" element={<EmployeeDetail lang={lang} />} />
          <Route path="/reports" element={<Reports lang={lang} />} />
        </Routes>
      </main>
    </div>
  );
}
