import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const supabase = createClient(
  'https://tcjviwrkjxicpyqkzkhj.supabase.co',
  'sb_publishable__376g_299RFLVzoOZVgxZw_-lWqmAWQ'
);

const BUCKET = 'project-images';

// Login ke Supabase hanya jika belum punya sesi
export async function ensureSupabaseLogin() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return;
  const email = prompt('Email admin Supabase:');
  const password = prompt('Password admin Supabase:');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

// Upload semua file, lalu kembalikan array URL publik
export async function uploadProjectImages(files) {
  const urls = [];
  for (const file of files) {
    const ext = file.name.split('.').pop().toLowerCase();
    const path = `${Date.now()}-${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { cacheControl: '3600', contentType: file.type });
    if (error) throw error;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    urls.push(data.publicUrl);
  }
  return urls;
}

export async function deleteProjectImages(urls = []) {
  await ensureSupabaseLogin();

  const marker = `/object/public/${BUCKET}/`;

  const paths = urls.map((url) => {
    const i = url.indexOf(marker);
    if (i === -1) {
      console.warn('URL tidak cocok dengan bucket:', url);
      return null;
    }
    return decodeURIComponent(url.slice(i + marker.length).split('?')[0]);
  }).filter(Boolean);

  console.log('Path yang akan dihapus:', paths);
  if (!paths.length) return;

  const { data: sess } = await supabase.auth.getSession();
console.log('Role:', sess.session?.user?.role, 'ID:', sess.session?.user?.id);

  const { data, error } = await supabase.storage.from(BUCKET).remove(paths);
  console.log('Hasil remove:', data, error);

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('Supabase tidak menghapus file apa pun. Kemungkinan aturan DELETE di Storage.');
  }
}