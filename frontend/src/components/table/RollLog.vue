<script setup>
// Registro de rolagens da mesa, mais recente embaixo.
import { nextTick, ref, watch, onMounted } from 'vue';
import { useRolls } from '@/stores/rolls';
import { signed } from '@/lib/dice';

const rolls = useRolls();
const list = ref(null);

function scrollEnd() {
  nextTick(() => { if (list.value) list.value.scrollTop = list.value.scrollHeight; });
}
watch(() => rolls.state.entries.length, scrollEnd);
onMounted(scrollEnd);

function time(ts) {
  return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function partsText(parts) {
  return parts.map((p, i) => {
    const sign = p.sign < 0 ? '− ' : i ? '+ ' : '';
    return p.rolls ? `${sign}${p.label} [${p.rolls.join(', ')}]` : `${sign}${p.value}`;
  }).join(' ');
}
</script>

<template>
  <div class="log">
    <ol ref="list" class="entries" aria-label="Rolagens">
      <li v-if="!rolls.state.entries.length" class="empty">
        <p>Nenhuma rolagem ainda.</p>
        <p class="muted">Use a bandeja de dados embaixo da mesa ou clique numa perícia da ficha.</p>
      </li>
      <li v-for="e in rolls.state.entries" :key="e.id" class="entry" :class="[e.kind, e.outcome]">
        <template v-if="e.kind === 'error'">
          <p class="label">{{ e.label }}</p>
          <p class="detail">{{ e.detail }}</p>
        </template>
        <template v-else>
          <div class="row">
            <p class="label">{{ e.label }}</p>
            <p class="total">{{ e.total }}</p>
          </div>
          <p class="detail">
            <template v-if="e.parts">{{ partsText(e.parts) }}</template>
            <template v-else-if="e.pool">{{ e.formula }}: [{{ e.pool.join(', ') }}] → {{ e.natural }}{{ e.modifier ? ` ${signed(e.modifier)}` : '' }}</template>
            <template v-else>d20 [{{ e.natural }}]{{ e.modifier ? ` ${signed(e.modifier)}` : '' }}</template>
          </p>
          <p v-if="e.breakdown" class="detail small">{{ e.breakdown }}</p>
          <p v-if="e.damage" class="damage">Dano {{ e.damage.total }} <span>{{ partsText(e.damage.parts) }}</span></p>
          <p v-if="e.outcome === 'crit'" class="flag">Vinte natural</p>
          <p v-else-if="e.outcome === 'fumble'" class="flag">Um natural</p>
        </template>
        <p class="meta">{{ e.author ? `${e.author} · ` : '' }}{{ time(e.at) }}</p>
      </li>
    </ol>
    <div v-if="rolls.state.entries.length" class="foot">
      <button type="button" class="btn btn-ghost btn-sm" @click="rolls.clear()">Limpar registro</button>
    </div>
  </div>
</template>

<style scoped>
.log { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.entries { flex: 1; overflow: auto; list-style: none; margin: 0; padding: 12px 14px; display: grid; align-content: start; gap: 8px; }
.empty { padding: 24px 4px; color: var(--text); }
.muted { color: var(--text-muted); margin-top: 4px; font-size: 14px; }
.entry {
  padding: 10px 12px; border-radius: 10px; background: var(--ink-2);
  border-left: 3px solid var(--line-strong);
  animation: in 0.22s var(--ease);
}
.entry.check { border-left-color: #a58bd8; }
.entry.attack { border-left-color: #e08a4a; }
.entry.crit { border-left-color: #ffd75a; background: rgba(255, 215, 90, 0.07); }
.entry.fumble { border-left-color: var(--red); background: rgba(192, 57, 43, 0.08); }
.entry.error { border-left-color: var(--red); }
.row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.label { font-weight: 600; color: var(--gold-soft); overflow-wrap: anywhere; }
.total { font-family: var(--font-display); font-weight: 700; font-size: 26px; line-height: 1; color: #fff3d0; font-variant-numeric: tabular-nums; }
.crit .total { color: #ffd75a; }
.fumble .total { color: var(--red-soft); }
.detail { font-size: 13px; color: var(--text-muted); margin-top: 3px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.detail.small { font-size: 12px; }
.damage { margin-top: 6px; font-weight: 600; color: #f0b88a; }
.damage span { font-weight: 400; font-size: 12.5px; color: var(--text-muted); }
.flag { margin-top: 4px; font-size: 12.5px; font-weight: 700; color: #ffd75a; }
.fumble .flag { color: var(--red-soft); }
.meta { margin-top: 6px; font-size: 11.5px; color: #6f6656; }
.foot { padding: 8px 14px; border-top: 1px solid var(--line); display: flex; justify-content: flex-end; }
@keyframes in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
</style>
