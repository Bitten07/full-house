<script setup>
// Ordem de iniciativa. O mestre edita; jogadores acompanham.
import { computed, nextTick, reactive, ref } from 'vue';
import { ChevronLeft, ChevronRight, Dices, Plus, Trash2, Heart, Swords, Skull, UserRound } from 'lucide-vue-next';
import { useCombat } from '@/stores/combat';
import { useRolls } from '@/stores/rolls';
import { useSession } from '@/stores/session';
import { signed } from '@/lib/dice';
import BaseDialog from '@/components/ui/BaseDialog.vue';
import SheetSelect from '@/components/sheet/SheetSelect.vue';

const props = defineProps({ canEdit: { type: Boolean, default: false } });
const combat = useCombat();
const rolls = useRolls();
const session = useSession();
const st = combat.state;

const TIPOS = { pc: { label: 'Personagem', icon: UserRound }, npc: { label: 'NPC', icon: Heart }, enemy: { label: 'Inimigo', icon: Skull } };

const openId = ref(null);
const amount = ref('');
const addOpen = ref(false);
const endOpen = ref(false);
const FORM_VAZIO = { nome: '', iniciativa: '', hp: 10, hpAtual: '', tipo: 'enemy', ini: null, des: 0, fichaId: null };
const addForm = reactive({ ...FORM_VAZIO });
const seletor = ref(0); // recria o seletor de ficha depois de cada combatente adicionado

// Personagem de ficha: nome, PV e bônus de iniciativa vêm dela.
function usarFicha(escolha) {
  if (!escolha) { Object.assign(addForm, { ini: null, des: 0, fichaId: null, hpAtual: '' }); return; }
  const { entry, resumo } = escolha;
  Object.assign(addForm, {
    nome: resumo.nome,
    hp: resumo.pvMax || 10,
    hpAtual: resumo.pvMax ? resumo.pvAtual : '',
    tipo: 'pc',
    ini: resumo.ini,
    des: resumo.des,
    fichaId: entry.id,
  });
}

const iniTexto = computed(() => {
  const ini = addForm.ini;
  if (!ini) return '1d20';
  if (ini.dados !== 1) return `${ini.dados > 0 ? ini.dados : 2}d20${ini.dados > 0 ? '' : ' (menor)'}${ini.bonus ? signed(ini.bonus) : ''}`;
  return `1d20${ini.bonus ? signed(ini.bonus) : ''}`;
});

/** Rola a iniciativa pelo registro de rolagens (todos na mesa veem). */
function rolarIniciativaForm() {
  const nome = addForm.nome.trim() || 'Combatente';
  const label = `Iniciativa · ${nome}`;
  const author = session.state.user?.nome;
  const ini = addForm.ini;
  let r;
  if (ini && ini.dados !== 1) r = rolls.rollPool(label, ini.dados, ini.bonus, { author });
  else if (ini) r = rolls.rollCheck(label, ini.bonus, { author });
  else r = rolls.rollFormula('1d20', { label, author });
  addForm.iniciativa = r.total;
}
const condName = ref('');
const condColor = ref('#d4af37');

const aberto = computed(() => st.combatentes.find((c) => c.id === openId.value));

function toggle(id) {
  if (!props.canEdit) return;
  openId.value = openId.value === id ? null : id;
  amount.value = '';
}

function pct(c) {
  return Math.max(0, Math.min(100, (c.hpAtual / Math.max(1, c.hpMax)) * 100));
}
function hpColor(c) {
  const p = pct(c);
  return p > 60 ? 'var(--green)' : p > 25 ? 'var(--amber)' : 'var(--red)';
}

function applyHP(sign) {
  const v = Math.abs(parseInt(amount.value, 10));
  if (!v || !aberto.value) return;
  combat.ajustarPV(aberto.value.id, sign * v);
  amount.value = '';
}

function cond(id) {
  return combat.todasCondicoes.value.find((c) => c.id === id);
}

function toggleCond(id) {
  const c = aberto.value;
  if (!c) return;
  c.conds = c.conds.includes(id) ? c.conds.filter((x) => x !== id) : [...c.conds, id];
}

