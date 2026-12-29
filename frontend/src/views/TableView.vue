<script setup>
// A mesa: mapa ao fundo, ferramentas presas nas bordas.
//  esquerda  → trilho de navegação (mapa, fichas, documentos)
//  direita   → gaveta com rolagens, combate e tokens
//  embaixo   → bandeja de dados
//  fichas e documentos abrem como folhas sobre o mapa
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Map as MapIcon, ScrollText, BookOpen, LogOut, Dices, Swords, CircleDot, PanelRightClose, PanelRightOpen, X } from 'lucide-vue-next';
import { useSession } from '@/stores/session';
import { useCombat } from '@/stores/combat';
import { disconnect, connection } from '@/services/socket';
import { iniciarSync, mesa } from '@/services/sync';
import MapStage from '@/components/table/MapStage.vue';
import DiceTray from '@/components/table/DiceTray.vue';
import RollSpotlight from '@/components/table/RollSpotlight.vue';
import RollLog from '@/components/table/RollLog.vue';
import CombatTracker from '@/components/table/CombatTracker.vue';
import TokenList from '@/components/table/TokenList.vue';
import CharacterSheets from '@/components/sheet/CharacterSheets.vue';
import DocsLibrary from '@/components/docs/DocsLibrary.vue';

const router = useRouter();
const session = useSession();
const combat = useCombat();

const user = computed(() => session.state.user);
const isMaster = session.isMaster;
const isGuest = session.isGuest;

const view = ref('map');        // 'map' | 'sheets' | 'docs'
const drawerTab = ref('rolls');  // 'rolls' | 'combat' | 'tokens'
const drawerOpen = ref(window.innerWidth > 1100);
const mapRef = ref(null);

const roleLabel = computed(() => (isGuest.value ? 'Visitante' : isMaster.value ? 'Mestre' : 'Jogador'));
const connLabel = computed(() => {
  if (connection.value === 'online') {
    const n = mesa.presentes.length;
    return n > 1 ? `${n} pessoas na mesa` : 'Só você na mesa';
  }
  return connection.value === 'connecting' ? 'Conectando…' : 'Sem conexão em tempo real';
});
// Outras pessoas conectadas (o próprio usuário fica de fora da fileira de rostos).
const outros = computed(() => mesa.presentes.filter((p) => p.id !== user.value?.id));

const NAV = [
  { id: 'map', label: 'Mapa', icon: MapIcon },
  { id: 'sheets', label: 'Fichas', icon: ScrollText },
  { id: 'docs', label: 'Documentos', icon: BookOpen },
];

const tabs = computed(() => [
  { id: 'rolls', label: 'Rolagens', icon: Dices },
  { id: 'combat', label: combat.state.combatentes.length ? `Combate · ${combat.state.rodada}ª` : 'Combate', icon: Swords },
  ...(isMaster.value ? [{ id: 'tokens', label: 'Tokens', icon: CircleDot }] : []),
]);

function openTab(id) {
  drawerTab.value = id;
  drawerOpen.value = true;
}

function logout() {
  disconnect();
  session.logout();
  router.push({ name: 'login' });
}

