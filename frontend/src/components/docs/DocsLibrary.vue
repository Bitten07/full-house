<script setup>
// Documentos da campanha: pastas, notas, imagens, PDFs e links.
// O mestre escolhe o que os jogadores podem ver.
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { Search, Plus, Upload, FileText, Image as ImageIcon, FileType, Link2, Paperclip, Trash2, ArrowLeft, Eye, EyeOff, Pencil, FolderOpen } from 'lucide-vue-next';
import { useDocs, FOLDER_COLORS } from '@/stores/docs';
import { readFileAsDataURL } from '@/lib/storage';
import BaseDialog from '@/components/ui/BaseDialog.vue';

const props = defineProps({ canEdit: { type: Boolean, default: false } });
const lib = useDocs();
const st = lib.state;

const query = ref('');
const folder = ref('all');
const tag = ref(null);
const openId = ref(null);
const fileInput = ref(null);
const dragging = ref(false);
const confirmId = ref(null);

const noteForm = reactive({ open: false, kind: 'note', nome: '', url: '' });
const folderForm = reactive({ open: false, id: null, nome: '', cor: FOLDER_COLORS[0] });

const ICONS = { note: FileText, image: ImageIcon, pdf: FileType, link: Link2, other: Paperclip };
const TYPE_LABEL = { note: 'Nota', image: 'Imagem', pdf: 'PDF', link: 'Link', other: 'Arquivo' };

const visible = computed(() => st.docs.filter((d) => props.canEdit || d.visibility === 'todos'));

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return visible.value.filter((d) => {
    if (folder.value !== 'all' && d.pasta !== folder.value) return false;
    if (tag.value && !d.tags.includes(tag.value)) return false;
    if (!q) return true;
    return d.nome.toLowerCase().includes(q)
      || d.tags.some((t) => t.toLowerCase().includes(q))
      || (d.tipo === 'note' && d.conteudo.toLowerCase().includes(q));
  });
});

const tags = computed(() => [...new Set(visible.value.flatMap((d) => d.tags))].sort());
const current = computed(() => st.docs.find((d) => d.id === openId.value));
const folderOf = (id) => st.pastas.find((p) => p.id === id);
const count = (id) => visible.value.filter((d) => d.pasta === id).length;

// Chrome bloqueia PDF em data: dentro de iframe; exibe via blob: URL.
const pdfUrl = ref(null);
watch(() => (current.value?.tipo === 'pdf' ? current.value.conteudo : null), async (data) => {
  if (pdfUrl.value) URL.revokeObjectURL(pdfUrl.value);
  pdfUrl.value = null;
  if (!data) return;
  const blob = await (await fetch(data)).blob();
  pdfUrl.value = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
}, { immediate: true });
onBeforeUnmount(() => { if (pdfUrl.value) URL.revokeObjectURL(pdfUrl.value); });

function fmt(ts) {
  return new Date(ts).toLocaleDateString('pt-BR');
}

function excerpt(d) {
  if (d.tipo === 'note') return d.conteudo.slice(0, 140) || 'Nota em branco';
  if (d.tipo === 'link') return d.conteudo;
  return TYPE_LABEL[d.tipo];
}

async function addFiles(files) {
  for (const file of files) {
    const tipo = lib.typeOfFile(file);
    const conteudo = tipo === 'note' ? await file.text() : await readFileAsDataURL(file);
    lib.addDoc({ nome: file.name.replace(/\.[^.]+$/, ''), tipo, conteudo, pasta: folder.value === 'all' ? null : folder.value });
  }
}

function onFiles(e) {
  addFiles([...(e.target.files || [])]);
  e.target.value = '';
}

function onDrop(e) {
  dragging.value = false;
  if (props.canEdit) addFiles([...(e.dataTransfer.files || [])]);
}