function newCond() {
  const nome = condName.value.trim();
  if (!nome || !aberto.value) return;
  const c = combat.criarCondicao(nome, condColor.value);
  aberto.value.conds.push(c.id);
  condName.value = '';
}

function submitAdd() {
  const nome = addForm.nome.trim();
  if (!nome) return;
  combat.adicionar({ ...addForm, nome });
  Object.assign(addForm, { ...FORM_VAZIO, tipo: addForm.tipo, hp: addForm.fichaId ? 10 : addForm.hp });
  seletor.value += 1;
  nextTick(() => document.getElementById('add-nome')?.focus());
}

function removeOpen() {
  combat.remover(openId.value);
  openId.value = null;
}

function end() {
  combat.encerrar();
  endOpen.value = false;
  openId.value = null;
}
</script>

<template>
  <div class="combat">
    <header class="round">
      <div>
        <p class="round-label">Rodada</p>
        <p class="round-num">{{ st.rodada }}</p>
      </div>
      <div v-if="canEdit" class="turn-ctrl">
        <button type="button" class="icon-btn" aria-label="Turno anterior" :disabled="st.turno < 0" @click="combat.turnoAnterior()"><ChevronLeft :size="18" /></button>
        <button type="button" class="btn btn-primary btn-sm" :disabled="!st.combatentes.length" @click="combat.proximoTurno()">
          {{ st.turno < 0 ? 'Começar' : 'Próximo turno' }} <ChevronRight :size="16" />
        </button>
      </div>
    </header>

    <ol class="order" aria-label="Ordem de iniciativa">
      <li v-if="!st.combatentes.length" class="empty">
        <Swords :size="26" />
        <p>Nenhum combate em andamento.</p>
        <p v-if="canEdit" class="muted">Adicione os combatentes com a iniciativa de cada um.</p>
      </li>
      <li v-for="(c, i) in combat.ordem.value" :key="c.id" class="item" :class="{ active: combat.ativoId.value === c.id, down: c.hpAtual <= 0, open: openId === c.id }">
        <button type="button" class="row" :aria-expanded="canEdit ? openId === c.id : undefined" :disabled="!canEdit" @click="toggle(c.id)">
          <span class="pos">{{ i + 1 }}</span>
          <span class="init" :title="`Iniciativa ${c.iniciativa}`">{{ c.iniciativa }}</span>
          <span class="who">
            <span class="name"><component :is="TIPOS[c.tipo]?.icon || Skull" :size="14" class="type" :class="c.tipo" />{{ c.nome }}</span>
            <span class="hp"><span class="hp-bar"><span :style="{ width: `${pct(c)}%`, background: hpColor(c) }"></span></span><span class="hp-txt">{{ c.hpAtual }}/{{ c.hpMax }}</span></span>
            <span v-if="c.conds.length" class="conds">
              <span v-for="id in c.conds" :key="id" class="cond" :style="{ '--c': cond(id)?.cor }">{{ cond(id)?.nome }}</span>
            </span>
          </span>
        </button>

        <!-- Inspetor do combatente aberto -->
        <div v-if="openId === c.id && canEdit" class="inspect">
          <div class="hp-ctrl">
            <input v-model="amount" class="input" type="number" min="0" placeholder="Valor" aria-label="Valor de dano ou cura" @keydown.enter.prevent="applyHP(-1)" />
            <button type="button" class="btn btn-sm btn-danger" @click="applyHP(-1)">Dano</button>
            <button type="button" class="btn btn-sm" @click="applyHP(1)">Cura</button>
            <button type="button" class="btn btn-sm btn-ghost" @click="c.hpAtual = c.hpMax">Restaurar</button>
          </div>
          <div class="grid3">
            <label class="field"><span>Nome</span><input v-model="c.nome" class="input" /></label>
            <label class="field"><span>Iniciativa</span><input v-model.number="c.iniciativa" class="input" type="number" /></label>
            <label class="field"><span>PV máximo</span><input v-model.number="c.hpMax" class="input" type="number" min="1" /></label>
          </div>
          <div class="grid2">
            <label class="field"><span>PV atual</span><input v-model.number="c.hpAtual" class="input" type="number" /></label>
            <label class="field"><span>Tipo</span>
              <select v-model="c.tipo" class="select"><option v-for="(t, k) in TIPOS" :key="k" :value="k">{{ t.label }}</option></select>
            </label>
          </div>
          <div class="field">
            <span>Condições</span>
            <div class="cond-pick">
              <button v-for="cd in combat.todasCondicoes.value" :key="cd.id" type="button" class="chip" :class="{ on: c.conds.includes(cd.id) }" :style="{ '--c': cd.cor }" :aria-pressed="c.conds.includes(cd.id)" @click="toggleCond(cd.id)">{{ cd.nome }}</button>
            </div>
            <form class="new-cond" @submit.prevent="newCond">
              <input v-model="condName" class="input" placeholder="Outra condição" aria-label="Nome da nova condição" />
              <input v-model="condColor" type="color" class="color" aria-label="Cor da nova condição" />
              <button type="submit" class="btn btn-sm">Criar</button>
            </form>
          </div>
          <button type="button" class="btn btn-sm btn-danger" @click="removeOpen"><Trash2 :size="14" /> Tirar do combate</button>
        </div>
      </li>
    </ol>

    <footer v-if="canEdit" class="foot">
      <button type="button" class="btn btn-sm" @click="addOpen = true"><Plus :size="16" /> Combatente</button>
      <button type="button" class="btn btn-sm btn-ghost" :disabled="!st.combatentes.length" title="Rola a iniciativa de todos, com o bônus da ficha quando houver" @click="combat.rolarIniciativas()"><Dices :size="16" /> Rolar iniciativas</button>
      <button type="button" class="btn btn-sm btn-ghost end" :disabled="!st.combatentes.length" @click="endOpen = true">Encerrar</button>
    </footer>

    <BaseDialog :open="addOpen" title="Adicionar combatente" @close="addOpen = false">
      <form id="add-comb" class="add" @submit.prevent="submitAdd">
        <SheetSelect :key="seletor" @escolher="usarFicha" />
        <label class="field"><span>Nome</span><input id="add-nome" v-model="addForm.nome" class="input" placeholder="Ex.: Goblin, Theron" autofocus /></label>
        <div class="grid3">
          <label class="field"><span>Iniciativa</span>
            <span class="ini-row">
              <input v-model="addForm.iniciativa" class="input" type="number" />
              <button type="button" class="icon-btn" :title="`Rolar ${iniTexto}`" :aria-label="`Rolar iniciativa: ${iniTexto}`" @click="rolarIniciativaForm"><Dices :size="16" /></button>
            </span>
          </label>
          <label class="field"><span>PV máximo</span><input v-model.number="addForm.hp" class="input" type="number" min="1" /></label>
          <label class="field"><span>Tipo</span>
            <select v-model="addForm.tipo" class="select"><option v-for="(t, k) in TIPOS" :key="k" :value="k">{{ t.label }}</option></select>
          </label>
        </div>
        <p class="muted small">
          <template v-if="addForm.fichaId">Iniciativa da ficha: {{ iniTexto }}<template v-if="addForm.hpAtual !== ''"> · PV {{ addForm.hpAtual }}/{{ addForm.hp }}</template>. </template>
          Depois de adicionar, o formulário continua aberto para o próximo.
        </p>
      </form>
      <template #actions>
        <button type="button" class="btn btn-ghost" @click="addOpen = false">Fechar</button>
        <button type="submit" form="add-comb" class="btn btn-primary" :disabled="!addForm.nome.trim()">Adicionar</button>
      </template>
    </BaseDialog>

    <BaseDialog :open="endOpen" title="Encerrar o combate?" @close="endOpen = false">
      <p>Todos os combatentes saem da ordem e a rodada volta para 1.</p>
      <template #actions>
        <button type="button" class="btn btn-ghost" @click="endOpen = false">Continuar lutando</button>
        <button type="button" class="btn btn-danger" @click="end">Encerrar</button>
      </template>
    </BaseDialog>
  </div>
