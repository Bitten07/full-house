<script setup>
// Mapa da mesa: pan/zoom com Pointer Events (mouse, caneta e toque), tokens e grade.
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { Hand, CircleDot, ImageUp, Grid3x3, Focus, Minus, Plus, Crosshair, Pencil, Copy, Trash2 } from 'lucide-vue-next';
import { useMap, TOKEN_TYPES } from '@/stores/map';
import TokenDialog from './TokenDialog.vue';
import { useSession } from '@/stores/session';

const props = defineProps({ canEdit: { type: Boolean, default: false } });

const map = useMap();
const m = map.state;
const session = useSession();

// Mestre move tudo; jogador move os tokens ligados às próprias fichas.
function podeMover(t) {
  return props.canEdit || (!!t?.donoId && t.donoId === session.state.user?.id);
}

const stage = ref(null);
const canvas = ref(null);
const fileInput = ref(null);
const tool = ref('pan');
const gridOpen = ref(false);
const dropping = ref(false);
const ctx = reactive({ open: false, x: 0, y: 0, id: null });
const dialog = reactive({ open: false, token: null, at: null });

const cam = m.camera;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;

const worldStyle = computed(() => ({
  transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.zoom})`,
  width: `${m.width}px`,
  height: `${m.height}px`,
}));

// ── Câmera ───────────────────────────────────────────────
function screenToWorld(sx, sy) {
  const r = stage.value.getBoundingClientRect();
  return { x: (sx - r.left - cam.x) / cam.zoom, y: (sy - r.top - cam.y) / cam.zoom };
}

function zoomAt(factor, sx, sy) {
  const r = stage.value.getBoundingClientRect();
  const cx = sx ?? r.left + r.width / 2;
  const cy = sy ?? r.top + r.height / 2;
  const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, cam.zoom * factor));
  const k = next / cam.zoom;
  cam.x = cx - r.left - k * (cx - r.left - cam.x);
  cam.y = cy - r.top - k * (cy - r.top - cam.y);
  cam.zoom = next;
}

function fit() {
  if (!m.image || !stage.value) return;
  const r = stage.value.getBoundingClientRect();
  cam.zoom = Math.min(r.width / m.width, r.height / m.height) * 0.92;
  cam.x = (r.width - m.width * cam.zoom) / 2;
  cam.y = (r.height - m.height * cam.zoom) / 2;
}

function focusToken(t) {
  const r = stage.value.getBoundingClientRect();
  cam.zoom = Math.max(cam.zoom, 1.4);
  cam.x = r.width / 2 - t.x * cam.zoom;
  cam.y = r.height / 2 - t.y * cam.zoom;
}

// ── Mapa ─────────────────────────────────────────────────
async function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const { dataUrl, width, height } = await downscale(file, 4096);
  map.setImage(dataUrl, width, height);
  await nextTick();
  fit();
}

// Mapas grandes estouram o armazenamento do navegador; reduz para no máximo 4096 px.
function downscale(file, max) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve({ dataUrl: c.toDataURL('image/jpeg', 0.86), width: c.width, height: c.height });
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function onFile(e) {
  loadFile(e.target.files?.[0]);
  e.target.value = '';
}

function onDrop(e) {
  dropping.value = false;
  if (!props.canEdit) return;
  loadFile(e.dataTransfer.files?.[0]);
}

// ── Grade ────────────────────────────────────────────────
function drawGrid() {
  const c = canvas.value;
  if (!c || !m.image) return;
  c.width = m.width;
  c.height = m.height;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  const { type, size: s } = m.grid;
  if (type === 'none') return;
  g.strokeStyle = '#e8d5a3';
  g.lineWidth = 1;
  g.beginPath();
  if (type === 'square') {
    for (let x = 0; x <= c.width; x += s) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, c.height); }
    for (let y = 0; y <= c.height; y += s) { g.moveTo(0, y + 0.5); g.lineTo(c.width, y + 0.5); }
  } else {
    const r = s / 2;
    const hh = r * Math.sqrt(3);
    for (let col = -1; col * s * 1.5 < c.width + s; col++) {
      for (let row = -1; row * hh < c.height + hh; row++) {
        const cx = col * s * 1.5 + r;
        const cy = row * hh + (col % 2 === 0 ? 0 : hh / 2);
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const px = cx + r * Math.cos(a);
          const py = cy + r * Math.sin(a);
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
      }
    }
  }
  g.stroke();
}

watch(() => [m.image, m.width, m.height, m.grid.type, m.grid.size], () => nextTick(drawGrid));
// Mapa novo (enviado pelo mestre ou carregado aqui): enquadra na tela.
watch(() => m.image, (img, antes) => { if (img && img !== antes) nextTick(fit); });

// ── Ponteiros: pan, pinça e arrasto de token ────────────
const pointers = new Map();
let gesture = null; // { kind: 'pan' | 'token' | 'pinch', ... }

function onPointerDown(e) {
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
  // Botões dentro do palco (estado vazio) precisam receber o clique normalmente.
  if (e.target.closest('button')) return;
  closeCtx();
  stage.value.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { kind: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y) };
    return;
  }

  const tokenEl = e.target.closest('[data-token]');
  if (tokenEl) {
    const t = m.tokens.find((x) => x.id === tokenEl.dataset.token);
    map.select(t.id);
    if (podeMover(t)) {
      const w = screenToWorld(e.clientX, e.clientY);
      gesture = { kind: 'token', id: t.id, dx: w.x - t.x, dy: w.y - t.y, moved: false };
    }
    return;
  }

  if (tool.value === 'token' && props.canEdit && m.image) {
    const w = screenToWorld(e.clientX, e.clientY);
    const p = m.grid.type !== 'none' ? map.snap(w.x, w.y) : w;
    openCreate(p);
    return;
  }

  map.select(null);
  gesture = { kind: 'pan', sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y };
}

function onPointerMove(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!gesture) return;

  if (gesture.kind === 'pinch' && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    zoomAt(dist / gesture.dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
    gesture.dist = dist;
  } else if (gesture.kind === 'pan') {
    cam.x = gesture.cx + (e.clientX - gesture.sx);
    cam.y = gesture.cy + (e.clientY - gesture.sy);
  } else if (gesture.kind === 'token') {
    const w = screenToWorld(e.clientX, e.clientY);
    let x = w.x - gesture.dx;
    let y = w.y - gesture.dy;
    if (e.shiftKey && m.grid.type !== 'none') ({ x, y } = map.snap(x, y));
    gesture.moved = true;
    map.updateToken(gesture.id, { x, y });
  }
}

function onPointerUp(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2 && gesture?.kind === 'pinch') gesture = null;
  if (pointers.size === 0) gesture = null;
}

function onWheel(e) {
  zoomAt(e.deltaY > 0 ? 0.9 : 1 / 0.9, e.clientX, e.clientY);
}

// ── Menu de contexto ─────────────────────────────────────
function onContext(e) {
  const tokenEl = e.target.closest('[data-token]');
  if (!tokenEl || !props.canEdit) return;
  e.preventDefault();
  const r = stage.value.getBoundingClientRect();
  ctx.id = tokenEl.dataset.token;
  ctx.x = Math.min(e.clientX - r.left, r.width - 200);
  ctx.y = Math.min(e.clientY - r.top, r.height - 190);
  ctx.open = true;
  map.select(ctx.id);
  nextTick(() => stage.value.querySelector('.ctx button')?.focus());
}
function closeCtx() { ctx.open = false; }
function ctxToken() { return m.tokens.find((t) => t.id === ctx.id); }

// ── Diálogo de token ─────────────────────────────────────
function openCreate(at) {
  dialog.token = null;
  dialog.at = at || null;
  dialog.open = true;
}
function openEdit(t) {
  dialog.token = t;
  dialog.open = true;
}
function saveToken(data) {
  if (dialog.token) {
    map.updateToken(dialog.token.id, data);
  } else {
    let at = dialog.at;
    if (!at) {
      const r = stage.value.getBoundingClientRect();
      at = screenToWorld(r.left + r.width / 2, r.top + r.height / 2);
    }
    map.addToken({ ...data, ...at });
    tool.value = 'pan';
  }
  dialog.open = false;
}

// ── Teclado ──────────────────────────────────────────────
function onKey(e) {
  if (e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
  if (!stage.value?.offsetParent) return;
  const sel = m.tokens.find((t) => t.id === m.selectedId);
  if (e.key === 'Escape') { closeCtx(); tool.value = 'pan'; gridOpen.value = false; map.select(null); }
  if (props.canEdit && sel && (e.key === 'Delete' || e.key === 'Backspace')) { map.removeToken(sel.id); e.preventDefault(); }
  if (sel && podeMover(sel) && e.key.startsWith('Arrow')) {
    e.preventDefault();
    const step = m.grid.type === 'none' ? (e.shiftKey ? 20 : 4) : m.grid.size;
    const d = { ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0] }[e.key];
    map.updateToken(sel.id, { x: sel.x + d[0], y: sel.y + d[1] });
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'v') tool.value = 'pan';
  if (e.key === 't' && props.canEdit) tool.value = 'token';
  if (e.key === '+' || e.key === '=') zoomAt(1.2);
  if (e.key === '-') zoomAt(1 / 1.2);
  if (e.key === '0') fit();
}

let resizeObs = null;
onMounted(() => {
  window.addEventListener('keydown', onKey);
  drawGrid();
  if (m.image && cam.zoom === 1 && cam.x === 0) fit();
  resizeObs = new ResizeObserver(() => { if (cam.x === 0 && cam.y === 0) fit(); });
  resizeObs.observe(stage.value);
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey);
  resizeObs?.disconnect();
});

defineExpose({ focusToken, openCreate, openEdit });
</script>

<template>
  <div class="map-wrap">
    <div
      ref="stage"
      class="stage"
      :class="{ placing: tool === 'token', dropping }"
      role="application"
      aria-label="Mapa da mesa"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @wheel.prevent="onWheel"
      @contextmenu="onContext"
      @dragover.prevent="dropping = canEdit"
      @dragleave="dropping = false"
      @drop.prevent="onDrop"
    >
      <div v-if="m.image" class="world" :style="worldStyle">
        <img :src="m.image" alt="" class="map-img" draggable="false" />
        <canvas ref="canvas" class="grid" :style="{ opacity: m.grid.opacity }"></canvas>
        <div
          v-for="t in m.tokens"
          :key="t.id"
          class="token"
          :class="{ selected: m.selectedId === t.id, movable: podeMover(t) }"
          :data-token="t.id"
          :style="{ left: `${t.x}px`, top: `${t.y}px`, '--c': t.color, '--s': `${t.size}px` }"
          :title="`${t.nome} · ${TOKEN_TYPES[t.tipo]}`"
        >
          <span class="ring">
            <img v-if="t.img" :src="t.img" alt="" draggable="false" />
            <span v-else class="initials">{{ t.nome.slice(0, 2).toUpperCase() }}</span>
          </span>
          <span class="name">{{ t.nome }}</span>
        </div>
      </div>

      <div v-else class="empty">
        <template v-if="canEdit">
          <button type="button" class="empty-drop" @click="fileInput.click()">
            <ImageUp :size="34" />
            <span class="empty-title">Carregar o mapa da cena</span>
            <span class="empty-sub">Clique para escolher uma imagem ou arraste o arquivo para cá.</span>
          </button>
        </template>
        <template v-else>
          <p class="empty-title">O mestre ainda não abriu um mapa</p>
          <p class="empty-sub">Enquanto isso, as rolagens e o combate já funcionam.</p>
        </template>
      </div>

      <div v-if="ctx.open" class="ctx" role="menu" :style="{ left: `${ctx.x}px`, top: `${ctx.y}px` }" @pointerdown.stop>
        <button type="button" role="menuitem" @click="focusToken(ctxToken()); closeCtx()"><Crosshair :size="15" /> Focar câmera</button>
        <button type="button" role="menuitem" @click="openEdit(ctxToken()); closeCtx()"><Pencil :size="15" /> Editar</button>
        <button type="button" role="menuitem" @click="map.duplicateToken(ctx.id); closeCtx()"><Copy :size="15" /> Duplicar</button>
        <button type="button" role="menuitem" class="danger" @click="map.removeToken(ctx.id); closeCtx()"><Trash2 :size="15" /> Remover</button>
      </div>
    </div>

    <!-- Barra de ferramentas do mapa -->
    <div class="toolbar" role="toolbar" aria-label="Ferramentas do mapa">
      <template v-if="canEdit">
        <button type="button" class="icon-btn" :class="{ 'is-active': tool === 'pan' }" title="Mover mapa (V)" aria-label="Mover mapa" :aria-pressed="tool === 'pan'" @click="tool = 'pan'"><Hand :size="18" /></button>
        <button type="button" class="icon-btn" :class="{ 'is-active': tool === 'token' }" :disabled="!m.image" title="Colocar token (T)" aria-label="Colocar token" :aria-pressed="tool === 'token'" @click="tool = 'token'"><CircleDot :size="18" /></button>
        <span class="sep"></span>
        <button type="button" class="icon-btn" title="Carregar mapa" aria-label="Carregar mapa" @click="fileInput.click()"><ImageUp :size="18" /></button>
        <button type="button" class="icon-btn" :class="{ 'is-active': gridOpen }" :disabled="!m.image" title="Grade" aria-label="Ajustar grade" :aria-expanded="gridOpen" @click="gridOpen = !gridOpen"><Grid3x3 :size="18" /></button>
        <span class="sep"></span>
      </template>
      <button type="button" class="icon-btn" :disabled="!m.image" title="Enquadrar mapa (0)" aria-label="Enquadrar mapa" @click="fit"><Focus :size="18" /></button>
      <button type="button" class="icon-btn" title="Afastar (−)" aria-label="Afastar" @click="zoomAt(1 / 1.2)"><Minus :size="18" /></button>
      <output class="zoom" aria-label="Zoom">{{ Math.round(cam.zoom * 100) }}%</output>
      <button type="button" class="icon-btn" title="Aproximar (+)" aria-label="Aproximar" @click="zoomAt(1.2)"><Plus :size="18" /></button>
    </div>

    <div v-if="gridOpen && canEdit" class="grid-pop" role="group" aria-label="Grade do mapa">
      <div class="seg" role="radiogroup" aria-label="Tipo de grade">
        <button v-for="g in [['none', 'Sem grade'], ['square', 'Quadrada'], ['hex', 'Hexagonal']]" :key="g[0]" type="button" role="radio" :aria-checked="m.grid.type === g[0]" :class="{ on: m.grid.type === g[0] }" @click="m.grid.type = g[0]">{{ g[1] }}</button>
      </div>
      <label class="range"><span>Tamanho da célula <b>{{ m.grid.size }} px</b></span><input v-model.number="m.grid.size" type="range" min="20" max="160" /></label>
      <label class="range"><span>Visibilidade <b>{{ Math.round(m.grid.opacity * 100) }}%</b></span><input v-model.number="m.grid.opacity" type="range" min="0.05" max="0.8" step="0.05" /></label>
      <p class="tip">Segure Shift ao arrastar um token para encaixar na grade.</p>
    </div>

    <p v-if="m.saveError" class="save-warn" role="alert">O navegador ficou sem espaço para guardar o mapa. Ele continua aberto, mas pode sumir ao recarregar a página.</p>

    <input ref="fileInput" type="file" accept="image/*" class="sr-only" @change="onFile" />
    <TokenDialog :open="dialog.open" :token="dialog.token" @close="dialog.open = false" @save="saveToken" />
  </div>
</template>

<style scoped>
.map-wrap { position: relative; width: 100%; height: 100%; overflow: hidden; }
.stage {
  position: absolute; inset: 0; overflow: hidden; touch-action: none; cursor: grab;
  background:
    radial-gradient(ellipse at 50% 40%, #1d1912 0%, #0a0806 75%);
}
.stage:active { cursor: grabbing; }
.stage.placing { cursor: crosshair; }
.stage.dropping { box-shadow: inset 0 0 0 3px var(--gold); }

.world { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; }
.map-img { width: 100%; height: 100%; user-select: none; pointer-events: none; box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6), 0 30px 80px rgba(0, 0, 0, 0.7); }
.grid { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }

.token {
  position: absolute; transform: translate(-50%, -50%);
  display: grid; justify-items: center; gap: 3px; cursor: pointer; user-select: none;
}
.token.movable { cursor: grab; }
.token.movable:active { cursor: grabbing; }
.ring {
  width: var(--s); height: var(--s); border-radius: 50%; overflow: hidden;
  border: 3px solid var(--c); background: color-mix(in srgb, var(--c) 22%, #0a0806);
  display: grid; place-items: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.6);
  transition: box-shadow 0.15s;
}
.ring img { width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.initials { font-weight: 700; color: #fff; font-size: calc(var(--s) * 0.32); }
.token:hover .ring { box-shadow: 0 0 0 3px rgba(232, 213, 163, 0.5), 0 4px 12px rgba(0, 0, 0, 0.6); }
.token.selected .ring { box-shadow: 0 0 0 3px var(--gold-soft), 0 0 0 6px rgba(0, 0, 0, 0.55); }
.name {
  max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: 12px; font-weight: 600; color: #fff;
  padding: 1px 7px; border-radius: 4px; background: rgba(10, 8, 6, 0.78);
}

.empty { position: absolute; inset: 0; display: grid; place-items: center; align-content: center; gap: 8px; text-align: center; padding: 20px; }
.empty-drop {
  display: grid; justify-items: center; gap: 10px; padding: 44px 56px;
  border: 1.5px dashed var(--line-strong); border-radius: 18px; background: transparent; color: var(--gold);
  transition: background 0.15s, border-color 0.15s;
}
.empty-drop:hover { background: var(--gold-wash); border-color: var(--gold); }
.empty-title { font-size: 20px; font-weight: 600; color: var(--gold-soft); }
.empty-sub { color: var(--text-muted); max-width: 34ch; }

.toolbar {
  position: absolute; top: 14px; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: 2px; padding: 5px;
  background: rgba(17, 15, 11, 0.92); border: 1px solid var(--line); border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5); backdrop-filter: blur(8px);
}
.sep { width: 1px; height: 22px; background: var(--line); margin: 0 4px; }
.zoom { min-width: 48px; text-align: center; font-size: 13px; font-variant-numeric: tabular-nums; color: var(--text-muted); }

.grid-pop {
  position: absolute; top: 66px; left: 50%; transform: translateX(-50%);
  width: min(340px, calc(100% - 24px)); display: grid; gap: 14px; padding: 16px;
  background: var(--ink-2); border: 1px solid var(--line-strong); border-radius: 12px; box-shadow: var(--shadow);
}
.seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 3px; background: var(--ink-0); border-radius: 8px; }
.seg button { border: 0; background: transparent; padding: 7px 4px; border-radius: 6px; color: var(--text-muted); font-size: 13px; font-weight: 600; }
.seg button.on { background: var(--gold); color: #1b1404; }
.range { display: grid; gap: 6px; font-size: 13px; color: var(--text-muted); }
.range b { color: var(--gold-soft); font-weight: 600; }
.range input { accent-color: var(--gold); }
.tip { font-size: 12.5px; color: var(--text-muted); }

.ctx {
  position: absolute; z-index: 5; min-width: 180px; padding: 5px;
  background: var(--ink-2); border: 1px solid var(--line-strong); border-radius: 10px; box-shadow: var(--shadow);
  display: grid;
}
.ctx button {
  display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 0; border-radius: 6px;
  background: transparent; text-align: left; font-size: 14px;
}
.ctx button:hover, .ctx button:focus-visible { background: var(--gold-wash); color: var(--gold-soft); outline: none; }
.ctx .danger:hover { background: rgba(192, 57, 43, 0.15); color: var(--red-soft); }

.save-warn {
  position: absolute; left: 50%; bottom: 120px; transform: translateX(-50%);
  max-width: 460px; padding: 10px 14px; border-radius: 8px;
  background: rgba(192, 57, 43, 0.9); color: #fff; font-size: 13.5px;
}
</style>
