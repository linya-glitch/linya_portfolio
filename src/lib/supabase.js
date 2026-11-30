import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  url && publishableKey &&
  !url.includes('YOUR_PROJECT_ID') &&
  !publishableKey.includes('YOUR_SUPABASE')
);
export const supabase = isSupabaseConfigured
  ? createClient(url, publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      global: { headers: { 'x-application-name': 'cpe-portfolio' } },
    })
  : null;

export async function uploadPublicFile(bucket, file, folder = 'uploads') {
  if (!supabase) throw new Error('Connect Supabase first. See the setup guide.');
  if (!file) return null;
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
  if (!allowed.includes(file.type)) throw new Error('Unsupported file type. Use JPG, PNG, WEBP, GIF, or PDF.');
  if (file.size > 12 * 1024 * 1024) throw new Error('File is too large. Maximum size is 12 MB.');
  const cleanName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  const path = `${folder}/${crypto.randomUUID()}-${cleanName}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '31536000', upsert: false, contentType: file.type,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
