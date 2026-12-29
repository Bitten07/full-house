// Registro de rolagens da mesa + o resultado em destaque sobre o mapa.
// As entradas são dados estruturados (nada de HTML montado em string).
import { reactive } from 'vue';
import { roll, rollDie, outcome, signed } from '@/lib/dice';
import { load, save, uid } from '@/lib/storage';
import { enviar } from '@/services/remote';

const KEY = 'rpgRolagens';
const LIMIT = 150;

const state = reactive({
  entries: load(KEY, []),
  spotlight: null, // última rolagem exibida em grande
});

let hideTimer = null;

function guardar() {
  if (state.entries.length > LIMIT) state.entries.splice(0, state.entries.length - LIMIT);
  save(KEY, state.entries);
}

function destacar(full) {
  state.spotlight = full;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { state.spotlight = null; }, 3200);
}

function push(entry) {
  const full = { id: uid('r'), at: Date.now(), ...entry };
  state.entries.push(full);
  guardar();

  // Erros de digitação ficam só para quem errou.
  if (entry.kind !== 'error') {
    enviar('rolagem', full);
    destacar(full);
  }
  return full;
}

export function useRolls() {
  return { state, rollFormula, rollCheck, rollAttack, rollPool, clear, dismissSpotlight, remoto };
}

/**
 * Teste de Ordem Paranormal: rola `dice` d20 e fica com o maior, somando `bonus`.
 * Com 0 dados rola 2d20 e fica com o menor.
 */
function rollPool(label, dice, bonus, { author } = {}) {
  const count = dice > 0 ? Math.min(dice, 10) : 2;
  const rolls = Array.from({ length: count }, () => rollDie(20));
  const kept = dice > 0 ? Math.max(...rolls) : Math.min(...rolls);
  return push({
    kind: 'check',
    label,
    formula: `${dice > 0 ? count : '2'}d20${dice > 0 ? '' : ' (menor)'}${bonus ? signed(bonus) : ''}`,
    total: kept + bonus,
    sides: 20,
    natural: kept,
    pool: rolls,
    modifier: bonus,
    outcome: kept === 20 ? 'crit' : kept === 1 ? 'fumble' : null,
    author,
  });
}

/** Rola uma fórmula livre ("2d6+3"). `author` é quem rolou. */
function rollFormula(formula, { label, author } = {}) {
  const result = roll(formula);
  if (!result) {
    return push({
      kind: 'error',
      label: `Não entendi “${formula}”`,
      detail: 'Use fórmulas como 1d20+5, 2d6+1d4 ou d8-1.',
      author,
    });
  }
  return push({
    kind: 'roll',
    label: label || result.formula,
    formula: result.formula,
    total: result.total,
    sides: result.sides,
    parts: result.parts,
    outcome: outcome(result),
    author,
  });
}

/** Teste de d20 + modificador (perícias, atributos). `breakdown` explica o bônus. */
function rollCheck(label, modifier, { breakdown, author } = {}) {
  const natural = rollDie(20);
  return push({
    kind: 'check',
    label,
    formula: `1d20${modifier ? signed(modifier) : ''}`,
    total: natural + modifier,
    sides: 20,
    natural,
    modifier,
    breakdown,
    outcome: natural === 20 ? 'crit' : natural === 1 ? 'fumble' : null,
    author,
  });
}

/** Ataque: d20 + bônus e, se houver fórmula de dano válida, o dano junto. */
function rollAttack(nome, bonus, danoFormula, { author } = {}) {
  const natural = rollDie(20);
  const dano = danoFormula ? roll(danoFormula) : null;
  return push({
    kind: 'attack',
    label: nome || 'Ataque',
    formula: `1d20${bonus ? signed(bonus) : ''}`,
    total: natural + bonus,
    sides: 20,
    natural,
    modifier: bonus,
    damage: dano ? { formula: dano.formula, total: dano.total, parts: dano.parts } : null,
    outcome: natural === 20 ? 'crit' : natural === 1 ? 'fumble' : null,
    author,
  });
}

/** Limpa o registro. Para o mestre limpa o da mesa inteira; para jogadores, só o local. */
function clear() {
  state.entries = [];
  save(KEY, []);
  enviar('rolagens:limpar');
}

const remoto = {
  /** Rolagem de outra pessoa: entra no registro e aparece em destaque. */
  rolagem(entry) {
    if (state.entries.some((e) => e.id === entry.id)) return;
    state.entries.push(entry);
    guardar();
    destacar(entry);
  },
  /** Histórico do servidor ao conectar, somado ao que já estava neste navegador. */
  historico(lista) {
    const porId = new Map(state.entries.map((e) => [e.id, e]));
    for (const e of lista || []) porId.set(e.id, e);
    state.entries = [...porId.values()].sort((a, b) => a.at - b.at);
    guardar();
  },
  limpas() {
    state.entries = [];
    save(KEY, []);
  },
};

function dismissSpotlight() {
  clearTimeout(hideTimer);
  state.spotlight = null;
}
