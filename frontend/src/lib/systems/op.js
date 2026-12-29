// Ordem Paranormal RPG. Testes rolam um d20 por ponto de atributo e ficam com o maior
// (atributo 0: rola 2d20 e fica com o menor). Espelha a folha oficial do sistema.

export const ATRIBUTOS = ['agi', 'for', 'int', 'pre', 'vig'];
export const SIGLAS = { agi: 'AGI', for: 'FOR', int: 'INT', pre: 'PRE', vig: 'VIG' };
export const NOMES = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' };

// + penalidade de carga, * somente treinado (como na ficha).
export const PERICIAS = [
  { id: 'acrobacia', nome: 'Acrobacia', attr: 'agi', carga: true },
  { id: 'adestramento', nome: 'Adestramento', attr: 'pre', treinada: true },
  { id: 'artes', nome: 'Artes', attr: 'pre', treinada: true },
  { id: 'atletismo', nome: 'Atletismo', attr: 'for' },
  { id: 'atualidades', nome: 'Atualidades', attr: 'int' },
  { id: 'ciencias', nome: 'Ciências', attr: 'int', treinada: true },
  { id: 'crime', nome: 'Crime', attr: 'agi', treinada: true, carga: true },
  { id: 'diplomacia', nome: 'Diplomacia', attr: 'pre' },
  { id: 'enganacao', nome: 'Enganação', attr: 'pre' },
  { id: 'fortitude', nome: 'Fortitude', attr: 'vig' },
  { id: 'furtividade', nome: 'Furtividade', attr: 'agi', carga: true },
  { id: 'iniciativa', nome: 'Iniciativa', attr: 'agi' },
  { id: 'intimidacao', nome: 'Intimidação', attr: 'pre' },
  { id: 'intuicao', nome: 'Intuição', attr: 'pre' },
  { id: 'investigacao', nome: 'Investigação', attr: 'int' },
  { id: 'luta', nome: 'Luta', attr: 'for' },
  { id: 'medicina', nome: 'Medicina', attr: 'int' },
  { id: 'ocultismo', nome: 'Ocultismo', attr: 'int', treinada: true },
  { id: 'percepcao', nome: 'Percepção', attr: 'pre' },
  { id: 'pilotagem', nome: 'Pilotagem', attr: 'agi', treinada: true },
  { id: 'pontaria', nome: 'Pontaria', attr: 'agi' },
  { id: 'profissao', nome: 'Profissão', attr: 'int', treinada: true },
  { id: 'reflexos', nome: 'Reflexos', attr: 'agi' },
  { id: 'religiao', nome: 'Religião', attr: 'pre', treinada: true },
  { id: 'sobrevivencia', nome: 'Sobrevivência', attr: 'int' },
  { id: 'tatica', nome: 'Tática', attr: 'int', treinada: true },
  { id: 'tecnologia', nome: 'Tecnologia', attr: 'int', treinada: true },
  { id: 'vontade', nome: 'Vontade', attr: 'pre' },
];

export const GRAUS = [
  { valor: 0, nome: 'Destreinado' },
  { valor: 5, nome: 'Treinado' },
  { valor: 10, nome: 'Veterano' },
  { valor: 15, nome: 'Expert' },
];

export const CLASSES = ['Combatente', 'Especialista', 'Ocultista'];

export function vazia() {
  return {
    jogador: '', nome: '', origem: '', classe: '', nex: 5, peRodada: 1, deslocamento: '9m',
    avatar: null,
    atributos: { agi: 1, for: 1, int: 1, pre: 1, vig: 1 },
    pv: { max: 0, atual: 0 },
    pe: { max: 0, atual: 0 },
    san: { max: 0, atual: 0 },
    defesa: { equipamento: 0, outros: 0 },
    protecao: '',
    resistencias: '',
    pericias: Object.fromEntries(PERICIAS.map((p) => [p.id, { grau: 0, outros: 0 }])),
    ataques: Array.from({ length: 5 }, linhaAtaque),
    habilidades: [],
    rituais: [],
    inventario: [],
    historia: '',
    anotacoes: '',
  };
}

export function linhaAtaque() {
  return { nome: '', teste: '', dano: '', especial: '' };
}

export function bonusPericia(f, def) {
  const p = f.pericias[def.id] || {};
  return (Number(p.grau) || 0) + (Number(p.outros) || 0);
}

export function defesaTotal(f) {
  return 10 + (Number(f.atributos.agi) || 0) + (Number(f.defesa.equipamento) || 0) + (Number(f.defesa.outros) || 0);
}
