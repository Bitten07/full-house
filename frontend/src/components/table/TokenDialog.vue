<script setup>
import { reactive, ref, watch } from 'vue';
import { ImagePlus, X } from 'lucide-vue-next';
import BaseDialog from '@/components/ui/BaseDialog.vue';
import SheetSelect from '@/components/sheet/SheetSelect.vue';
import { useSession } from '@/stores/session';
import { TOKEN_COLORS, TOKEN_SIZES, TOKEN_TYPES } from '@/stores/map';

const props = defineProps({
  open: { type: Boolean, default: false },
  token: { type: Object, default: null },
});
const emit = defineEmits(['close', 'save']);

const form = reactive({ nome: '', tipo: 'pc', size: 56, color: TOKEN_COLORS[0], img: null, fichaId: null, donoId: null });
const meuId = useSession().state.user?.id;
const aberturas = ref(0); // recria o seletor de ficha a cada abertura

watch(() => props.open, (open) => {
  if (!open) return;
  aberturas.value += 1;
  const t = props.token;
  Object.assign(form, t
    ? { nome: t.nome, tipo: t.tipo, size: t.size, color: t.color, img: t.img, fichaId: t.fichaId || null, donoId: t.donoId || null }
    : { nome: '', tipo: 'pc', size: 56, color: TOKEN_COLORS[0], img: null, fichaId: null, donoId: null });
});

// Personagem de ficha: nome e retrato vêm dela; o dono da ficha pode mover o token.
function usarFicha(escolha) {
  if (!escolha) { form.fichaId = null; form.donoId = null; return; }
  const { entry, resumo } = escolha;
  Object.assign(form, {
    nome: resumo.nome.slice(0, 24),
    img: resumo.avatar || form.img,
    tipo: 'pc',
    fichaId: entry.id,
    donoId: entry.donoId || null,
  });
}

function pickImage(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 192 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    form.img = c.toDataURL('image/jpeg', 0.85);
  };
  img.src = URL.createObjectURL(file);
}

function submit() {
  emit('save', { ...form, nome: form.nome.trim() || 'Token' });
}
</script>

<template>
  <BaseDialog :open="open" :title="token ? 'Editar token' : 'Novo token'" @close="emit('close')">
    <form id="token-form" class="form" @submit.prevent="submit">
      <SheetSelect v-if="!token" :key="aberturas" @escolher="usarFicha" />
      <p v-if="form.donoId && form.donoId !== meuId" class="dono">O jogador dono desta ficha também pode mover o token.</p>
      <div class="top">
        <label class="avatar" :style="{ '--c': form.color }">
          <img v-if="form.img" :src="form.img" alt="" />
          <span v-else-if="form.nome" class="initials">{{ form.nome.slice(0, 2).toUpperCase() }}</span>
          <ImagePlus v-else :size="20" />
          <input type="file" accept="image/*" class="sr-only" @change="pickImage" />
          <span class="sr-only">Imagem do token</span>
        </label>
        <label class="field grow"><span>Nome</span><input v-model="form.nome" class="input" maxlength="24" placeholder="Ex.: Goblin 3" autofocus /></label>
        <button v-if="form.img" type="button" class="icon-btn" aria-label="Remover imagem" @click="form.img = null"><X :size="16" /></button>
      </div>
      <div class="two">
        <label class="field"><span>Tipo</span>
          <select v-model="form.tipo" class="select"><option v-for="(label, k) in TOKEN_TYPES" :key="k" :value="k">{{ label }}</option></select>
        </label>
        <label class="field"><span>Tamanho</span>
          <select v-model.number="form.size" class="select"><option v-for="s in TOKEN_SIZES" :key="s.value" :value="s.value">{{ s.label }}</option></select>
        </label>
      </div>
      <fieldset class="colors">
        <legend class="field-label">Cor da borda</legend>
        <label v-for="c in TOKEN_COLORS" :key="c" class="swatch" :class="{ on: form.color === c }" :style="{ background: c }">
          <input v-model="form.color" type="radio" :value="c" class="sr-only" />
          <span class="sr-only">{{ c }}</span>
        </label>
      </fieldset>
    </form>
    <template #actions>
      <button type="button" class="btn btn-ghost" @click="emit('close')">Cancelar</button>
      <button type="submit" form="token-form" class="btn btn-primary">{{ token ? 'Salvar' : 'Colocar no mapa' }}</button>
    </template>
  </BaseDialog>
</template>

<style scoped>
.form { display: grid; gap: 16px; }
.top { display: flex; align-items: flex-end; gap: 12px; }
.grow { flex: 1; }
.avatar {
  width: 58px; height: 58px; flex: none; border-radius: 50%; overflow: hidden; cursor: pointer;
  border: 3px solid var(--c); display: grid; place-items: center; color: var(--text-muted);
  background: color-mix(in srgb, var(--c) 18%, var(--ink-1));
}
.avatar:focus-within { outline: 2px solid var(--gold); outline-offset: 2px; }
.avatar img { width: 100%; height: 100%; object-fit: cover; }
.initials { font-weight: 700; color: #fff; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.colors { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.colors legend { margin-bottom: 8px; }
.swatch { width: 28px; height: 28px; border-radius: 50%; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.4); transition: transform 0.12s; }
.swatch.on { box-shadow: 0 0 0 2px var(--ink-2), 0 0 0 4px var(--gold-soft); }
.swatch:focus-within { outline: 2px solid var(--gold); outline-offset: 3px; }
.swatch:hover { transform: scale(1.1); }
.dono { font-size: 13px; color: var(--text-muted); margin-top: -6px; }
</style>
