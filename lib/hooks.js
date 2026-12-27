'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';

export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

/**
 * Lê e grava uma tabela do Supabase com atualização otimista (a tela muda na hora,
 * o banco salva em seguida). Cada pessoa só vê as próprias linhas (RLS).
 * opts: { eq: {col: valor}, gte: {col: v}, lte: {col: v}, order: 'col', asc: bool, skip: bool }
 */
export function useRows(table, opts = {}) {
  const { eq = {}, gte = {}, lte = {}, order = 'created_at', asc = false, skip = false, select = '*' } = opts;
  const { toast } = useApp() || {};
  const [rows, setRows] = useState(null);
  const key = JSON.stringify([table, eq, gte, lte, order, asc, skip, select]);

  const load = useCallback(async () => {
    if (skip) { setRows([]); return; }
    const data = []; let error = null;
    // o Supabase devolve até 1000 linhas por vez; busca as páginas seguintes quando houver
    for (let page = 0; page < 20; page++) {
      let q = supabase.from(table).select(select);
      for (const [k, v] of Object.entries(eq)) q = v === null ? q.is(k, null) : q.eq(k, v);
      for (const [k, v] of Object.entries(gte)) q = q.gte(k, v);
      for (const [k, v] of Object.entries(lte)) q = q.lte(k, v);
      if (order) q = q.order(order, { ascending: asc });
      const r = await q.order('id').range(page * 1000, page * 1000 + 999);
      if (r.error) { error = r.error; break; }
      data.push(...r.data);
      if (r.data.length < 1000) break;
    }
    if (error) { toast?.('Não consegui carregar: ' + error.message); setRows([]); }
    else setRows(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => { load(); }, [load]);

  const insert = useCallback(async (vals) => {
    const temp = { id: 'tmp-' + Math.random().toString(36).slice(2), created_at: new Date().toISOString(), ...vals };
    setRows((r) => (asc ? [...(r || []), temp] : [temp, ...(r || [])]));
    const { data, error } = await supabase.from(table).insert(vals).select().single();
    if (error) { setRows((r) => (r || []).filter((x) => x !== temp)); toast?.('Não salvou: ' + error.message); return null; }
    setRows((r) => (r || []).map((x) => (x === temp ? data : x)));
    return data;
  }, [table, asc, toast]);

  const update = useCallback(async (id, patch) => {
    setRows((r) => (r || []).map((x) => (x.id === id ? { ...x, ...patch } : x)));
    if (String(id).startsWith('tmp-')) return;
    const { error } = await supabase.from(table).update(patch).eq('id', id);
    if (error) { toast?.('Não salvou: ' + error.message); load(); }
  }, [table, toast, load]);

  const remove = useCallback(async (id) => {
    setRows((r) => (r || []).filter((x) => x.id !== id));
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) { toast?.('Não removeu: ' + error.message); load(); }
  }, [table, toast, load]);

  /** Grava pela chave única (ex.: user_id+day). Útil para "um registro por dia". */
  const upsert = useCallback(async (vals, onConflict) => {
    setRows((r) => {
      const list = r || [];
      const keys = onConflict.split(',');
      const i = list.findIndex((x) => keys.every((k) => k === 'user_id' || x[k] === vals[k]));
      if (i < 0) return [...list, { id: 'tmp-' + Math.random().toString(36).slice(2), ...vals }];
      const c = [...list]; c[i] = { ...c[i], ...vals }; return c;
    });
    const { data, error } = await supabase.from(table).upsert(vals, { onConflict }).select().single();
    if (error) { toast?.('Não salvou: ' + error.message); return null; }
    setRows((r) => (r || []).map((x) => (onConflict.split(',').every((k) => k === 'user_id' || x[k] === vals[k]) ? data : x)));
    return data;
  }, [table, toast]);

  return [rows, { insert, update, remove, upsert, reload: load, setRows }];
}

/** Espera a pessoa parar de digitar antes de salvar. */
export function useDebounced(fn, ms = 700) {
  const t = useRef();
  const f = useRef(fn);
  f.current = fn;
  useEffect(() => () => clearTimeout(t.current), []);
  return useCallback((...args) => { clearTimeout(t.current); t.current = setTimeout(() => f.current(...args), ms); }, [ms]);
}

/** Valor guardado no aparelho (ex.: cronômetro em andamento). */
export function useLocal(key, initial) {
  const [v, setV] = useState(initial);
  useEffect(() => {
    try { const s = localStorage.getItem(key); if (s) setV(JSON.parse(s)); } catch {}
  }, [key]);
  const set = useCallback((nv) => {
    setV((old) => {
      const val = typeof nv === 'function' ? nv(old) : nv;
      try { val == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(val)); } catch {}
      return val;
    });
  }, [key]);
  return [v, set];
}
