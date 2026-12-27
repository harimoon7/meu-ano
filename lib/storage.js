'use client';
import { supabase } from './supabase';

// Fotos e GIFs ficam num bucket privado; para mostrar, o app pede links temporários.
const cache = new Map(); // path -> { url, exp }

export async function uploadFile(file, folder = 'geral') {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Entre na sua conta para enviar imagens.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Imagem muito grande (máximo 15 MB).');
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('uploads').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

export async function signedUrl(path) {
  if (!path) return null;
  if (/^https:\/\//.test(path)) return path; // capa que veio da busca automática
  const c = cache.get(path);
  if (c && c.exp > Date.now()) return c.url;
  const { data, error } = await supabase.storage.from('uploads').createSignedUrl(path, 60 * 60 * 6);
  if (error) return null;
  cache.set(path, { url: data.signedUrl, exp: Date.now() + 1000 * 60 * 60 * 5 });
  return data.signedUrl;
}

export async function removeFile(path) {
  if (!path || /^https:\/\//.test(path)) return;
  cache.delete(path);
  await supabase.storage.from('uploads').remove([path]);
}
