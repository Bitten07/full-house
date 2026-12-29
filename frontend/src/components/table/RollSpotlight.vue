<script setup>
// Resultado da última rolagem em destaque sobre o mapa. Some sozinho em ~3 s.
import { useRolls } from '@/stores/rolls';

const rolls = useRolls();
</script>

<template>
  <div class="spot-region" aria-live="polite">
    <Transition name="spot">
      <button
        v-if="rolls.state.spotlight"
        :key="rolls.state.spotlight.id"
        type="button"
        class="spot"
        :class="rolls.state.spotlight.outcome"
        title="Fechar"
        @click="rolls.dismissSpotlight()"
      >
        <span class="total">{{ rolls.state.spotlight.total }}</span>
        <span class="info">
          <span class="label">{{ rolls.state.spotlight.label }}</span>
          <span class="sub">
            <template v-if="rolls.state.spotlight.outcome === 'crit'">Vinte natural</template>
            <template v-else-if="rolls.state.spotlight.outcome === 'fumble'">Um natural</template>
            <template v-else>{{ rolls.state.spotlight.formula }}</template>
            <template v-if="rolls.state.spotlight.damage"> · dano {{ rolls.state.spotlight.damage.total }}</template>
          </span>
        </span>
      </button>
    </Transition>
  </div>
</template>

<style scoped>
.spot-region { position: absolute; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 20; pointer-events: none; }
.spot {
  pointer-events: auto;
  display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 16px;
  width: max-content; max-width: min(460px, calc(100vw - 32px));
  padding: 12px 24px 12px 20px; border-radius: 18px;
  background: rgba(17, 15, 11, 0.95); border: 1px solid var(--line-strong);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
  color: var(--text); text-align: left;
}
.total {
  min-width: 52px; text-align: center;
  font-family: var(--font-display); font-weight: 700; font-size: 42px; line-height: 1; color: #fff3d0;
  font-variant-numeric: tabular-nums;
}
.info { display: grid; gap: 2px; padding-left: 16px; border-left: 1px solid var(--line); min-width: 0; }
.label { font-weight: 650; font-size: 16px; color: var(--gold-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sub { font-size: 13px; color: var(--text-muted); }
.crit { border-color: #ffd75a; }
.crit .total { color: #ffd75a; }
.fumble { border-color: var(--red); }
.fumble .total { color: var(--red-soft); }

.spot-enter-active { transition: opacity 0.2s, transform 0.35s var(--ease); }
.spot-leave-active { transition: opacity 0.35s, transform 0.35s; }
.spot-enter-from { opacity: 0; transform: translateY(16px) scale(0.92); }
.spot-enter-active .total { animation: count 0.45s var(--ease); }
.spot-leave-to { opacity: 0; transform: translateY(8px); }
@keyframes count { from { transform: rotate(-25deg) scale(0.6); opacity: 0; } to { transform: none; opacity: 1; } }

@media (max-width: 720px) { .spot-region { bottom: 140px; width: calc(100% - 24px); } .spot { width: 100%; } }
</style>
