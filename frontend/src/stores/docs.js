// Biblioteca da campanha: pastas e documentos (notas, imagens, PDFs, links).
// Mesmas chaves do frontend antigo para manter o que já foi salvo.
import { reactive, watch } from 'vue';
import { load, save, uid } from '@/lib/storage';
import { enviar, enviarAgrupado, enviarEstado, marcarRemoto } from '@/services/remote';

export const FOLDER_COLORS = ['#d4af37', '#e74c3c', '#3b82c4', '#16a34a', '#8b5cf6', '#f97316', '#ec4899', '#06b6d4'];

const DEFAULT_FOLDERS = [
  { id: 'p1', nome: 'NPCs', cor: '#d4af37' },
  { id: 'p2', nome: 'Mapas', cor: '#3b82c4' },
  { id: 'p3', nome: 'Lore', cor: '#8b5cf6' },
  { id: 'p4', nome: 'Regras', cor: '#e74c3c' },
  { id: 'p5', nome: 'Missões', cor: '#16a34a' },
];

const state = reactive({
  docs: load('rpgDocs', []),
  pastas: load('rpgPastas', null) || DEFAULT_FOLDERS.map((p) => ({ ...p })),
  saveError: false,
});

watch(() => state.docs, (docs) => { state.saveError = !save('rpgDocs', docs); }, { deep: true });
watch(() => state.pastas, (p) => {
  save('rpgPastas', p);
  enviarEstado('pastas:estado', p);
}, { deep: true });

const copia = (id) => {
  const d = state.docs.find((x) => x.id === id);
  return d ? { ...d, tags: [...d.tags] } : null;
};

export function useDocs() {
  return { state, addDoc, updateDoc, removeDoc, addFolder, updateFolder, removeFolder, typeOfFile, remoto };
}

function addDoc(opts) {
  const now = Date.now();
  const doc = {
    id: uid('doc'),
    nome: opts.nome || 'Sem título',
    tipo: opts.tipo || 'note',
    pasta: opts.pasta || null,
    tags: opts.tags || [],
    conteudo: opts.conteudo || '',
    dataCriacao: now,
    dataEdit: now,
    visibility: opts.visibility || 'mestre',
  };
  state.docs.unshift(doc);
  enviar('doc:salvar', copia(doc.id));
  return doc;
}

function updateDoc(id, patch) {
  const d = state.docs.find((x) => x.id === id);
  if (!d) return;
  Object.assign(d, patch, { dataEdit: Date.now() });
  // Digitar numa nota gera uma mudança por tecla: envia no máximo a cada 400 ms.
  enviarAgrupado(`doc:${id}`, 'doc:salvar', () => copia(id), 400);
}

function removeDoc(id) {
  state.docs = state.docs.filter((d) => d.id !== id);
  enviar('doc:remover', id);
}

function addFolder(nome, cor) {
  const p = { id: uid('pasta'), nome, cor };
  state.pastas.push(p);
  return p;
}

function updateFolder(id, patch) {
  const p = state.pastas.find((x) => x.id === id);
  if (p) Object.assign(p, patch);
}

/** Remove a pasta; os documentos dela ficam sem pasta (não são apagados). */
function removeFolder(id) {
  state.pastas = state.pastas.filter((p) => p.id !== id);
  state.docs.forEach((d) => {
    if (d.pasta !== id) return;
    d.pasta = null;
    enviar('doc:salvar', copia(d.id));
  });
}

// ── Mudanças vindas do servidor ──────────────────────────
const remoto = {
  tudo(docs, pastas) {
    state.docs = docs || [];
    if (Array.isArray(pastas)) remoto.pastas(pastas);
  },
  doc(doc) {
    const i = state.docs.findIndex((d) => d.id === doc.id);
    if (i >= 0) state.docs[i] = doc; else state.docs.unshift(doc);
  },
  removido(id) {
    state.docs = state.docs.filter((d) => d.id !== id);
  },
  pastas(pastas) {
    marcarRemoto('pastas:estado', pastas);
    state.pastas = pastas;
  },
  exportar: () => JSON.parse(JSON.stringify({ docs: state.docs, pastas: state.pastas })),
};

function typeOfFile(file) {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type.startsWith('text/') || /\.(md|txt)$/i.test(file.name)) return 'note';
  return 'other';
}
