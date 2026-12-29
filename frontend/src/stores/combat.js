// Ordem de iniciativa. Usa a mesma chave do tracker antigo ("rpgTracker")
// para não perder combates em andamento.
import { computed, reactive, watch } from 'vue';
import { CONDICOES } from '@/lib/conditions';
import { load, save, uid } from '@/lib/storage';
import { rollDie } from '@/lib/dice';
import { enviarEstado, marcarRemoto } from '@/services/remote';

const KEY = 'rpgTracker';
const saved = load(KEY, {});

const state = reactive({
  combatentes: saved.combatentes || [],
  rodada: saved.rodada || 1,
  turno: saved.turno ?? -1,
  customConds: saved.customConds || [],
});

const snapshot = (c = state) => ({
  combatentes: c.combatentes,
  rodada: c.rodada,
  turno: c.turno,
  customConds: c.customConds,
});

// Salva no navegador e envia para a mesa (o servidor só aceita do mestre).
watch(state, () => {
  const atual = snapshot();
  save(KEY, atual);
  enviarEstado('combate:estado', atual);
}, { deep: true });

const ordem = computed(() =>
  [...state.combatentes].sort((a, b) => b.iniciativa - a.iniciativa || (b.des || 0) - (a.des || 0)),
);

const ativoId = computed(() => {
  if (state.turno < 0 || !ordem.value.length) return null;
  return ordem.value[state.turno % ordem.value.length]?.id ?? null;
});

const todasCondicoes = computed(() => [...CONDICOES, ...state.customConds]);

export function useCombat() {
  return {
    state, ordem, ativoId, todasCondicoes,
    adicionar, remover, atualizar, ajustarPV, proximoTurno, turnoAnterior,
    rolarIniciativas, encerrar, criarCondicao, remoto,
  };
}

/**
 * `ini` = { dados, bonus } vindo de uma ficha: quantos d20 rolar (Ordem Paranormal
 * fica com o maior) e o bônus. Sem ficha, a iniciativa é 1d20 puro.
 */
function adicionar({ nome, iniciativa = 0, hp = 10, hpAtual, tipo = 'enemy', des = 0, ini = null, fichaId = null }) {
  const max = Math.max(1, Number(hp) || 10);
  const atual = hpAtual === undefined || hpAtual === null || hpAtual === '' ? max : Math.max(0, Math.min(max, Number(hpAtual) || 0));
  state.combatentes.push({
    id: uid('c'), nome, tipo, iniciativa: Number(iniciativa) || 0, des: Number(des) || 0,
    hpAtual: atual, hpMax: max, conds: [], ini, fichaId,
  });
}

/** Rola a iniciativa de um combatente: com dados de ficha usa o bônus dela. */
export function rolarIniciativa(ini) {
  if (!ini) return rollDie(20);
  const n = Number(ini.dados);
  const rolls = Array.from({ length: n > 0 ? Math.min(n, 10) : 2 }, () => rollDie(20));
  return (n > 0 ? Math.max(...rolls) : Math.min(...rolls)) + (Number(ini.bonus) || 0);
}

function remover(id) {
  const removido = ordem.value.findIndex((c) => c.id === id);
  const ativo = state.turno;
  state.combatentes = state.combatentes.filter((c) => c.id !== id);
  const total = ordem.value.length;
  if (!total) { state.turno = -1; state.rodada = 1; return; }
  // Mantém a vez com o mesmo combatente quando alguém antes dele sai da ordem.
  if (ativo >= 0 && removido >= 0 && removido < ativo) state.turno = ativo - 1;
  if (state.turno >= total) state.turno = 0;
}

function atualizar(id, patch) {
  const c = state.combatentes.find((x) => x.id === id);
  if (c) Object.assign(c, patch);
}

function ajustarPV(id, delta) {
  const c = state.combatentes.find((x) => x.id === id);
  if (!c) return;
  c.hpAtual = Math.max(0, Math.min(c.hpMax, c.hpAtual + delta));
}

function proximoTurno() {
  const total = ordem.value.length;
  if (!total) return;
  if (state.turno < 0) { state.turno = 0; return; }
  state.turno += 1;
  if (state.turno >= total) { state.turno = 0; state.rodada += 1; }
}

function turnoAnterior() {
  const total = ordem.value.length;
  if (!total || state.turno < 0) return;
  if (state.turno === 0) {
    if (state.rodada === 1) { state.turno = -1; return; }
    state.rodada -= 1;
    state.turno = total - 1;
  } else {
    state.turno -= 1;
  }
}

function rolarIniciativas() {
  state.combatentes.forEach((c) => { c.iniciativa = rolarIniciativa(c.ini); });
  state.turno = -1;
  state.rodada = 1;
}

function encerrar() {
  state.combatentes = [];
  state.turno = -1;
  state.rodada = 1;
}

function criarCondicao(nome, cor) {
  const cond = { id: uid('cx'), nome, cor };
  state.customConds.push(cond);
  return cond;
}

// Estado vindo do servidor: marca antes de aplicar para o watch não reenviar.
const remoto = {
  estado(c) {
    const novo = {
      combatentes: c.combatentes || [],
      rodada: c.rodada || 1,
      turno: c.turno ?? -1,
      customConds: c.customConds || [],
    };
    marcarRemoto('combate:estado', novo);
    Object.assign(state, novo);
  },
  exportar: () => JSON.parse(JSON.stringify(snapshot())),
};
