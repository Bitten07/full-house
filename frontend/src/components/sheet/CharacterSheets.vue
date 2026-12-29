<script setup>
// Gaveta de fichas: lista de personagens → ficha do sistema escolhido.
// Salva sozinho 1,5 s depois da última alteração.
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { ArrowLeft, Download, Upload, Trash2, Plus, Cloud, CloudUpload, HardDrive, Loader } from 'lucide-vue-next';
import { useCharacters, agruparFichas } from '@/stores/characters';
import { useSession } from '@/stores/session';
import { SISTEMAS } from '@/lib/systems';
import BaseDialog from '@/components/ui/BaseDialog.vue';
import SheetT20 from './SheetT20.vue';
import SheetOP from './SheetOP.vue';
import SheetSaga from './SheetSaga.vue';

const chars = useCharacters();
const session = useSession();
const s = chars.state;

const online = computed(() => !session.isGuest.value);
const grupos = computed(() => agruparFichas(s.list, session.state.user?.id));
// Ficha aberta de outro jogador (só o mestre chega aqui): mostra de quem é.
const donoAberta = computed(() => {
  const c = s.current;
  return c && !c.local && c.donoId && c.donoId !== session.state.user?.id ? c.dono || 'jogador' : null;
});
const author = computed(() => session.state.user?.nome || '');
const SHEETS = { t20: SheetT20, op: SheetOP, saga: SheetSaga };

const createOpen = ref(false);
const form = reactive({ nome: '', sistema: 't20' });
const confirmDelete = ref(null);
const importInput = ref(null);

// A folha tem largura fixa como papel (1060 px) e encolhe proporcionalmente para caber.
// Abaixo de 720 px de largura útil, cada ficha troca para o layout empilhado de celular.
const PAGE_WIDTH = 1060;
const scroller = ref(null);
const available = ref(PAGE_WIDTH);
let fitObs = null;
watch(scroller, (el) => {
  fitObs?.disconnect();
  if (!el) return;
  fitObs = new ResizeObserver(([entry]) => { available.value = entry.contentRect.width; });
  fitObs.observe(el);
});
onBeforeUnmount(() => fitObs?.disconnect());
const fitStyle = computed(() => {
  if (available.value < 720) return {};
  return { width: `${PAGE_WIDTH}px`, zoom: Math.min(1, available.value / PAGE_WIDTH) };
});

onMounted(() => chars.fetchList({ online: online.value }));

let timer = null;
watch(() => s.current?.dados, (n, o) => {
  if (!n || !o || n !== o) return; // troca de ficha não conta como edição
  chars.markDirty();
  clearTimeout(timer);
  timer = setTimeout(() => chars.persist(), 1500);
}, { deep: true });

onBeforeUnmount(() => {
  clearTimeout(timer);
  if (s.dirty) chars.persist();
});

function onKey(e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && s.current) {
    e.preventDefault();
    clearTimeout(timer);
    chars.persist();
  }
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

async function submitCreate() {
  const nome = form.nome.trim();
  if (!nome) return;
  await chars.create({ nome, sistema: form.sistema, online: online.value });
  createOpen.value = false;
  form.nome = '';
}

async function back() {
  clearTimeout(timer);
  if (s.dirty) await chars.persist();
  chars.close();
}

