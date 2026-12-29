<script setup>
// Retrato do personagem: clique para escolher imagem. Redimensiona para 256px
// antes de guardar, para a ficha não estourar o armazenamento.
import { ImagePlus } from 'lucide-vue-next';
import { shrinkImage } from '@/lib/image';

const model = defineModel({ type: String, default: null });
defineProps({ size: { type: Number, default: 58 } });

async function pick(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  model.value = await shrinkImage(file, 256);
}

</script>

<template>
  <label class="portrait" :style="{ width: `${size}px`, height: `${size}px` }" :title="model ? 'Trocar retrato' : 'Escolher retrato'">
    <img v-if="model" :src="model" alt="Retrato do personagem" />
    <ImagePlus v-else :size="Math.round(size * 0.38)" />
    <input type="file" accept="image/*" class="sr-only" @change="pick" />
    <span class="sr-only">{{ model ? 'Trocar retrato' : 'Escolher retrato' }}</span>
  </label>
</template>

<style scoped>
.portrait {
  display: grid; place-items: center; flex: none; overflow: hidden; cursor: pointer;
  border-radius: 50%; border: 2px solid currentColor; color: inherit; opacity: 0.85;
}
.portrait:hover, .portrait:focus-within { opacity: 1; outline: 2px solid currentColor; outline-offset: 2px; }
.portrait img { width: 100%; height: 100%; object-fit: cover; }
</style>
