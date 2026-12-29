<script setup>
// Bandeja de dados na borda inferior da mesa.
import { ref } from 'vue';
import { QUICK_DICE } from '@/lib/dice';
import { useRolls } from '@/stores/rolls';
import DieShape from '@/components/ui/DieShape.vue';

const props = defineProps({ author: { type: String, default: '' } });
const rolls = useRolls();
const formula = ref('');
const history = ref([]);

function quick(sides) {
  rolls.rollFormula(`1d${sides}`, { author: props.author });
}

function submit() {
  const f = formula.value.trim();
  if (!f) return;
  rolls.rollFormula(f, { author: props.author });
  history.value = [f, ...history.value.filter((x) => x !== f)].slice(0, 8);
  formula.value = '';
}
</script>

<template>
  <div class="tray" role="group" aria-label="Bandeja de dados">
    <div class="dice">
      <button v-for="d in QUICK_DICE" :key="d" type="button" class="die-btn" :aria-label="`Rolar 1d${d}`" :title="`1d${d}`" @click="quick(d)">
        <DieShape :sides="d" :size="34" />
      </button>
    </div>
    <form class="formula" @submit.prevent="submit">
      <label class="sr-only" for="dice-formula">Fórmula de dados</label>
      <input id="dice-formula" v-model="formula" class="formula-input" list="dice-history" autocomplete="off" placeholder="2d6+3" />
      <datalist id="dice-history"><option v-for="h in history" :key="h" :value="h" /></datalist>
      <button type="submit" class="btn btn-primary btn-sm">Rolar</button>
    </form>
  </div>
</template>

<style scoped>
.tray {
  display: flex; align-items: center; gap: 10px; padding: 6px 8px 6px 10px;
  background: linear-gradient(#1c1812, #110f0b);
  border: 1px solid var(--line-strong); border-radius: 16px;
  box-shadow: 0 -2px 0 rgba(255, 240, 200, 0.04) inset, 0 16px 40px rgba(0, 0, 0, 0.6);
}
.dice { display: flex; gap: 2px; }
.die-btn {
  width: 46px; height: 46px; display: grid; place-items: center; border: 0; border-radius: 10px;
  background: transparent; color: var(--gold);
  transition: transform 0.18s var(--ease), background 0.15s, color 0.15s;
}
.die-btn:hover { background: var(--gold-wash); color: #ffe27a; transform: translateY(-3px) rotate(-8deg); }
.die-btn:active { transform: translateY(0) rotate(30deg) scale(0.92); }
.formula { display: flex; gap: 6px; padding-left: 10px; border-left: 1px solid var(--line); }
.formula-input {
  width: 118px; height: 34px; padding: 0 10px; border-radius: 8px;
  border: 1px solid var(--line); background: var(--ink-0); color: var(--text);
  font-variant-numeric: tabular-nums; outline: none;
}
.formula-input:focus { border-color: var(--gold); }

@media (max-width: 720px) {
  .tray { flex-wrap: wrap; justify-content: center; gap: 6px; border-radius: 14px 14px 0 0; }
  .die-btn { width: 40px; height: 40px; }
  .formula { border-left: 0; padding-left: 0; }
}
</style>
