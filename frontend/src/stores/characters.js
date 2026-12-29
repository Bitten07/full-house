// Fichas de personagem. Com conta: salvas na API /personagens.
// Visitante ou servidor fora do ar: salvas no navegador.
import { reactive } from 'vue';
import { personagens } from '@/services/api';
import { SISTEMAS, idDoSistema, normalizar } from '@/lib/systems';
import { load, save, uid } from '@/lib/storage';
import { enviar } from '@/services/remote';

const LOCAL_KEY = 'rpgFichasLocais';
const LEGACY_KEY = 'fichaT20';

const state = reactive({
  list: [],          // [{ id, nome, sistema, local, donoId, dono }]
  current: null,     // { id, nome, sistema, local, dados }
  loading: false,
  saving: false,
  dirty: false,
  error: '',
  savedAt: null,
  uploading: null,  // id da ficha local sendo enviada para a conta
});

function localSheets() {
  const sheets = load(LOCAL_KEY, null);
  if (sheets) return sheets;
  // Primeira vez: traz a ficha única do frontend antigo, se existir.
  const legacy = load(LEGACY_KEY, null);
  const initial = legacy
    ? [{ id: uid('local'), nome: legacy.nomeChar || 'Personagem', sistema: 't20', dados: normalizar('t20', legacy) }]
    : [];
  save(LOCAL_KEY, initial);
  return initial;
}

export function useCharacters() {
  return { state, fetchList, open, create, persist, destroy, upload, markDirty, importData, close, lerFicha, recarregar };
}

// donoId/dono vêm da API (o mestre recebe as fichas de todos, com o dono de cada uma).
/**
 * Separa a lista em "suas fichas" e uma seção por jogador (o mestre vê todas).
 * Retorna [{ titulo, dono, fichas }]; `dono` é null para as do próprio usuário.
 */
export function agruparFichas(lista, meuId) {
  const meus = [];
  const porDono = new Map();
  for (const c of lista) {
    if (c.local || !c.donoId || c.donoId === meuId) { meus.push(c); continue; }
    const nome = c.dono || 'Jogador';
    if (!porDono.has(nome)) porDono.set(nome, []);
    porDono.get(nome).push(c);
  }
  const grupos = [];
  if (meus.length) grupos.push({ titulo: porDono.size ? 'Suas fichas' : 'Fichas', dono: null, fichas: meus });
  [...porDono].sort(([a], [b]) => a.localeCompare(b))
    .forEach(([nome, fichas]) => grupos.push({ titulo: `Fichas de ${nome}`, dono: nome, fichas }));
  return grupos;
}

function item(raw, local) {
  return {
    id: raw.id, nome: raw.nome, sistema: idDoSistema(raw.sistema), local,
    donoId: raw.usuario_id ?? null, dono: raw.dono?.nome ?? null,
  };
}

/** Lê os dados de uma ficha sem abri-la no editor (para virar token ou combatente). */
async function lerFicha(entry) {
  if (entry.local) {
    const sheet = localSheets().find((s) => s.id === entry.id);
    if (!sheet) throw new Error('Essa ficha não está mais neste navegador.');
    return { ...entry, dados: normalizar(entry.sistema, sheet.dados) };
  }
  const { personagem } = await personagens.buscar(entry.id);
  const sistema = idDoSistema(personagem.sistema);
  return { ...item(personagem, false), dados: normalizar(sistema, personagem.dados) };
}

/** Outra pessoa salvou a ficha aberta aqui: recarrega se não houver edição pendente. */
async function recarregar(id) {
  const c = state.current;
  if (!c || c.local || c.id !== id || state.dirty || state.saving) return;
  try {
    const { personagem } = await personagens.buscar(id);
    if (state.current?.id !== id || state.dirty) return;
    state.current.dados = normalizar(c.sistema, personagem.dados);
    state.current.nome = personagem.nome;
  } catch {
    // Sem acesso ou fora do ar: mantém o que está na tela.
  }
}

async function fetchList({ online }) {
  state.loading = true;
  state.error = '';
  const locals = localSheets().map((s) => item(s, true));
  try {
    if (!online) { state.list = locals; return; }
    const { personagens: remote } = await personagens.listar();
    state.list = [...remote.map((p) => item(p, false)), ...locals];
  } catch (err) {
    state.error = err.message;
    state.list = locals;
  } finally {
    state.loading = false;
  }
}