function createNote() {
  const nome = noteForm.nome.trim() || (noteForm.kind === 'link' ? noteForm.url : 'Nova nota');
  if (noteForm.kind === 'link' && !/^https?:\/\//i.test(noteForm.url.trim())) return;
  const d = lib.addDoc({
    nome, tipo: noteForm.kind, conteudo: noteForm.kind === 'link' ? noteForm.url.trim() : '',
    pasta: folder.value === 'all' ? null : folder.value,
  });
  noteForm.open = false;
  noteForm.nome = '';
  noteForm.url = '';
  openId.value = d.id;
}

function editFolder(p) {
  Object.assign(folderForm, p ? { open: true, id: p.id, nome: p.nome, cor: p.cor } : { open: true, id: null, nome: '', cor: FOLDER_COLORS[0] });
}
function saveFolder() {
  const nome = folderForm.nome.trim();
  if (!nome) return;
  if (folderForm.id) lib.updateFolder(folderForm.id, { nome, cor: folderForm.cor });
  else lib.addFolder(nome, folderForm.cor);
  folderForm.open = false;
}
function deleteFolder() {
  lib.removeFolder(folderForm.id);
  if (folder.value === folderForm.id) folder.value = 'all';
  folderForm.open = false;
}

function update(patch) {
  lib.updateDoc(openId.value, patch);
}
function tagsText(d) { return d.tags.join(', '); }
function setTags(v) { update({ tags: v.split(',').map((t) => t.trim()).filter(Boolean) }); }

function doDelete() {
  lib.removeDoc(confirmId.value);
  if (openId.value === confirmId.value) openId.value = null;
  confirmId.value = null;
}
</script>

<template>
  <div class="docs" @dragover.prevent="dragging = canEdit" @dragleave.self="dragging = false" @drop.prevent="onDrop">
    <!-- Leitura / edição de um documento -->
    <section v-if="current" class="reader">
      <header class="reader-bar">
        <button type="button" class="btn btn-ghost btn-sm" @click="openId = null"><ArrowLeft :size="16" /> Documentos</button>
        <span class="spacer"></span>
        <template v-if="canEdit">
          <button type="button" class="btn btn-sm" :aria-pressed="current.visibility === 'todos'" @click="update({ visibility: current.visibility === 'todos' ? 'mestre' : 'todos' })">
            <Eye v-if="current.visibility === 'todos'" :size="15" /><EyeOff v-else :size="15" />
            {{ current.visibility === 'todos' ? 'Jogadores veem' : 'Só o mestre vê' }}
          </button>
          <button type="button" class="icon-btn is-danger" aria-label="Excluir documento" @click="confirmId = current.id"><Trash2 :size="16" /></button>
        </template>
      </header>
      <div class="reader-scroll">
        <article class="sheet paper">
          <input v-if="canEdit" :value="current.nome" class="title-input" aria-label="Título" @input="update({ nome: $event.target.value })" />
          <h2 v-else class="title">{{ current.nome }}</h2>
          <div class="meta-row">
            <label v-if="canEdit" class="meta">Pasta
              <select :value="current.pasta || ''" class="select" @change="update({ pasta: $event.target.value || null })">
                <option value="">Sem pasta</option>
                <option v-for="p in st.pastas" :key="p.id" :value="p.id">{{ p.nome }}</option>
              </select>
            </label>
            <span v-else-if="folderOf(current.pasta)" class="meta">{{ folderOf(current.pasta).nome }}</span>
            <label v-if="canEdit" class="meta grow">Tags
              <input :value="tagsText(current)" class="input" placeholder="npc, porto, segredo" @change="setTags($event.target.value)" />
            </label>
            <span class="meta">Editado em {{ fmt(current.dataEdit) }}</span>
          </div>

          <textarea v-if="current.tipo === 'note' && canEdit" :value="current.conteudo" class="note-editor" placeholder="Escreva aqui…" aria-label="Conteúdo da nota" @input="update({ conteudo: $event.target.value })"></textarea>
          <p v-else-if="current.tipo === 'note'" class="note-read">{{ current.conteudo || 'Nota em branco.' }}</p>
          <img v-else-if="current.tipo === 'image'" :src="current.conteudo" :alt="current.nome" class="media" />
          <iframe v-else-if="current.tipo === 'pdf' && pdfUrl" :src="pdfUrl" class="pdf" :title="current.nome"></iframe>
          <a v-else-if="current.tipo === 'link'" :href="current.conteudo" target="_blank" rel="noopener noreferrer" class="link">{{ current.conteudo }}</a>
          <a v-else :href="current.conteudo" :download="current.nome" class="link">Baixar arquivo</a>
        </article>
      </div>
    </section>

    <!-- Biblioteca -->
    <section v-else class="library">
      <aside class="folders" aria-label="Pastas">
        <button type="button" class="folder" :class="{ on: folder === 'all' }" @click="folder = 'all'; tag = null">
          <FolderOpen :size="16" /> Tudo <span class="n">{{ visible.length }}</span>
        </button>
        <div v-for="p in st.pastas" :key="p.id" class="folder-row">
          <button type="button" class="folder" :class="{ on: folder === p.id }" @click="folder = p.id; tag = null">
            <span class="dot" :style="{ background: p.cor }"></span>{{ p.nome }} <span class="n">{{ count(p.id) }}</span>
          </button>
          <button v-if="canEdit" type="button" class="icon-btn edit" :aria-label="`Editar pasta ${p.nome}`" @click="editFolder(p)"><Pencil :size="13" /></button>
        </div>
        <button v-if="canEdit" type="button" class="btn btn-ghost btn-sm new-folder" @click="editFolder(null)"><Plus :size="15" /> Pasta</button>

        <div v-if="tags.length" class="tags">
          <p class="tags-title">Tags</p>
          <button v-for="t in tags" :key="t" type="button" class="tag" :class="{ on: tag === t }" :aria-pressed="tag === t" @click="tag = tag === t ? null : t">{{ t }}</button>
        </div>
      </aside>

      <div class="main">
        <header class="main-bar">
          <label class="search">
            <Search :size="16" />
            <span class="sr-only">Buscar documentos</span>
            <input v-model="query" type="search" placeholder="Buscar por nome, tag ou texto" />
          </label>
          <template v-if="canEdit">
            <button type="button" class="btn btn-sm" @click="noteForm.kind = 'note'; noteForm.open = true"><Plus :size="15" /> Nota</button>
            <button type="button" class="btn btn-sm" @click="noteForm.kind = 'link'; noteForm.open = true"><Link2 :size="15" /> Link</button>
            <button type="button" class="btn btn-sm btn-primary" @click="fileInput.click()"><Upload :size="15" /> Enviar arquivo</button>
            <input ref="fileInput" type="file" multiple accept="image/*,.pdf,.txt,.md" class="sr-only" @change="onFiles" />
          </template>
        </header>

        <p v-if="st.saveError" class="warn" role="alert">O navegador ficou sem espaço. O último arquivo pode não ter sido guardado; prefira imagens menores.</p>

        <div v-if="!filtered.length" class="empty">
          <p class="empty-title">{{ query || tag ? 'Nada encontrado' : canEdit ? 'Nenhum documento nesta pasta' : 'O mestre ainda não compartilhou documentos' }}</p>
          <p v-if="canEdit && !query && !tag" class="muted">Crie uma nota ou arraste imagens e PDFs para cá. Tudo começa visível só para você.</p>
        </div>

        <ul v-else class="grid">
          <li v-for="d in filtered" :key="d.id">
            <button type="button" class="doc" @click="openId = d.id">
              <span class="thumb" :class="d.tipo">
                <img v-if="d.tipo === 'image'" :src="d.conteudo" alt="" loading="lazy" />
                <component :is="ICONS[d.tipo] || Paperclip" v-else :size="26" />
              </span>
              <span class="doc-body">
                <span class="doc-name">{{ d.nome }}</span>
                <span class="doc-excerpt">{{ excerpt(d) }}</span>
                <span class="doc-meta">
                  <span v-if="folderOf(d.pasta)" class="dot" :style="{ background: folderOf(d.pasta).cor }"></span>
                  {{ TYPE_LABEL[d.tipo] }} · {{ fmt(d.dataEdit) }}
                  <EyeOff v-if="canEdit && d.visibility !== 'todos'" :size="13" class="hidden-ic" aria-label="Só o mestre vê" />
                </span>
              </span>
            </button>
          </li>
        </ul>
      </div>
      <div v-if="dragging" class="drop-hint">Solte para adicionar à biblioteca</div>
    </section>

    <BaseDialog :open="noteForm.open" :title="noteForm.kind === 'link' ? 'Novo link' : 'Nova nota'" @close="noteForm.open = false">
      <form id="note-form" class="form" @submit.prevent="createNote">
        <label class="field"><span>Título</span><input v-model="noteForm.nome" class="input" autofocus :placeholder="noteForm.kind === 'link' ? 'Opcional' : 'Ex.: O porto de Valkaria'" /></label>
        <label v-if="noteForm.kind === 'link'" class="field"><span>Endereço</span><input v-model="noteForm.url" class="input" type="url" placeholder="https://" required /></label>
      </form>
      <template #actions>
        <button type="button" class="btn btn-ghost" @click="noteForm.open = false">Cancelar</button>
        <button type="submit" form="note-form" class="btn btn-primary">Criar</button>
      </template>
    </BaseDialog>

    <BaseDialog :open="folderForm.open" :title="folderForm.id ? 'Editar pasta' : 'Nova pasta'" @close="folderForm.open = false">
      <form id="folder-form" class="form" @submit.prevent="saveFolder">
        <label class="field"><span>Nome</span><input v-model="folderForm.nome" class="input" autofocus /></label>
        <fieldset class="colors">
          <legend class="field-label">Cor</legend>
          <label v-for="c in FOLDER_COLORS" :key="c" class="swatch" :class="{ on: folderForm.cor === c }" :style="{ background: c }">
            <input v-model="folderForm.cor" type="radio" :value="c" class="sr-only" /><span class="sr-only">{{ c }}</span>
          </label>
        </fieldset>
      </form>
      <template #actions>
        <button v-if="folderForm.id" type="button" class="btn btn-danger del-folder" @click="deleteFolder">Excluir pasta</button>
        <button type="button" class="btn btn-ghost" @click="folderForm.open = false">Cancelar</button>
        <button type="submit" form="folder-form" class="btn btn-primary">Salvar</button>
      </template>
    </BaseDialog>

    <BaseDialog :open="!!confirmId" title="Excluir documento?" @close="confirmId = null">
      <p>Ele sai da biblioteca e não dá para desfazer.</p>
      <template #actions>
        <button type="button" class="btn btn-ghost" @click="confirmId = null">Manter</button>
        <button type="button" class="btn btn-danger" @click="doDelete">Excluir</button>
      </template>
    </BaseDialog>
  </div>
</template>

<style scoped>
.docs { position: relative; height: 100%; min-height: 0; display: flex; flex-direction: column; }
.library { flex: 1; min-height: 0; display: grid; grid-template-columns: 220px 1fr; }

.folders { padding: 18px 12px; border-right: 1px solid var(--line); overflow: auto; display: grid; align-content: start; gap: 2px; }
.folder-row { display: flex; align-items: center; }
.folder {
  flex: 1; display: flex; align-items: center; gap: 9px; width: 100%; padding: 8px 10px; border-radius: 8px;
  border: 0; background: transparent; color: var(--text-muted); text-align: left; font-weight: 550;
}
.folder:hover { background: var(--gold-wash); color: var(--text); }
.folder.on { background: var(--gold-wash); color: var(--gold-soft); }
.n { margin-left: auto; font-size: 12px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.dot { width: 9px; height: 9px; border-radius: 50%; flex: none; display: inline-block; }
.edit { width: 28px; height: 28px; opacity: 0; }
.folder-row:hover .edit, .edit:focus-visible { opacity: 1; }
.new-folder { justify-self: start; margin-top: 6px; }
.tags { margin-top: 18px; display: flex; flex-wrap: wrap; gap: 5px; }
.tags-title { width: 100%; font-size: 13px; color: var(--text-muted); font-weight: 600; margin-bottom: 4px; padding-left: 4px; }
.tag { border: 1px solid var(--line); background: transparent; color: var(--text-muted); font-size: 12.5px; padding: 3px 10px; border-radius: 999px; }
.tag.on { border-color: var(--gold); color: var(--gold-soft); background: var(--gold-wash); }

.main { min-height: 0; display: flex; flex-direction: column; }
.main-bar { display: flex; gap: 8px; align-items: center; padding: 14px 64px 14px 18px; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
.search { flex: 1; min-width: 180px; display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--ink-1); color: var(--text-muted); }
.search:focus-within { border-color: var(--gold); }
.search input { flex: 1; border: 0; background: none; outline: none; color: var(--text); }
.warn { margin: 12px 18px 0; padding: 10px 12px; border-radius: 8px; background: rgba(192, 57, 43, 0.14); color: #f2a79d; font-size: 14px; }

.grid { list-style: none; margin: 0; padding: 18px; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 14px; align-content: start; }
.doc {
  width: 100%; height: 100%; display: grid; grid-template-rows: 120px 1fr; text-align: left;
  border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--ink-1); padding: 0;
  transition: border-color 0.15s, transform 0.15s var(--ease);
}
.doc:hover { border-color: var(--line-strong); transform: translateY(-2px); }
.thumb { display: grid; place-items: center; background: var(--ink-2); color: var(--text-muted); overflow: hidden; }
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.thumb.note { background: var(--paper); color: var(--paper-muted); }
.thumb.pdf { color: #e0806e; }
.thumb.link { color: var(--blue); }
.doc-body { display: grid; gap: 4px; padding: 12px 14px 14px; align-content: start; }
.doc-name { font-weight: 650; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.doc-excerpt { font-size: 13px; color: var(--text-muted); display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.doc-meta { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #7d7360; margin-top: 4px; }
.hidden-ic { margin-left: auto; }

.empty { padding: 50px 24px; }
.empty-title { font-size: 19px; color: var(--gold-soft); font-weight: 600; }
.muted { color: var(--text-muted); margin-top: 6px; max-width: 46ch; }
.drop-hint {
  position: absolute; inset: 10px; display: grid; place-items: center; border-radius: 14px;
  border: 2px dashed var(--gold); background: rgba(10, 8, 6, 0.85); color: var(--gold-soft); font-weight: 600; font-size: 18px;
  pointer-events: none;
}

/* Leitor */
.reader { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.reader-bar { display: flex; align-items: center; gap: 8px; padding: 10px 64px 10px 16px; border-bottom: 1px solid var(--line); }
.spacer { flex: 1; }
.reader-scroll { flex: 1; overflow: auto; padding: 26px clamp(12px, 4vw, 40px) 60px; }
.sheet { max-width: 820px; margin: 0 auto; padding: clamp(22px, 4vw, 48px); border-radius: 3px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5); display: grid; gap: 16px; }
.title, .title-input { font-size: 30px; font-weight: 650; line-height: 1.15; color: var(--paper-ink); }
.title-input { width: 100%; border: 0; background: transparent; outline: none; padding: 0; border-bottom: 1px dashed transparent; }
.title-input:focus { border-bottom-color: var(--paper-line); }
.meta-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; padding-bottom: 14px; border-bottom: 1px solid var(--paper-line); }
.meta { display: grid; gap: 4px; font-size: 12.5px; color: var(--paper-muted); }
.meta .select, .meta .input { min-height: 34px; padding: 4px 10px; font-size: 14px; }
.meta.grow { flex: 1; min-width: 180px; }
.note-editor {
  min-height: 420px; width: 100%; border: 0; outline: none; resize: vertical; background: transparent;
  font-size: 17px; line-height: 1.7; color: var(--paper-ink);
}
.note-read { white-space: pre-wrap; font-size: 17px; line-height: 1.7; }
.media { width: 100%; border-radius: 2px; }
.pdf { width: 100%; height: 70vh; border: 0; background: #fff; }
.link { color: #1f5f9e; font-size: 16px; overflow-wrap: anywhere; }

.form { display: grid; gap: 14px; }
.colors { border: 0; padding: 0; margin: 0; display: flex; gap: 8px; flex-wrap: wrap; }
.colors legend { margin-bottom: 8px; }
.swatch { width: 28px; height: 28px; border-radius: 50%; cursor: pointer; }
.swatch.on { box-shadow: 0 0 0 2px var(--ink-2), 0 0 0 4px var(--gold-soft); }
.swatch:focus-within { outline: 2px solid var(--gold); outline-offset: 3px; }
.del-folder { margin-right: auto; }

@media (max-width: 760px) {
  .library { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
  .folders { border-right: 0; border-bottom: 1px solid var(--line); grid-auto-flow: column; grid-auto-columns: max-content; overflow-x: auto; padding: 10px; }
  .tags, .new-folder { display: none; }
}
</style>
