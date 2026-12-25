import { supabase, isSupabaseConfigured } from './supabase.js';
import { mockEmployees, mockDocuments } from './mockData.js';

// In demo mode (no Supabase), data lives in memory for the session only.
let memEmployees = [...mockEmployees];
let memDocuments = [...mockDocuments];
const uid = () => crypto.randomUUID();

export async function listEmployees() {
  if (!isSupabaseConfigured) return memEmployees.filter((e) => e.is_active !== false);
  const { data, error } = await supabase
    .from('employees').select('*').eq('is_active', true).order('full_name_ar');
  if (error) throw error;
  return data;
}

export async function listDocuments() {
  if (!isSupabaseConfigured) return memDocuments;
  const { data, error } = await supabase.from('documents').select('*');
  if (error) throw error;
  return data;
}

export async function saveEmployee(emp) {
  if (!isSupabaseConfigured) {
    if (emp.id) {
      memEmployees = memEmployees.map((e) => (e.id === emp.id ? { ...e, ...emp } : e));
      return emp;
    }
    const row = { ...emp, id: uid(), is_active: true };
    memEmployees = [...memEmployees, row];
    return row;
  }
  const { id, ...rest } = emp;
  const q = id
    ? supabase.from('employees').update(rest).eq('id', id).select().single()
    : supabase.from('employees').insert(rest).select().single();
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

export async function deleteEmployee(id) {
  if (!isSupabaseConfigured) {
    memEmployees = memEmployees.filter((e) => e.id !== id);
    memDocuments = memDocuments.filter((d) => d.employee_id !== id);
    return;
  }
  const { error } = await supabase.from('employees').delete().eq('id', id);
  if (error) throw error;
}

export async function saveDocument(doc) {
  if (!isSupabaseConfigured) {
    if (doc.id) {
      memDocuments = memDocuments.map((d) => (d.id === doc.id ? { ...d, ...doc } : d));
      return doc;
    }
    const row = { ...doc, id: uid() };
    memDocuments = [...memDocuments, row];
    return row;
  }
  const { id, ...rest } = doc;
  const q = id
    ? supabase.from('documents').update(rest).eq('id', id).select().single()
    : supabase.from('documents').insert(rest).select().single();
  const { data, error } = await q;
  if (error) throw error;
  return data;
}

export async function deleteDocument(id) {
  if (!isSupabaseConfigured) {
    memDocuments = memDocuments.filter((d) => d.id !== id);
    return;
  }
  const { error } = await supabase.from('documents').delete().eq('id', id);
  if (error) throw error;
}

// Uploads a file to Storage and returns its path (or null when in demo mode).
export async function uploadFile(bucket, file) {
  if (!file || !isSupabaseConfigured) return null;
  const path = `${crypto.randomUUID()}-${file.name}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file);
  if (error) throw error;
  return path;
}
