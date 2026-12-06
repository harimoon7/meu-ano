export const STATUS = [['lendo', 'Lendo'], ['quero', 'Quero ler'], ['lido', 'Lido'], ['abandonado', 'Abandonado']];
export const KINDS = [['filme', 'Filme'], ['serie', 'Série'], ['anime', 'Anime'], ['dorama', 'Dorama'], ['desenho', 'Desenho'], ['outro', 'Outro']];
export const MSTATUS = [['assistindo', 'Assistindo'], ['visto', 'Concluído'], ['quero', 'Quero ver'], ['pausado', 'Pausado'], ['abandonado', 'Abandonado'], ['reassistindo', 'Reassistindo']];
export const MSTATUS_COLOR = { assistindo: '#4fb0e8', visto: '#5cbf8f', quero: '#b59cff', pausado: '#ffb35c', abandonado: '#ff7a8a', reassistindo: '#ff8fb1' };
// duração padrão (minutos) por tipo, usada quando a pessoa não informa
export const KIND_MIN = { filme: 120, serie: 45, anime: 24, dorama: 60, desenho: 22, outro: 40 };
export const COUNTRIES = ['Coreia do Sul', 'Japão', 'China', 'Tailândia', 'Taiwan', 'Brasil', 'Estados Unidos', 'Reino Unido', 'Outro'];
export const PRIORITY = [['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];
export const THEMES = [
  ['rosa', 'Rosa algodão-doce', '#ff8fb1', '#ffd3e1'],
  ['lilas', 'Lilás', '#a98bff', '#e3d9ff'],
  ['menta', 'Menta', '#3fbf95', '#c9f2e2'],
  ['pessego', 'Pêssego', '#ff9a6b', '#ffe0cf'],
  ['ceu', 'Céu', '#5aa8f0', '#d6ebff'],
  ['cereja', 'Cereja', '#e0476e', '#ffc9d6'],
];
export const HABIT_IDEAS = [
  { name: 'Academia', kind: 'check', area: 'Saúde física' },
  { name: 'Água', kind: 'count', target: 8, unit: 'copos', area: 'Saúde física' },
  { name: 'Leitura', kind: 'count', target: 30, unit: 'páginas', area: 'Crescimento pessoal' },
  { name: 'Meditar', kind: 'count', target: 10, unit: 'minutos', area: 'Saúde mental' },
  { name: 'Skincare', kind: 'check', area: 'Saúde física' },
  { name: 'Estudar', kind: 'count', target: 60, unit: 'minutos', area: 'Carreira' },
  { name: 'Caminhar', kind: 'count', target: 6000, unit: 'passos', area: 'Saúde física' },
  { name: 'Dormir cedo', kind: 'check', area: 'Saúde mental' },
  { name: 'Oração', kind: 'check', area: 'Espiritualidade' },
  { name: 'Sem redes sociais à noite', kind: 'check', area: 'Saúde mental' },
  { name: 'Ligar para a família', kind: 'check', area: 'Família' },
  { name: 'Guardar dinheiro', kind: 'check', area: 'Finanças' },
];
// Ícone e cor de cada área da vida (áreas novas criadas pela pessoa usam o ícone "sparkle").
export const AREA_META = {
  'Espiritualidade': { icon: 'moon', color: '#9b7bff' },
  'Saúde física': { icon: 'dumbbell', color: '#ff7a8a' },
  'Saúde mental': { icon: 'smile', color: '#5cbf8f' },
  'Família': { icon: 'home', color: '#ffb35c' },
  'Relacionamento': { icon: 'heart', color: '#ff6f9a' },
  'Amizades': { icon: 'users', color: '#4fb0e8' },
  'Carreira': { icon: 'briefcase', color: '#6c7ae0' },
  'Finanças': { icon: 'coin', color: '#e0a92e' },
  'Lazer': { icon: 'film', color: '#ff8f5c' },
  'Crescimento pessoal': { icon: 'leaf', color: '#3fbf95' },
};
export const areaMeta = (a) => AREA_META[a] || { icon: 'sparkle', color: '#c9a0ff' };
