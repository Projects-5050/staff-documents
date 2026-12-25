// Demo data used when Supabase is not configured yet.
const d = (days) => {
  const x = new Date();
  x.setDate(x.getDate() + days);
  return x.toISOString().slice(0, 10);
};

export const mockEmployees = [
  { id: 'e1', full_name_ar: 'أحمد علي', full_name_en: 'Ahmed Ali', nationality: 'بحريني', job_title: 'مدير فرع', department: 'الإدارة', phone: '+973 3900 0001', email: 'ahmed@example.com' },
  { id: 'e2', full_name_ar: 'محمد رضا', full_name_en: 'Mohammed Reza', nationality: 'هندي', job_title: 'طباخ', department: 'المطبخ', phone: '+973 3900 0002', email: 'mohd@example.com' },
  { id: 'e3', full_name_ar: 'سارة حسن', full_name_en: 'Sara Hassan', nationality: 'مصرية', job_title: 'كاشير', department: 'الصالة', phone: '+973 3900 0003', email: 'sara@example.com' },
];

export const mockDocuments = [
  { id: 'd1', employee_id: 'e1', doc_type: 'cpr', doc_number: '900123456', expiry_date: d(12) },
  { id: 'd2', employee_id: 'e2', doc_type: 'passport', doc_number: 'A1234567', expiry_date: d(45), issuing_country: 'الهند' },
  { id: 'd3', employee_id: 'e2', doc_type: 'visa', doc_number: 'V-998877', expiry_date: d(-3), visa_type: 'عمل' },
  { id: 'd4', employee_id: 'e3', doc_type: 'cpr', doc_number: '880765432', expiry_date: d(200) },
];
