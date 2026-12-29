// Tormenta20 (Jogo do Ano). Os atributos já são o modificador (ex.: FOR 2).
// Estrutura espelha a folha oficial do sistema.

export const ATRIBUTOS = ['for', 'des', 'con', 'int', 'sab', 'car'];
export const SIGLAS = { for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR' };

// Ordem e marcações exatamente como na ficha: * somente treinado, ✝ penalidade de armadura.
export const PERICIAS = [
  { id: 'atletismo', nome: 'Atletismo', attr: 'for' },
  { id: 'luta', nome: 'Luta', attr: 'for' },
  { id: 'acrobacia', nome: 'Acrobacia', attr: 'des', armadura: true },
  { id: 'cavalgar', nome: 'Cavalgar', attr: 'des' },
  { id: 'furtividade', nome: 'Furtividade', attr: 'des', armadura: true },
  { id: 'iniciativa', nome: 'Iniciativa', attr: 'des' },
  { id: 'ladinagem', nome: 'Ladinagem', attr: 'des', treinada: true, armadura: true },
  { id: 'pilotagem', nome: 'Pilotagem', attr: 'des', treinada: true },
  { id: 'pontaria', nome: 'Pontaria', attr: 'des' },
  { id: 'reflexos', nome: 'Reflexos', attr: 'des' },
  { id: 'fortitude', nome: 'Fortitude', attr: 'con' },
  { id: 'conhecimento', nome: 'Conhecimento', attr: 'int', treinada: true },
  { id: 'guerra', nome: 'Guerra', attr: 'int', treinada: true },
  { id: 'investigacao', nome: 'Investigação', attr: 'int' },
  { id: 'misticismo', nome: 'Misticismo', attr: 'int', treinada: true },
  { id: 'nobreza', nome: 'Nobreza', attr: 'int', treinada: true },
  { id: 'oficio1', nome: 'Ofício', attr: 'int', treinada: true, especialidade: true },
  { id: 'oficio2', nome: 'Ofício', attr: 'int', treinada: true, especialidade: true },
  { id: 'cura', nome: 'Cura', attr: 'sab' },
  { id: 'intuicao', nome: 'Intuição', attr: 'sab' },
  { id: 'percepcao', nome: 'Percepção', attr: 'sab' },
  { id: 'religiao', nome: 'Religião', attr: 'sab', treinada: true },
  { id: 'sobrevivencia', nome: 'Sobrevivência', attr: 'sab' },
  { id: 'vontade', nome: 'Vontade', attr: 'sab' },
  { id: 'adestramento', nome: 'Adestramento', attr: 'car', treinada: true },
  { id: 'atuacao', nome: 'Atuação', attr: 'car', treinada: true },
  { id: 'diplomacia', nome: 'Diplomacia', attr: 'car' },
  { id: 'enganacao', nome: 'Enganação', attr: 'car' },
  { id: 'intimidacao', nome: 'Intimidação', attr: 'car' },
  { id: 'jogatina', nome: 'Jogatina', attr: 'car', treinada: true },
];

export const RACAS = ['Humano', 'Anão', 'Dahllan', 'Elfo', 'Goblin', 'Lefou', 'Minotauro', 'Qareen', 'Golem', 'Hynne', 'Kliren', 'Medusa', 'Osteon', 'Sereia/Tritão', 'Sílfide', 'Suraggel', 'Trog'];
export const CLASSES = ['Arcanista', 'Bárbaro', 'Bardo', 'Bucaneiro', 'Caçador', 'Cavaleiro', 'Clérigo', 'Druida', 'Guerreiro', 'Inventor', 'Ladino', 'Lutador', 'Nobre', 'Paladino'];
export const TAMANHOS = ['Minúsculo', 'Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'];

export function vazia() {
  return {
    jogador: '', nome: '', raca: '', origem: '', classe: '', nivel: 1, divindade: '',
    avatar: null,
    atributos: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
    pv: { max: 0, atual: 0 },
    pm: { max: 0, atual: 0 },
    ataques: Array.from({ length: 5 }, linhaAtaque),
    defesa: { usarDes: true, armadura: 0, escudo: 0, outros: 0, penalidade: 0, reducao: '' },
    armaduras: [{ nome: '', defesa: '', penalidade: '' }, { nome: '', defesa: '', penalidade: '' }],
    efeitos: '',
    tamanho: 'Médio',
    xp: 0,
    deslocamento: '9m',
    pericias: Object.fromEntries(PERICIAS.map((p) => [p.id, { treinado: false, outros: 0, especialidade: '' }])),
    equipamento: Array.from({ length: 12 }, () => ({ nome: '', qtd: '', carga: '' })),
    moedas: { tc: 0, ts: 0, to: 0 },
    poderes: [],
    magias: [],
    historia: '',
    anotacoes: '',
  };
}

export function linhaAtaque() {
  return { nome: '', teste: '', dano: '', critico: '', tipo: '', alcance: '' };
}

/** Bônus de treinamento por nível: +2 (1–6), +4 (7–14), +6 (15+). */
export function bonusTreino(nivel) {
  const n = Number(nivel) || 1;
  return n >= 15 ? 6 : n >= 7 ? 4 : 2;
}

export function metadeNivel(nivel) {
  return Math.floor((Number(nivel) || 1) / 2);
}

export function totalPericia(f, def) {
  const p = f.pericias[def.id] || {};
  const treino = p.treinado ? bonusTreino(f.nivel) : 0;
  const armadura = def.armadura ? -Math.abs(Number(f.defesa.penalidade) || 0) : 0;
  return metadeNivel(f.nivel) + (Number(f.atributos[def.attr]) || 0) + treino + (Number(p.outros) || 0) + armadura;
}

export function defesaTotal(f) {
  const d = f.defesa;
  return 10 + (d.usarDes ? Number(f.atributos.des) || 0 : 0) + (Number(d.armadura) || 0) + (Number(d.escudo) || 0) + (Number(d.outros) || 0);
}

/** Limite de carga = 10 + 2×Força (ou 10 − |Força| se negativa). Carga máxima = limite × 2. */
export function limiteCarga(f) {
  const forca = Number(f.atributos.for) || 0;
  return forca >= 0 ? 10 + 2 * forca : 10 + forca;
}

export function cargaUsada(f) {
  return f.equipamento.reduce((soma, it) => {
    const carga = Number(String(it.carga ?? '').replace(',', '.')) || 0;
    const qtd = it.qtd === '' || it.qtd == null ? 1 : Number(it.qtd) || 0;
    return soma + carga * qtd;
  }, 0);
}

/** Converte a ficha do frontend antigo (atributos como valor 3–18, PE em vez de PM). */
export function migrarAntiga(d) {
  const f = vazia();
  const num = (v, def = 0) => (v === undefined || v === '' || v === null ? def : Number(v));
  const custom = (id) => (d[id] === '__custom__' ? d[`${id}_custom`] || '' : d[id] || '');
  f.nome = d.nomeChar || '';
  f.nivel = num(d.nivelChar, 1);
  f.raca = custom('racaChar');
  f.classe = custom('classeChar');
  f.origem = custom('origemChar');
  f.divindade = custom('divindadeChar');
  f.tamanho = d.tamanhoChar || f.tamanho;
  f.deslocamento = d.deslocamento ? `${d.deslocamento}m` : f.deslocamento;
  f.xp = num(d.xpChar);
  f.avatar = d._avatar || null;
  ATRIBUTOS.forEach((a) => { f.atributos[a] = Math.floor((num(d[`${a}-val`], 10) - 10) / 2); });
  f.pv = { atual: num(d.pvAtual), max: num(d.pvMax) };
  f.pm = { atual: num(d.peAtual), max: num(d.peMax) };
  const antigas = ['Acrobacia', 'Adestramento', 'Atletismo', 'Atuação', 'Cavalgar', 'Conhecimento', 'Cura', 'Diplomacia', 'Enganação', 'Fortitude', 'Furtividade', 'Guerra', 'Iniciativa', 'Intimidação', 'Intuição', 'Investigação', 'Jogatina', 'Ladinagem', 'Luta', 'Magia', 'Medicina', 'Misticismo', 'Natureza', 'Nobreza', 'Obstruções', 'Ofício', 'Percepção', 'Pilotagem', 'Pontaria', 'Profissão', 'Reflexos', 'Religião', 'Sobrevivência', 'Tecnologia', 'Vontade'];
  (d.pericias || []).forEach((p, i) => {
    const def = PERICIAS.find((x) => x.nome === antigas[i]);
    if (def && p) f.pericias[def.id] = { treinado: !!p.treinado, outros: num(p.outros), especialidade: '' };
  });
  (d._ataques || []).slice(0, 5).forEach((a, i) => {
    f.ataques[i] = { ...linhaAtaque(), nome: a.nome || '', teste: a.bonus || '', dano: a.dano || '', critico: a.critico || '' };
  });
  (d._inventario || []).forEach((it, i) => {
    if (i < f.equipamento.length) f.equipamento[i] = { nome: it.nome || '', qtd: it.qtd ?? '', carga: it.peso ?? '' };
  });
  f.moedas.ts = num(d.dinheiro);
  f.poderes = (d._poderes || []).map((p) => ({ nome: p.nome || '', descricao: p.desc || '' }));
  f.magias = (d._magias || []).flatMap((c) => (c.magias || []).map((m) => ({ nome: m.nome || '', circulo: c.circulo, escola: m.escola || '' })));
  f.historia = d.historiaText || '';
  f.anotacoes = [d.notasText, d.aliadosText].filter(Boolean).join('\n\n');
  return f;
}
