/* progresso de 0 a 1: pela meta numérica, pelas etapas ou pelo controle manual */
export function goalPct(g) {
  if (g.done) return 1;
  if (+g.target > 0) return Math.min((+g.current || 0) / +g.target, 1);
  const st = g.steps || [];
  if (st.length) return st.filter((s) => s.done).length / st.length;
  return (g.progress || 0) / 100;
}
