// Senha do diário: guardamos só um "resumo" (hash PBKDF2 com sal), nunca a senha em si.
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

export async function hashPin(pin, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 150000, hash: 'SHA-256' }, key, 256);
  return hex(bits);
}

export async function makeLock(pin, hint) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await hashPin(pin, salt), hint: hint || null, v: 1 };
}

export const checkPin = async (lock, pin) => !!lock && (await hashPin(pin, lock.salt)) === lock.hash;

// fica destrancado só nesta aba/sessão do navegador
const KEY = 'meuano-diario';
export const isOpen = (lock) => { try { return !!lock && sessionStorage.getItem(KEY) === lock.hash; } catch { return false; } };
export const setOpen = (lock) => { try { lock ? sessionStorage.setItem(KEY, lock.hash) : sessionStorage.removeItem(KEY); } catch {} };
