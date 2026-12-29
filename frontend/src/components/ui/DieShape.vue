<script setup>
// Silhueta de um dado poliédrico em traço de uma cor (currentColor).
import { computed } from 'vue';

const props = defineProps({
  sides: { type: Number, required: true },
  size: { type: Number, default: 40 },
  label: { type: [String, Number], default: null },
});

const SHAPES = {
  4: { outline: 'M20 4 L37 34 L3 34 Z', facets: 'M20 4 L20 24 M20 24 L3 34 M20 24 L37 34', ty: 28 },
  6: { outline: 'M8 6 H32 Q34 6 34 8 V32 Q34 34 32 34 H8 Q6 34 6 32 V8 Q6 6 8 6 Z', facets: '', ty: 21 },
  8: { outline: 'M20 3 L36 20 L20 37 L4 20 Z', facets: 'M4 20 H36', ty: 27 },
  10: { outline: 'M20 3 L36 17 L20 37 L4 17 Z', facets: 'M4 17 L20 23 L36 17 M20 23 V37', ty: 19 },
  12: { outline: 'M20 3 L36.2 14.7 L30 33.8 H10 L3.8 14.7 Z', facets: 'M20 9 L29 15.5 L25.5 26 H14.5 L11 15.5 Z', ty: 22 },
  20: { outline: 'M20 3 L35 11.5 V28.5 L20 37 L5 28.5 V11.5 Z', facets: 'M20 10 L30 27 H10 Z M20 3 V10 M5 11.5 L10 27 M35 11.5 L30 27 M10 27 L5 28.5 M30 27 L35 28.5 M10 27 L20 37 L30 27', ty: 23 },
};

const shape = computed(() => SHAPES[props.sides === 100 ? 10 : props.sides] || SHAPES[6]);
const text = computed(() => props.label ?? (props.sides === 100 ? '%' : props.sides));
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 40 40" fill="none" aria-hidden="true" class="die">
    <path :d="shape.outline" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
    <path v-if="shape.facets" :d="shape.facets" stroke="currentColor" stroke-width="0.9" stroke-opacity="0.45" />
    <text
      x="20" :y="shape.ty" text-anchor="middle" dominant-baseline="middle"
      fill="currentColor" font-size="10" font-weight="700" font-family="var(--font-ui)"
    >{{ text }}</text>
  </svg>
</template>

<style scoped>
.die { display: block; overflow: visible; }
</style>
