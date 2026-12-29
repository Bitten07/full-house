<script setup>
// Escolhe um personagem entre as fichas disponíveis e devolve o resumo dele
// (nome, retrato, PV, iniciativa). O mestre vê as fichas de todos os jogadores.
import { computed, onMounted, ref } from 'vue';
import { useCharacters, agruparFichas } from '@/stores/characters';
import { useSession } from '@/stores/session';
import { SISTEMAS, resumoFicha } from '@/lib/systems';

defineProps({ label: { type: String, default: 'Personagem de uma ficha' } });
const emit = defineEmits(['escolher']);

const chars = useCharacters();
const session = useSession();
const escolhida = ref('');
const lendo = ref(false);
const erro = ref('');

onMounted(() => {
  if (!chars.state.list.length && !chars.state.loading) chars.fetchList({ online: !session.isGuest.value });
});

// "Suas fichas" primeiro; depois uma seção por jogador.
const grupos = computed(() => agruparFichas(chars.state.list, session.state.user?.id));

async function escolher() {
  erro.value = '';
  const entry = chars.state.list.find((c) => c.id === escolhida.value);
  if (!entry) { emit('escolher', null); return; }
  lendo.value = true;
  try {
    const ficha = await chars.lerFicha(entry);
    emit('escolher', { entry: ficha, resumo: resumoFicha(ficha.sistema, ficha.dados) });
  } catch (err) {
    erro.value = err.message;
    escolhida.value = '';
  } finally {
    lendo.value = false;
  }
}
</script>

<template>
  <label class="field">
    <span>{{ label }}</span>
    <select v-model="escolhida" class="select" :disabled="lendo || chars.state.loading" @change="escolher">
      <option value="">{{ chars.state.loading ? 'Carregando fichas…' : grupos.length ? 'Nenhuma: preencher à mão' : 'Nenhuma ficha disponível' }}</option>
      <optgroup v-for="g in grupos" :key="g.titulo" :label="g.titulo">
        <option v-for="c in g.fichas" :key="c.id" :value="c.id">{{ c.nome }} · {{ SISTEMAS[c.sistema].nome }}</option>
      </optgroup>
    </select>
    <small v-if="lendo" class="hint">Lendo a ficha…</small>
    <small v-else-if="erro" class="hint err" role="alert">{{ erro }}</small>
  </label>
</template>

<style scoped>
.hint { font-size: 12.5px; color: var(--text-muted); }
.err { color: #f2a79d; }
</style>