function onKey(e) {
  if (e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
  if (e.key === 'Escape' && view.value !== 'map') view.value = 'map';
}

onMounted(() => {
  if (!isGuest.value) iniciarSync();
  window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="table" :class="{ 'drawer-open': drawerOpen }">
    <!-- Trilho esquerdo -->
    <nav class="rail" aria-label="Seções da mesa">
      <p class="brand" title="Full House">FH</p>
      <button
        v-for="n in NAV" :key="n.id" type="button" class="rail-btn"
        :class="{ on: view === n.id }" :aria-current="view === n.id ? 'page' : undefined"
        @click="view = n.id"
      >
        <component :is="n.icon" :size="20" />
        <span>{{ n.label }}</span>
      </button>
      <span class="rail-spacer"></span>
      <div class="me" :title="`${user?.nome} · ${roleLabel}`">
        <span class="avatar">
          <img v-if="user?.avatar" :src="user.avatar" alt="" />
          <template v-else>{{ (user?.nome || '?').charAt(0).toUpperCase() }}</template>
        </span>
        <span class="me-text"><b>{{ user?.nome }}</b><small>{{ roleLabel }}</small></span>
      </div>
      <button type="button" class="rail-btn quiet" @click="logout"><LogOut :size="18" /><span>Sair</span></button>
    </nav>

    <!-- Mesa -->
    <main class="surface">
      <MapStage ref="mapRef" :can-edit="isMaster" />

      <div class="conn" :class="connection" role="status">
        <span class="conn-dot"></span>{{ isGuest ? 'Modo visitante: tudo fica neste navegador' : connLabel }}
        <ul v-if="!isGuest && outros.length" class="faces" aria-label="Na mesa">
          <li v-for="p in outros.slice(0, 6)" :key="p.id" :title="`${p.nome} · ${p.role === 'mestre' ? 'Mestre' : 'Jogador'}`" :class="{ gm: p.role === 'mestre' }">
            <img v-if="p.avatar" :src="p.avatar" alt="" />
            <template v-else>{{ p.nome.charAt(0).toUpperCase() }}</template>
            <span class="sr-only">{{ p.nome }}</span>
          </li>
        </ul>
      </div>

      <RollSpotlight />
      <div class="tray-dock"><DiceTray :author="user?.nome" /></div>

      <!-- Folhas sobre o mapa -->
      <Transition name="folio">
        <section v-if="view !== 'map'" class="folio" :aria-label="view === 'sheets' ? 'Fichas' : 'Documentos'">
          <button type="button" class="folio-close icon-btn" aria-label="Voltar para o mapa" title="Voltar para o mapa (Esc)" @click="view = 'map'"><X :size="20" /></button>
          <CharacterSheets v-if="view === 'sheets'" />
          <DocsLibrary v-else :can-edit="isMaster" />
        </section>
      </Transition>
    </main>

    <!-- Gaveta direita -->
    <aside class="drawer" :inert="!drawerOpen" aria-label="Painel da mesa">
      <div class="drawer-tabs" role="tablist">
        <button
          v-for="t in tabs" :key="t.id" type="button" role="tab" class="dtab"
          :class="{ on: drawerTab === t.id }" :aria-selected="drawerTab === t.id"
          @click="openTab(t.id)"
        >
          <component :is="t.icon" :size="16" />{{ t.label }}
        </button>
        <button type="button" class="icon-btn hide" aria-label="Recolher painel" @click="drawerOpen = false"><PanelRightClose :size="18" /></button>
      </div>
      <div class="drawer-body">
        <RollLog v-if="drawerTab === 'rolls'" />
        <CombatTracker v-else-if="drawerTab === 'combat'" :can-edit="isMaster" />
        <TokenList
          v-else
          @focus="(t) => { view = 'map'; mapRef.focusToken(t); }"
          @edit="(t) => mapRef.openEdit(t)"
          @add="mapRef.openCreate()"
        />
      </div>
    </aside>

    <button v-if="!drawerOpen" type="button" class="drawer-handle" aria-label="Abrir painel de rolagens e combate" @click="drawerOpen = true">
      <PanelRightOpen :size="18" /><span>Rolagens e combate</span>
    </button>
  </div>
</template>

<style scoped>
.table {
  --rail: 96px;
  --drawer: 360px;
  height: 100%;
  display: grid;
  grid-template-columns: var(--rail) 1fr 0;
  transition: grid-template-columns 0.3s var(--ease);
  overflow: hidden;
  background: var(--ink-0);
}
.table.drawer-open { grid-template-columns: var(--rail) 1fr var(--drawer); }

/* ── Trilho ── */
.rail {
  display: flex; flex-direction: column; align-items: stretch; gap: 4px;
  padding: 14px 8px; background: var(--ink-1); border-right: 1px solid var(--line); z-index: 5;
}
.brand {
  font-family: var(--font-display); font-weight: 700; font-size: 20px; color: var(--gold);
  text-align: center; padding: 4px 0 14px; margin-bottom: 6px; border-bottom: 1px solid var(--line);
}
.rail-btn {
  display: grid; justify-items: center; gap: 4px; padding: 10px 4px; border: 0; border-radius: 10px;
  background: transparent; color: var(--text-muted); font-size: 11.5px; font-weight: 600; min-width: 0;
  transition: background 0.15s, color 0.15s;
}
.rail-btn:hover { background: var(--gold-wash); color: var(--gold-soft); }
.rail-btn.on { background: var(--gold); color: #1b1404; }
.rail-btn.quiet { font-weight: 500; }
.rail-spacer { flex: 1; }
.me { display: grid; justify-items: center; gap: 6px; padding: 10px 0; border-top: 1px solid var(--line); }
.avatar {
  width: 38px; height: 38px; border-radius: 50%; overflow: hidden; display: grid; place-items: center;
  background: var(--gold-wash); border: 1px solid var(--line-strong); color: var(--gold); font-weight: 700;
}
.avatar img { width: 100%; height: 100%; object-fit: cover; }
.me-text { display: grid; text-align: center; max-width: 100%; }
.me-text b { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.me-text small { font-size: 11px; color: var(--gold); }

/* ── Mesa ── */
.surface { position: relative; min-width: 0; overflow: hidden; }
.tray-dock { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 15; }
.conn {
  position: absolute; left: 14px; top: 16px; z-index: 4; display: flex; align-items: center; gap: 8px;
  padding: 5px 10px; border-radius: 999px; font-size: 12.5px; color: var(--text-muted);
  background: rgba(17, 15, 11, 0.8); border: 1px solid var(--line);
}
.conn-dot { width: 7px; height: 7px; border-radius: 50%; background: #6b6250; }
.conn.online .conn-dot { background: var(--green); }
.conn.connecting .conn-dot { background: var(--amber); }
.faces { display: flex; list-style: none; margin: 0 0 0 4px; padding: 0; }
.faces li {
  width: 22px; height: 22px; margin-left: -5px; border-radius: 50%; overflow: hidden;
  display: grid; place-items: center; font-size: 11px; font-weight: 700; color: var(--gold-soft);
  background: var(--ink-2); border: 1.5px solid var(--ink-1); box-shadow: 0 0 0 1px var(--line-strong);
}
.faces li:first-child { margin-left: 0; }
.faces li.gm { box-shadow: 0 0 0 1px var(--gold); }
.faces img { width: 100%; height: 100%; object-fit: cover; }

.folio {
  position: absolute; inset: 0; z-index: 30;
  background:
    radial-gradient(120% 70% at 30% 0%, rgba(212, 175, 55, 0.05), transparent 60%),
    rgba(10, 8, 6, 0.97);
  display: flex; flex-direction: column;
}
.folio-close { position: absolute; top: 12px; right: 14px; z-index: 2; }
.folio-enter-active, .folio-leave-active { transition: opacity 0.22s, transform 0.3s var(--ease); }
.folio-enter-from, .folio-leave-to { opacity: 0; transform: translateY(18px); }

/* ── Gaveta ── */
.drawer {
  display: flex; flex-direction: column; min-width: 0; overflow: hidden;
  background: var(--ink-1); border-left: 1px solid var(--line);
}
.drawer-tabs { display: flex; align-items: center; gap: 2px; padding: 8px 8px 0; border-bottom: 1px solid var(--line); min-width: var(--drawer); }
.dtab {
  display: inline-flex; align-items: center; gap: 6px; padding: 10px 10px 11px; border: 0; background: none;
  color: var(--text-muted); font-weight: 600; font-size: 14px; white-space: nowrap;
  border-bottom: 2px solid transparent; margin-bottom: -1px;
}
.dtab:hover { color: var(--text); }
.dtab.on { color: var(--gold-soft); border-bottom-color: var(--gold); }
.hide { margin-left: auto; }
.drawer-body { flex: 1; min-height: 0; min-width: var(--drawer); }

.drawer-handle {
  position: fixed; right: 14px; top: 14px; z-index: 20;
  display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px;
  border-radius: 10px; border: 1px solid var(--line-strong); background: rgba(17, 15, 11, 0.92);
  color: var(--gold-soft); font-weight: 600; font-size: 13.5px;
}
.drawer-handle:hover { border-color: var(--gold); }

/* ── Telas médias: gaveta flutua por cima ── */
@media (max-width: 1100px) {
  .table, .table.drawer-open { grid-template-columns: var(--rail) 1fr; }
  .drawer {
    position: fixed; right: 0; top: 0; bottom: 0; width: min(var(--drawer), 100vw); z-index: 40;
    box-shadow: -20px 0 60px rgba(0, 0, 0, 0.6);
    transform: translateX(100%); transition: transform 0.3s var(--ease);
  }
  .drawer-open .drawer { transform: none; }
  .drawer-tabs, .drawer-body { min-width: 0; }
}

/* ── Celular: trilho vira barra inferior ── */
@media (max-width: 720px) {
  .table, .table.drawer-open { grid-template-columns: 1fr; grid-template-rows: 1fr auto; }
  .rail { order: 2; flex-direction: row; padding: 6px; border-right: 0; border-top: 1px solid var(--line); gap: 2px; }
  .brand, .me, .rail-spacer { display: none; }
  .rail-btn { flex: 1; padding: 6px 2px; }
  .surface { order: 1; }
  .tray-dock { bottom: 0; left: 0; right: 0; transform: none; }
  .conn { top: auto; bottom: 120px; left: 10px; }
  .drawer-handle { top: 10px; right: 10px; }
  .drawer-handle span { display: none; }
}
</style>
