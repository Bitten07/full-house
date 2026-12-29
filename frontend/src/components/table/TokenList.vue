<script setup>
import { Crosshair, Pencil, Trash2, Plus } from 'lucide-vue-next';
import { useMap, TOKEN_TYPES } from '@/stores/map';

const emit = defineEmits(['focus', 'edit', 'add']);
const map = useMap();
const m = map.state;
</script>

<template>
  <div class="tokens">
    <ul class="list" aria-label="Tokens no mapa">
      <li v-if="!m.tokens.length" class="empty">
        <p>Nenhum token no mapa.</p>
        <p class="muted">{{ m.image ? 'Use a ferramenta de token (T) e clique no mapa, ou adicione daqui.' : 'Carregue um mapa primeiro.' }}</p>
      </li>
      <li v-for="t in m.tokens" :key="t.id" class="row" :class="{ on: m.selectedId === t.id }">
        <button type="button" class="pick" @click="map.select(t.id); emit('focus', t)">
          <span class="av" :style="{ '--c': t.color }">
            <img v-if="t.img" :src="t.img" alt="" />
            <template v-else>{{ t.nome.slice(0, 2).toUpperCase() }}</template>
          </span>
          <span class="info"><span class="name">{{ t.nome }}</span><span class="type">{{ TOKEN_TYPES[t.tipo] }}</span></span>
        </button>
        <button type="button" class="icon-btn" :aria-label="`Focar ${t.nome}`" @click="emit('focus', t)"><Crosshair :size="15" /></button>
        <button type="button" class="icon-btn" :aria-label="`Editar ${t.nome}`" @click="emit('edit', t)"><Pencil :size="15" /></button>
        <button type="button" class="icon-btn is-danger" :aria-label="`Remover ${t.nome}`" @click="map.removeToken(t.id)"><Trash2 :size="15" /></button>
      </li>
    </ul>
    <div class="foot">
      <button type="button" class="btn btn-sm" :disabled="!m.image" @click="emit('add')"><Plus :size="15" /> Token no centro</button>
    </div>
  </div>
</template>

<style scoped>
.tokens { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.list { flex: 1; overflow: auto; list-style: none; margin: 0; padding: 10px; display: grid; align-content: start; gap: 4px; }
.empty { padding: 28px 6px; }
.muted { color: var(--text-muted); font-size: 14px; margin-top: 4px; }
.row { display: flex; align-items: center; gap: 2px; border-radius: 10px; padding-right: 4px; }
.row.on { background: var(--gold-wash); }
.pick { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; padding: 8px; border: 0; background: none; text-align: left; border-radius: 10px; }
.pick:hover { background: var(--gold-wash); }
.av {
  width: 34px; height: 34px; flex: none; border-radius: 50%; overflow: hidden; display: grid; place-items: center;
  border: 2px solid var(--c); background: color-mix(in srgb, var(--c) 18%, var(--ink-1)); font-size: 12px; font-weight: 700;
}
.av img { width: 100%; height: 100%; object-fit: cover; }
.info { display: grid; min-width: 0; }
.name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.type { font-size: 12.5px; color: var(--text-muted); }
.foot { padding: 10px 12px; border-top: 1px solid var(--line); }
</style>