</template>

<style scoped>
.combat { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.round { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 14px 16px 12px; border-bottom: 1px solid var(--line); }
.round-label { font-size: 13px; color: var(--text-muted); }
.round-num { font-family: var(--font-display); font-size: 30px; font-weight: 700; color: var(--gold); line-height: 1; }
.turn-ctrl { display: flex; align-items: center; gap: 4px; }

.order { flex: 1; overflow: auto; list-style: none; margin: 0; padding: 10px; display: grid; align-content: start; gap: 6px; }
.empty { display: grid; justify-items: center; gap: 6px; padding: 34px 10px; text-align: center; color: var(--text-muted); }
.empty p:first-of-type { color: var(--text); }
.muted { color: var(--text-muted); }
.small { font-size: 13px; }

.item { border-radius: 10px; background: var(--ink-2); border: 1px solid transparent; transition: border-color 0.15s, background 0.15s; }
.item.active { border-color: var(--gold); background: linear-gradient(90deg, rgba(212, 175, 55, 0.14), var(--ink-2) 60%); }
.item.down { opacity: 0.55; }
.item.down .name { text-decoration: line-through; }
.row {
  width: 100%; display: grid; grid-template-columns: 18px 34px 1fr; gap: 10px; align-items: center;
  padding: 10px 12px; border: 0; background: none; text-align: left;
}
.row:disabled { cursor: default; opacity: 1; }
.pos { font-size: 12px; color: var(--text-muted); text-align: center; }
.init {
  height: 34px; display: grid; place-items: center; border-radius: 8px; background: var(--ink-0);
  font-weight: 700; font-variant-numeric: tabular-nums; color: var(--gold-soft);
}
.active .init { background: var(--gold); color: #1b1404; }
.who { display: grid; gap: 5px; min-width: 0; }
.name { display: flex; align-items: center; gap: 6px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.type { flex: none; }
.type.pc { color: var(--gold); }
.type.npc { color: var(--blue); }
.type.enemy { color: var(--red-soft); }
.hp { display: flex; align-items: center; gap: 8px; }
.hp-bar { flex: 1; height: 5px; border-radius: 3px; background: rgba(0, 0, 0, 0.5); overflow: hidden; }
.hp-bar span { display: block; height: 100%; border-radius: 3px; transition: width 0.3s var(--ease), background 0.3s; }
.hp-txt { font-size: 12.5px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.conds { display: flex; flex-wrap: wrap; gap: 4px; }
.cond { font-size: 11.5px; padding: 1px 7px; border-radius: 999px; color: var(--c); background: color-mix(in srgb, var(--c) 16%, transparent); }

.inspect { display: grid; gap: 12px; padding: 4px 12px 14px; border-top: 1px solid var(--line); padding-top: 12px; }
.hp-ctrl { display: grid; grid-template-columns: 1fr auto auto auto; gap: 6px; }
.grid3 { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 8px; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.cond-pick { display: flex; flex-wrap: wrap; gap: 5px; }
.chip {
  border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); background: transparent;
  color: var(--text-muted); font-size: 12.5px; padding: 3px 9px; border-radius: 999px;
}
.chip.on { color: var(--c); background: color-mix(in srgb, var(--c) 18%, transparent); border-color: var(--c); font-weight: 600; }
.new-cond { display: grid; grid-template-columns: 1fr 40px auto; gap: 6px; margin-top: 6px; }
.color { width: 40px; height: 40px; padding: 2px; border: 1px solid var(--line); border-radius: 6px; background: var(--ink-1); }

.foot { display: flex; gap: 6px; padding: 10px 12px; border-top: 1px solid var(--line); flex-wrap: wrap; }
.foot .end { margin-left: auto; }
.add { display: grid; gap: 14px; }
.add .grid3 { grid-template-columns: 1.2fr 0.9fr 1.3fr; }
.ini-row { display: grid; grid-template-columns: 1fr auto; gap: 4px; align-items: center; }
</style>
