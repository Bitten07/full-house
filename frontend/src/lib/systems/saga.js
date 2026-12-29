// Star Wars Saga Edition. Espelha a folha oficial do sistema:
// atributos com valor e modificador, defesas somadas, trilha de condição e Lado Sombrio.

export const ATRIBUTOS = ['for', 'des', 'con', 'int', 'sab', 'car'];
export const NOMES = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };

export const PERICIAS = [
  { id: 'acrobacia', nome: 'Acrobacia', attr: 'des', armadura: true },
  { id: 'escalar', nome: 'Escalar', attr: 'for', armadura: true },
  { id: 'enganacao', nome: 'Enganação', attr: 'car' },
  { id: 'resistencia', nome: 'Resistência', attr: 'con', armadura: true },
  { id: 'obterInfo', nome: 'Obter informação', attr: 'car' },
  { id: 'iniciativa', nome: 'Iniciativa', attr: 'des', armadura: true },
  { id: 'saltar', nome: 'Saltar', attr: 'for', armadura: true },
  { id: 'conhecimento', nome: 'Conhecimento', attr: 'int', treinada: true },
  { id: 'mecanica', nome: 'Mecânica', attr: 'int', treinada: true },
  { id: 'percepcao', nome: 'Percepção', attr: 'sab' },
  { id: 'persuasao', nome: 'Persuasão', attr: 'car' },
  { id: 'pilotar', nome: 'Pilotar', attr: 'des' },
  { id: 'cavalgar', nome: 'Cavalgar', attr: 'des' },
  { id: 'furtividade', nome: 'Furtividade', attr: 'des', armadura: true },
  { id: 'sobrevivencia', nome: 'Sobrevivência', attr: 'sab' },
  { id: 'natacao', nome: 'Natação', attr: 'for', armadura: true },
  { id: 'tratarFerimentos', nome: 'Tratar ferimentos', attr: 'sab' },
  { id: 'usarComputador', nome: 'Usar computador', attr: 'int' },
  { id: 'usarForca', nome: 'Usar a Força', attr: 'car', treinada: true },
];

// Trilha de condição: cada passo aplica a penalidade em defesas, ataques e perícias.
export const CONDICAO = [
  { passo: 0, penalidade: 0, nome: 'Normal' },
  { passo: 1, penalidade: -1, nome: '−1' },
  { passo: 2, penalidade: -2, nome: '−2' },
  { passo: 3, penalidade: -5, nome: '−5' },
  { passo: 4, penalidade: -10, nome: '−10' },
  { passo: 5, penalidade: 0, nome: 'Incapaz' },
];

export function vazia() {
  return {
    nome: '', jogador: '', classe: '', especie: '', nivel: 1,
    idade: '', sexo: '', altura: '', peso: '', destino: '',
    avatar: null,
    atributos: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 },
    defesas: {
      reflexos: { nivelArmadura: 0, classe: 0, outros: 0 },
      fortitude: { nivelArmadura: 0, classe: 0, outros: 0 },
      vontade: { nivelArmadura: 0, classe: 0, outros: 0 },
    },
    pv: { max: 0, atual: 0 },
    limiarExtra: 0,
    condicao: 0,
    deslocamento: '6 quadrados',
    bba: 0,
    pontosForca: 0,
    pontosDestino: 0,
    ladoSombrio: 0,
    pericias: Object.fromEntries(PERICIAS.map((p) => [p.id, { treinado: false, foco: false, outros: 0 }])),
    ataques: Array.from({ length: 4 }, linhaAtaque),
    talentos: '',
    poderesForca: '',
    equipamento: '',
    creditos: 0,
    historia: '',
  };
}

export function linhaAtaque() {
  return { nome: '', bonus: '', dano: '', critico: '', tipo: '', notas: '' };
}

export function mod(valor) {
  return Math.floor(((Number(valor) || 10) - 10) / 2);
}

const ATTR_DEFESA = { reflexos: 'des', fortitude: 'con', vontade: 'sab' };

export function penalidadeCondicao(f) {
  return CONDICAO[f.condicao]?.penalidade || 0;
}

export function defesaTotal(f, id) {
  const d = f.defesas[id];
  return 10 + (Number(d.nivelArmadura) || 0) + mod(f.atributos[ATTR_DEFESA[id]]) + (Number(d.classe) || 0) + (Number(d.outros) || 0) + penalidadeCondicao(f);
}

export function limiarDano(f) {
  return defesaTotal(f, 'fortitude') - penalidadeCondicao(f) + (Number(f.limiarExtra) || 0);
}

export function totalPericia(f, def) {
  const p = f.pericias[def.id] || {};
  return Math.floor((Number(f.nivel) || 1) / 2) + mod(f.atributos[def.attr]) + (p.treinado ? 5 : 0) + (p.foco ? 5 : 0) + (Number(p.outros) || 0) + penalidadeCondicao(f);
}
