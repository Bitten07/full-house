// Estado do mapa: imagem, grade, tokens e câmera.
import { reactive, watch } from 'vue';
import { load, save, uid } from '@/lib/storage';
import { enviar, enviarAgrupado, enviarEstado, marcarRemoto } from '@/services/remote';

const KEY = 'rpgMapa';
const saved = load(KEY, {});

export const TOKEN_COLORS = [
  '#d4af37', '#e74c3c', '#3b82c4', '#16a34a', '#8b5cf6',
  '#f97316', '#ec4899', '#06b6d4', '#f5f0e1', '#64748b',
];

export const TOKEN_TYPES = {
  pc: 'Personagem',
  npc: 'NPC ou aliado',
  enemy: 'Inimigo',
  object: 'Objeto ou marcador',
};

export const TOKEN_SIZES = [
  { value: 40, label: 'Pequeno' },
  { value: 56, label: 'Médio' },
  { value: 72, label: 'Grande' },
  { value: 96, label: 'Enorme' },
];

const state = reactive({
  image: saved.image || null,
  width: saved.width || 0,
  height: saved.height || 0,
  grid: { type: 'square', size: 60, opacity: 0.2, ...saved.grid },
  tokens: saved.tokens || [],
  selectedId: null,
  camera: { x: 0, y: 0, zoom: 1 },
  saveError: false,
});

watch(
  () => [state.image, state.grid, state.tokens],
  () => {
    state.saveError = !save(KEY, {
      image: state.image, width: state.width, height: state.height,
      grid: state.grid, tokens: state.tokens,
    });
  },
  { deep: true },
);

const gradeAtual = () => ({ type: state.grid.type, size: state.grid.size, opacity: state.grid.opacity });
watch(() => state.grid, () => enviarEstado('mapa:grade', gradeAtual()), { deep: true });

const copia = (t) => (t ? { ...t } : null);

export function useMap() {
  return {
    state, setImage, addToken, updateToken, removeToken, duplicateToken, select,
    snap, remoto,
  };
}

function setImage(dataUrl, width, height) {
  state.image = dataUrl;
  state.width = width;
  state.height = height;
  enviar('mapa:imagem', { image: dataUrl, width, height });
}

function addToken(opts) {
  const token = {
    id: uid('tk'),
    nome: opts.nome || 'Token',
    tipo: opts.tipo || 'pc',
    size: opts.size || 56,
    color: opts.color || TOKEN_COLORS[0],
    img: opts.img || null,
    fichaId: opts.fichaId || null, // personagem de ficha que o token representa
    donoId: opts.donoId || null,   // usuário dono da ficha: pode mover o token
    x: opts.x ?? state.width / 2,
    y: opts.y ?? state.height / 2,
  };
  state.tokens.push(token);
  state.selectedId = token.id;
  enviar('token:salvar', copia(token));
  return token;
}

function updateToken(id, patch) {
  const t = state.tokens.find((x) => x.id === id);
  if (!t) return;
  Object.assign(t, patch);
  enviarAgrupado(`token:${id}`, 'token:salvar', () => copia(state.tokens.find((x) => x.id === id)));
}

function removeToken(id) {
  state.tokens = state.tokens.filter((t) => t.id !== id);
  if (state.selectedId === id) state.selectedId = null;
  enviar('token:remover', id);
}

function duplicateToken(id) {
  const t = state.tokens.find((x) => x.id === id);
  if (!t) return null;
  const { id: _old, ...rest } = t;
  return addToken({ ...rest, x: t.x + state.grid.size, y: t.y + state.grid.size });
}

function select(id) {
  state.selectedId = id;
}

// ── Mudanças vindas do servidor (não são reenviadas) ───────
const remoto = {
  mapa(mapa) {
    remoto.grade(mapa.grid);
    state.image = mapa.image;
    state.width = mapa.width;
    state.height = mapa.height;
    state.tokens = mapa.tokens || [];
    if (!state.tokens.some((t) => t.id === state.selectedId)) state.selectedId = null;
  },
  imagem({ image, width, height }) {
    state.image = image;
    state.width = width;
    state.height = height;
  },
  grade(grid) {
    if (!grid) return;
    marcarRemoto('mapa:grade', { type: grid.type, size: grid.size, opacity: grid.opacity });
    Object.assign(state.grid, grid);
  },
  token(token) {
    const t = state.tokens.find((x) => x.id === token.id);
    if (t) Object.assign(t, token); else state.tokens.push(token);
  },
  removido(id) {
    state.tokens = state.tokens.filter((t) => t.id !== id);
    if (state.selectedId === id) state.selectedId = null;
  },
  /** O que este navegador tem salvo, para carregar a mesa quando o servidor está vazio. */
  exportar() {
    return { image: state.image, width: state.width, height: state.height, grid: gradeAtual(), tokens: state.tokens.map(copia) };
  },
};

/** Encaixa um ponto do mundo na grade atual. */
function snap(x, y) {
  const { type, size: s } = state.grid;
  if (type === 'none') return { x, y };
  if (type === 'square') {
    return { x: Math.floor(x / s) * s + s / 2, y: Math.floor(y / s) * s + s / 2 };
  }
  const hh = (s / 2) * Math.sqrt(3);
  const col = Math.round((x - s / 2) / (s * 1.5));
  const offset = col % 2 === 0 ? 0 : hh / 2;
  const row = Math.round((y - offset) / hh);
  return { x: col * s * 1.5 + s / 2, y: row * hh + offset };
}