async function open(entry) {
  state.error = '';
  state.dirty = false;
  state.savedAt = null;
  if (entry.local) {
    const sheet = localSheets().find((s) => s.id === entry.id);
    if (!sheet) { state.error = 'Essa ficha não está mais neste navegador.'; return; }
    state.current = { ...entry, dados: normalizar(entry.sistema, sheet.dados) };
    return;
  }
  state.loading = true;
  try {
    const { personagem } = await personagens.buscar(entry.id);
    const sistema = idDoSistema(personagem.sistema);
    state.current = { ...item(personagem, false), dados: normalizar(sistema, personagem.dados) };
  } catch (err) {
    state.error = err.message;
  } finally {
    state.loading = false;
  }
}

function close() {
  state.current = null;
  state.dirty = false;
}

async function create({ nome, sistema, online }) {
  const dados = SISTEMAS[sistema].regras.vazia();
  dados.nome = nome;
  state.error = '';
  if (online) {
    try {
      const { personagem } = await personagens.criar({ nome, sistema, dados });
      const entry = { id: personagem.id, nome, sistema, local: false };
      state.list.unshift(entry);
      state.current = { ...entry, dados };
      state.dirty = false;
      return;
    } catch (err) {
      state.error = `${err.message} A ficha foi criada só neste navegador.`;
    }
  }
  const sheet = { id: uid('local'), nome, sistema, dados };
  save(LOCAL_KEY, [sheet, ...localSheets()]);
  const entry = { id: sheet.id, nome, sistema, local: true };
  state.list.unshift(entry);
  state.current = { ...entry, dados };
  state.dirty = false;
}

function markDirty() {
  state.dirty = true;
}

async function persist() {
  const c = state.current;
  if (!c || state.saving) return;
  const nome = c.dados.nome?.trim() || c.nome || 'Sem nome';
  state.saving = true;
  state.error = '';
  try {
    if (c.local) {
      const sheets = localSheets();
      const entry = { id: c.id, nome, sistema: c.sistema, dados: c.dados };
      const i = sheets.findIndex((s) => s.id === c.id);
      if (i >= 0) sheets[i] = entry; else sheets.unshift(entry);
      if (!save(LOCAL_KEY, sheets)) throw new Error('o navegador está sem espaço. Tente um retrato menor.');
    } else {
      await personagens.editar(c.id, { nome, sistema: c.sistema, dados: c.dados });
      enviar('ficha:salva', { id: c.id });
    }
    c.nome = nome;
    const listed = state.list.find((x) => x.id === c.id);
    if (listed) listed.nome = nome;
    state.dirty = false;
    state.savedAt = Date.now();
  } catch (err) {
    state.error = `Não foi salvo: ${err.message}`;
  } finally {
    state.saving = false;
  }
}

async function destroy(entry) {
  state.error = '';
  try {
    if (entry.local) save(LOCAL_KEY, localSheets().filter((s) => s.id !== entry.id));
    else await personagens.deletar(entry.id);
    state.list = state.list.filter((x) => x.id !== entry.id);
    if (state.current?.id === entry.id) state.current = null;
  } catch (err) {
    state.error = err.message;
  }
}

/** Envia uma ficha guardada no navegador para a conta (POST /personagens) e tira a cópia local. */
async function upload(entry) {
  if (!entry.local || state.uploading) return;
  const sheet = localSheets().find((s) => s.id === entry.id);
  if (!sheet) return;
  state.uploading = entry.id;
  state.error = '';
  try {
    const { personagem } = await personagens.criar({ nome: sheet.nome, sistema: sheet.sistema, dados: sheet.dados });
    save(LOCAL_KEY, localSheets().filter((s) => s.id !== entry.id));
    const i = state.list.findIndex((x) => x.id === entry.id);
    const remote = item(personagem, false);
    if (i >= 0) state.list.splice(i, 1, remote); else state.list.unshift(remote);
  } catch (err) {
    state.error = `Não foi possível enviar “${entry.nome}”: ${err.message}`;
  } finally {
    state.uploading = null;
  }
}

function importData(json) {
  if (!state.current) return;
  state.current.dados = normalizar(state.current.sistema, json);
  state.dirty = true;
}