function exportJSON() {
  const c = s.current;
  const blob = new Blob([JSON.stringify({ sistema: c.sistema, ...c.dados }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ficha_${(c.dados.nome || 'personagem').replace(/\s+/g, '_')}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function importJSON(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  file.text().then((txt) => {
    try {
      const { sistema: _s, ...dados } = JSON.parse(txt);
      chars.importData(dados);
    } catch {
      s.error = 'Esse arquivo não é uma ficha válida.';
    }
  });
}

async function doDelete() {
  await chars.destroy(confirmDelete.value);
  confirmDelete.value = null;
}

const status = computed(() => {
  if (s.saving) return 'Salvando…';
  if (s.dirty) return 'Alterações não salvas';
  if (s.savedAt) return s.current?.local ? 'Salvo neste navegador' : 'Salvo na sua conta';
  return s.current?.local ? 'Guardada neste navegador' : 'Guardada na sua conta';
});
</script>

<template>
  <div class="sheets">
    <!-- Lista -->
    <section v-if="!s.current" class="list" aria-labelledby="sheets-title">
      <header class="list-head">
        <div>
          <h2 id="sheets-title">Fichas</h2>
          <p>{{ !online ? 'Como visitante, as fichas ficam só neste navegador.' : session.isMaster.value ? 'Como mestre, você vê e edita as fichas de todos os jogadores.' : 'Suas fichas ficam na sua conta e abrem em qualquer computador.' }}</p>
        </div>
        <button type="button" class="btn btn-primary" @click="createOpen = true"><Plus :size="18" /> Nova ficha</button>
      </header>

      <p v-if="s.error" class="error" role="alert">{{ s.error }}</p>
      <p v-if="s.loading" class="muted">Carregando fichas…</p>

      <div v-else-if="!s.list.length" class="empty">
        <p class="empty-title">Nenhuma ficha ainda</p>
        <p class="muted">Crie a primeira e escolha o sistema: Tormenta20, Ordem Paranormal ou Star Wars Saga.</p>
      </div>

      <section v-for="g in grupos" v-else :key="g.titulo" class="group" :aria-label="g.titulo">
      <h3 v-if="grupos.length > 1" class="group-title">{{ g.titulo }} <small>{{ g.fichas.length }}</small></h3>
      <ul class="cards">
        <li v-for="c in g.fichas" :key="c.id">
          <button type="button" class="card" @click="chars.open(c)">
            <span class="card-name">{{ c.nome }}</span>
            <span class="card-meta">
              {{ SISTEMAS[c.sistema].nome }}
              <span class="where"><HardDrive v-if="c.local" :size="13" /><Cloud v-else :size="13" />{{ c.local ? 'neste navegador' : 'na conta' }}</span>
            </span>
          </button>
          <span class="card-actions">
            <button
              v-if="c.local && online" type="button" class="icon-btn"
              :aria-label="`Enviar ${c.nome} para a sua conta`" title="Enviar para a sua conta"
              :disabled="!!s.uploading" @click="chars.upload(c)"
            ><Loader v-if="s.uploading === c.id" :size="16" class="spin" /><CloudUpload v-else :size="16" /></button>
            <button type="button" class="icon-btn is-danger" :aria-label="`Excluir ${c.nome}`" @click="confirmDelete = c"><Trash2 :size="16" /></button>
          </span>
        </li>
      </ul>
      </section>
    </section>

    <!-- Ficha aberta -->
    <section v-else class="open">
      <header class="bar">
        <button type="button" class="btn btn-ghost btn-sm" @click="back"><ArrowLeft :size="16" /> Fichas</button>
        <span class="bar-title">{{ s.current.dados.nome || s.current.nome }} <small>{{ SISTEMAS[s.current.sistema].nome }}<template v-if="donoAberta"> · ficha de {{ donoAberta }}</template></small></span>
        <span class="status" :class="{ warn: s.dirty }" role="status">{{ status }}</span>
        <button type="button" class="btn btn-sm" :disabled="!s.dirty || s.saving" @click="chars.persist()">Salvar</button>
        <button type="button" class="icon-btn" title="Exportar JSON" aria-label="Exportar ficha em JSON" @click="exportJSON"><Download :size="17" /></button>
        <button type="button" class="icon-btn" title="Importar JSON" aria-label="Importar ficha de um JSON" @click="importInput.click()"><Upload :size="17" /></button>
        <input ref="importInput" type="file" accept=".json,application/json" class="sr-only" @change="importJSON" />
      </header>
      <p v-if="s.error" class="error" role="alert">{{ s.error }}</p>
      <div ref="scroller" class="sheet-scroll">
        <div class="sheet-fit" :style="fitStyle">
          <component :is="SHEETS[s.current.sistema]" v-model="s.current.dados" :author="author" />
        </div>
      </div>
    </section>

    <BaseDialog :open="createOpen" title="Nova ficha" @close="createOpen = false">
      <form id="create-sheet" class="create" @submit.prevent="submitCreate">
        <label class="field"><span>Nome do personagem</span><input v-model="form.nome" class="input" maxlength="60" required autofocus /></label>
        <fieldset class="systems">
          <legend class="field-label">Sistema</legend>
          <label v-for="sys in SISTEMAS" :key="sys.id" class="sys" :class="{ on: form.sistema === sys.id }">
            <input v-model="form.sistema" type="radio" :value="sys.id" class="sr-only" />
            <span>{{ sys.nome }}</span>
          </label>
        </fieldset>
      </form>
      <template #actions>
        <button type="button" class="btn btn-ghost" @click="createOpen = false">Cancelar</button>
        <button type="submit" form="create-sheet" class="btn btn-primary" :disabled="!form.nome.trim()">Criar ficha</button>
      </template>
    </BaseDialog>

    <BaseDialog :open="!!confirmDelete" title="Excluir ficha?" @close="confirmDelete = null">
      <p>A ficha de <strong>{{ confirmDelete?.nome }}</strong> será apagada {{ confirmDelete?.local ? 'deste navegador' : 'da sua conta' }}. Não dá para desfazer.</p>
      <template #actions>
        <button type="button" class="btn btn-ghost" @click="confirmDelete = null">Manter</button>
        <button type="button" class="btn btn-danger" @click="doDelete">Excluir</button>
      </template>
    </BaseDialog>
  </div>
</template>

<style scoped>
.sheets { height: 100%; display: flex; flex-direction: column; min-height: 0; }

.list { padding: 28px clamp(18px, 4vw, 40px); display: grid; gap: 20px; align-content: start; overflow: auto; }
.list-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
.list-head h2 { font-size: 28px; color: var(--gold-soft); }
.list-head p { color: var(--text-muted); margin-top: 4px; }
.cards { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; }
.cards li { position: relative; }
.card {
  width: 100%; text-align: left; display: grid; gap: 6px; padding: 18px 84px 18px 18px;
  background: var(--paper); color: var(--paper-ink); border: 0; border-radius: 4px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
  transition: transform 0.15s var(--ease), box-shadow 0.15s;
}
.card:hover { transform: translateY(-2px) rotate(-0.4deg); box-shadow: 0 16px 30px rgba(0, 0, 0, 0.45); }
.card-name { font-size: 19px; font-weight: 650; }
.card-meta { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--paper-muted); }
.where { display: inline-flex; align-items: center; gap: 4px; }
.card-actions { position: absolute; top: 8px; right: 8px; display: flex; gap: 2px; }
.cards .icon-btn { color: var(--paper-muted); }
.spin { animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
.empty { padding: 40px 0; }
.empty-title { font-size: 20px; color: var(--gold-soft); margin-bottom: 6px; }
.muted { color: var(--text-muted); }
.error { background: rgba(192, 57, 43, 0.14); color: #f2a79d; padding: 10px 14px; border-radius: var(--radius-sm); }

.open { display: flex; flex-direction: column; min-height: 0; height: 100%; }
.bar {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  padding: 10px 64px 10px 16px; border-bottom: 1px solid var(--line); background: var(--ink-1);
}
.bar-title { font-weight: 650; color: var(--gold-soft); margin-right: auto; display: flex; gap: 8px; align-items: baseline; min-width: 0; }
.bar-title small { color: var(--text-muted); font-weight: 500; font-size: 13px; }
.group { display: grid; gap: 10px; }
.group-title { font-size: 15px; font-weight: 650; color: var(--text); display: flex; gap: 8px; align-items: baseline; }
.group-title small { color: var(--text-muted); font-weight: 500; font-size: 13px; }
.status { font-size: 13px; color: var(--text-muted); }
.status.warn { color: var(--amber); }
.open .error { margin: 10px 16px 0; }
.sheet-scroll { flex: 1; overflow: auto; padding: 22px clamp(10px, 3vw, 34px) 60px; container: sheet / inline-size; }
.sheet-fit { margin: 0 auto; color-scheme: light; }

.create { display: grid; gap: 16px; }
.systems { border: 0; padding: 0; margin: 0; display: grid; gap: 8px; }
.systems legend { margin-bottom: 6px; }
.sys {
  padding: 12px 14px; border: 1px solid var(--line); border-radius: var(--radius-sm); cursor: pointer;
  font-weight: 600; transition: border-color 0.15s, background 0.15s;
}
.sys.on { border-color: var(--gold); background: var(--gold-wash); color: var(--gold-soft); }
.sys:focus-within { outline: 2px solid var(--gold); outline-offset: 2px; }
</style>
