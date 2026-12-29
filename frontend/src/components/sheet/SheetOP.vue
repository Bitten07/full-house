<script setup>
// Ficha de Ordem Paranormal — reprodução da folha oficial do sistema.
import { ref } from 'vue';
import { Dices, Plus, Trash2 } from 'lucide-vue-next';
import { PERICIAS, SIGLAS, NOMES, GRAUS, CLASSES, bonusPericia, defesaTotal } from '@/lib/systems/op';
import { useRolls } from '@/stores/rolls';
import PortraitPicker from './PortraitPicker.vue';

const f = defineModel({ type: Object, required: true });
const props = defineProps({ author: { type: String, default: '' } });
const rolls = useRolls();
const face = ref('frente');

// Posição dos hexágonos ao redor do círculo, como na ficha.
const HEX = [
  { a: 'agi', pos: 'top' },
  { a: 'for', pos: 'left' },
  { a: 'int', pos: 'right' },
  { a: 'pre', pos: 'bottom-left' },
  { a: 'vig', pos: 'bottom-right' },
];

const num = (v) => Number(v) || 0;

function rolarAtributo(a) {
  rolls.rollPool(`Teste de ${SIGLAS[a]}`, num(f.value.atributos[a]), 0, { author: props.author });
}

function rolarPericia(p) {
  rolls.rollPool(p.nome, num(f.value.atributos[p.attr]), bonusPericia(f.value, p), { author: props.author });
}

function rolarAtaque(a) {
  if (!a.nome && !a.teste && !a.dano) return;
  rolls.rollAttack(a.nome, num(String(a.teste).replace('+', '')), a.dano, { author: props.author });
}

const addHabilidade = () => f.value.habilidades.push({ nome: '', descricao: '' });
const addRitual = () => f.value.rituais.push({ nome: '', circulo: 1, elemento: '', descricao: '' });
const addItem = () => f.value.inventario.push({ nome: '', categoria: '', espacos: '' });
</script>

<template>
  <div class="op">
    <nav class="faces" aria-label="Lados da ficha">
      <button type="button" :class="{ on: face === 'frente' }" @click="face = 'frente'">Frente</button>
      <button type="button" :class="{ on: face === 'verso' }" @click="face = 'verso'">Verso: habilidades, rituais e inventário</button>
    </nav>

    <article v-show="face === 'frente'" class="page">
      <span class="agent-tab" aria-hidden="true">Ficha de agente</span>

      <header class="head">
        <label class="bar-field"><span class="bar">Personagem</span><input v-model="f.nome" class="line big" /></label>
        <label class="bar-field"><span class="bar">Jogador</span><input v-model="f.jogador" class="line" /></label>
        <p class="system-mark" aria-hidden="true"><small>Ordem</small>Paranormal<small>RPG</small></p>
      </header>

      <div class="body">
        <div class="left">
          <section class="attr-wheel" aria-label="Atributos">
            <div class="hub">
              <span>Atributos</span>
              <PortraitPicker v-model="f.avatar" :size="68" class="hub-portrait" />
            </div>
            <div v-for="h in HEX" :key="h.a" class="hex" :class="h.pos">
              <button type="button" class="hex-name" :title="`Rolar ${NOMES[h.a]}`" @click="rolarAtributo(h.a)">
                <small>{{ NOMES[h.a] }}</small>
                <b>{{ SIGLAS[h.a] }}</b>
              </button>
              <input v-model.number="f.atributos[h.a]" class="hex-val" type="number" min="0" max="5" :aria-label="NOMES[h.a]" />
            </div>
          </section>

          <label class="bar-field wide"><span class="bar">Origem</span><input v-model="f.origem" class="line" /></label>
          <label class="bar-field wide"><span class="bar">Classe</span><input v-model="f.classe" class="line" list="op-classes" /></label>
          <datalist id="op-classes"><option v-for="c in CLASSES" :key="c" :value="c" /></datalist>

          <div class="nex-row">
            <div class="boxed">
              <span class="bar">NEX</span>
              <input v-model.number="f.nex" class="cell" type="number" min="0" max="99" step="5" aria-label="NEX" /><b>%</b>
              <input v-model.number="f.peRodada" class="cell" type="number" min="0" aria-label="PE por rodada" />
              <small>PE / rodada</small>
            </div>
            <label class="boxed"><span class="bar">Desl.</span><input v-model="f.deslocamento" class="cell wide-cell" /></label>
          </div>

          <div class="stats">
            <div v-for="s in [{ k: 'pv', t: 'PV', d: 'Pontos de vida' }, { k: 'pe', t: 'PE', d: 'Pontos de esforço' }]" :key="s.k" class="stat">
              <div class="stat-head"><b>{{ s.t }}</b><small>{{ s.d }}</small></div>
              <div class="stat-vals">
                <label><input v-model.number="f[s.k].atual" class="cell big" type="number" :aria-label="`${s.d} atuais`" /><small>Atual</small></label>
                <span class="slash">/</span>
                <label><input v-model.number="f[s.k].max" class="cell big" type="number" :aria-label="`${s.d} máximos`" /><small>Máx.</small></label>
              </div>
            </div>

            <div class="stat defense">
              <div class="shield"><span>Defesa</span><output aria-label="Defesa total">{{ defesaTotal(f) }}</output></div>
              <div class="formula">
                <b>=10 + AGI +</b>
                <label><input v-model.number="f.defesa.equipamento" class="line c" type="number" /><small>Equip.</small></label>
                <b>+</b>
                <label><input v-model.number="f.defesa.outros" class="line c" type="number" /><small>Outros</small></label>
              </div>
            </div>

            <div class="stat">
              <div class="stat-head"><b>SAN</b><small>Sanidade</small></div>
              <div class="stat-vals">
                <label><input v-model.number="f.san.atual" class="cell big" type="number" aria-label="Sanidade atual" /><small>Atual</small></label>
                <span class="slash">/</span>
                <label><input v-model.number="f.san.max" class="cell big" type="number" aria-label="Sanidade máxima" /><small>Máx.</small></label>
              </div>
            </div>
          </div>

          <label class="plain-field"><b>Proteção</b><input v-model="f.protecao" class="line" /></label>
          <label class="plain-field"><b>Resistências</b><input v-model="f.resistencias" class="line" /></label>
        </div>

        <section class="skills" aria-label="Perícias">
          <h3 class="bar bar-full">Perícias</h3>
          <div class="skills-head"><span>Perícia</span><span>Dados</span><span>Bônus</span><span>Treino</span><span>Outros</span></div>
          <ul>
            <li v-for="p in PERICIAS" :key="p.id">
              <button type="button" class="skill-name" :title="`Rolar ${p.nome}`" @click="rolarPericia(p)">{{ p.nome }}<sup>{{ p.carga ? '+' : '' }}{{ p.treinada ? '*' : '' }}</sup></button>
              <span class="dice">( {{ SIGLAS[p.attr] }} )</span>
              <output class="bonus">{{ bonusPericia(f, p) }}</output>
              <select v-model.number="f.pericias[p.id].grau" class="grade" :aria-label="`Treino em ${p.nome}`">
                <option v-for="g in GRAUS" :key="g.valor" :value="g.valor">{{ g.valor ? `+${g.valor}` : '—' }}</option>
              </select>
              <input v-model.number="f.pericias[p.id].outros" class="line c" type="number" :aria-label="`Outros bônus de ${p.nome}`" />
            </li>
          </ul>
          <p class="note">+ Penalidade de carga. * Somente treinado. Clique numa perícia para rolar.</p>
        </section>
      </div>

      <section class="attacks" aria-label="Ataques">
        <div class="attacks-head">
          <h3 class="bar">Ataques</h3><span>Teste</span><span>Dano</span><span>Crítico / alcance / especial</span><span></span>
        </div>
        <div v-for="(a, i) in f.ataques" :key="i" class="attack-row">
          <input v-model="a.nome" class="line" :aria-label="`Ataque ${i + 1}`" />
          <input v-model="a.teste" class="line c" :aria-label="`Teste do ataque ${i + 1}`" />
          <input v-model="a.dano" class="line c" :aria-label="`Dano do ataque ${i + 1}`" />
          <input v-model="a.especial" class="line" :aria-label="`Crítico, alcance e especial do ataque ${i + 1}`" />
          <button type="button" class="roll-btn" :aria-label="`Rolar ${a.nome || 'ataque ' + (i + 1)}`" @click="rolarAtaque(a)"><Dices :size="16" /></button>
        </div>
      </section>
    </article>

    <article v-show="face === 'verso'" class="page back">
      <section v-for="blk in [
        { key: 'habilidades', title: 'Habilidades e poderes', add: addHabilidade, label: 'Habilidade' },
        { key: 'rituais', title: 'Rituais', add: addRitual, label: 'Ritual' },
      ]" :key="blk.key" class="back-block">
        <div class="back-head"><h3 class="bar">{{ blk.title }}</h3>
          <button type="button" class="add" @click="blk.add"><Plus :size="15" /> {{ blk.label }}</button></div>
        <p v-if="!f[blk.key].length" class="empty">Nada anotado ainda.</p>
        <div v-for="(it, i) in f[blk.key]" :key="i" class="entry" :class="{ ritual: blk.key === 'rituais' }">
          <input v-model="it.nome" class="line strong" :placeholder="blk.label" />
          <template v-if="blk.key === 'rituais'">
            <label class="mini"><small>Círculo</small><input v-model.number="it.circulo" class="line c" type="number" min="1" max="4" /></label>
            <input v-model="it.elemento" class="line" placeholder="Elemento" />
          </template>
          <button type="button" class="del" :aria-label="`Remover ${it.nome || blk.label}`" @click="f[blk.key].splice(i, 1)"><Trash2 :size="15" /></button>
          <textarea v-model="it.descricao" class="lined" rows="2" placeholder="Custo, execução, efeito"></textarea>
        </div>
      </section>

      <section class="back-block">
        <div class="back-head"><h3 class="bar">Inventário</h3>
          <button type="button" class="add" @click="addItem"><Plus :size="15" /> Item</button></div>
        <div class="inv-head"><span>Item</span><span>Categoria</span><span>Espaços</span><span></span></div>
        <div v-for="(it, i) in f.inventario" :key="i" class="inv-row">
          <input v-model="it.nome" class="line" :aria-label="`Item ${i + 1}`" />
          <input v-model="it.categoria" class="line c" :aria-label="`Categoria do item ${i + 1}`" />
          <input v-model="it.espacos" class="line c" :aria-label="`Espaços do item ${i + 1}`" />
          <button type="button" class="del" :aria-label="`Remover ${it.nome || 'item'}`" @click="f.inventario.splice(i, 1)"><Trash2 :size="15" /></button>
        </div>
      </section>

      <div class="back-two">
        <section class="back-block"><h3 class="bar">Histórico</h3><textarea v-model="f.historia" class="lined tall" rows="9"></textarea></section>
        <section class="back-block"><h3 class="bar">Anotações</h3><textarea v-model="f.anotacoes" class="lined tall" rows="9"></textarea></section>
      </div>
    </article>
  </div>
</template>

<style scoped>
.op {
  --paper: #fbfbfa;
  --ink: #111;
  --grey: #8b8b8b;
  --head: "Cinzel", Georgia, serif;
  color: var(--ink);
}
.faces { display: flex; gap: 6px; margin-bottom: 14px; }
.faces button {
  border: 1px solid rgba(0, 0, 0, 0.2); background: rgba(255, 255, 255, 0.4);
  padding: 7px 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600; color: #333;
}
.faces button.on { background: var(--ink); color: #fff; border-color: var(--ink); }

.page {
  position: relative; background: var(--paper);
  padding: 28px 30px 26px 66px;
  box-shadow: 0 30px 60px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(0, 0, 0, 0.08);
}

input, select, textarea, output, button { font: inherit; color: inherit; }
input[type="number"] { -moz-appearance: textfield; appearance: textfield; }
input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
:focus-visible { outline: 2px solid var(--ink); outline-offset: 1px; }

/* Tarja vertical "Ficha de agente" */
.agent-tab {
  position: absolute; left: 0; top: 28px; height: 250px; width: 40px;
  background: var(--ink); color: #fff;
  writing-mode: vertical-rl; transform: rotate(180deg);
  display: grid; place-items: center;
  font-family: var(--head); font-weight: 700; font-size: 15px; letter-spacing: 0.08em; text-transform: uppercase;
  clip-path: polygon(0 0, 100% 6%, 100% 94%, 0 100%);
}

/* Barras pretas de rótulo */
.bar {
  display: inline-flex; align-items: center; margin: 0;
  background: var(--ink); color: #fff;
  font-family: var(--head); font-weight: 700; font-size: 14px; letter-spacing: 0.05em; text-transform: uppercase;
  padding: 3px 14px 3px 10px; white-space: nowrap;
  clip-path: polygon(0 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
}
.bar-full { display: flex; justify-content: center; clip-path: none; font-size: 16px; padding: 5px; }

.line {
  width: 100%; min-width: 0; border: 0; border-bottom: 1.5px solid var(--ink);
  background: transparent; outline: none; padding: 3px 4px 2px; font-size: 15px; border-radius: 0;
}
.line.c { text-align: center; }
.line.big { font-size: 20px; font-weight: 600; }
.line.strong { font-weight: 600; }
.line:focus, .cell:focus, .lined:focus { background: rgba(0, 0, 0, 0.05); }
.cell {
  width: 52px; height: 38px; text-align: center; border: 2px solid var(--ink); background: #fff;
  font-weight: 600; outline: none;
}
.cell.big { width: 64px; height: 48px; font-size: 22px; }
.wide-cell { width: 100%; }

/* Cabeçalho */
.head { display: grid; grid-template-columns: 1.4fr 1fr auto; gap: 18px; align-items: end; margin-bottom: 18px; }
.bar-field { display: grid; grid-template-columns: auto 1fr; align-items: end; gap: 0; }
.bar-field .line { border-bottom-width: 2px; }
.system-mark {
  display: grid; justify-items: center; line-height: 0.95;
  font-family: var(--head); font-weight: 700; font-size: 34px; text-transform: uppercase; letter-spacing: 0.02em;
}
.system-mark small { font-size: 16px; letter-spacing: 0.2em; }

.body { display: grid; grid-template-columns: 1fr 40%; gap: 28px; align-items: start; }
.left { display: grid; gap: 14px; }

/* Roda de atributos */
.attr-wheel { position: relative; height: 330px; margin: 4px 0 6px; }
.hub {
  position: absolute; left: 50%; top: 47%; transform: translate(-50%, -50%);
  width: 150px; height: 150px; border-radius: 50%; background: var(--ink); color: #fff;
  display: grid; place-items: center; align-content: center; gap: 4px; z-index: 1;
  box-shadow: 0 0 0 6px var(--paper), 0 0 0 8px var(--ink);
}
.hub span { font-family: var(--head); font-weight: 700; font-size: 15px; text-transform: uppercase; letter-spacing: 0.06em; }
.hub-portrait { color: #fff; }
.hex {
  position: absolute; width: 120px; height: 112px; z-index: 2;
  display: grid; justify-items: center; align-content: center; gap: 2px;
  background: var(--ink);
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%);
}
.hex::before {
  content: ""; position: absolute; inset: 4px; background: var(--paper); z-index: -1;
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%);
}
.hex > * { position: relative; }
.hex.top { left: calc(50% - 60px); top: 0; }
.hex.left { left: calc(50% - 190px); top: 92px; }
.hex.right { left: calc(50% + 70px); top: 92px; }
.hex.bottom-left { left: calc(50% - 140px); top: 214px; }
.hex.bottom-right { left: calc(50% + 20px); top: 214px; }
.hex-name { display: grid; justify-items: center; border: 0; background: none; padding: 0; cursor: pointer; line-height: 1.05; }
.hex-name small { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
.hex-name b { font-family: var(--head); font-size: 22px; }
.hex-name:hover b { text-decoration: underline; }
.hex-val {
  width: 42px; height: 34px; text-align: center; border: 2px solid var(--ink); border-radius: 50%;
  background: #fff; font-size: 19px; font-weight: 700; outline: none;
}

.wide { grid-template-columns: 110px 1fr; }
.wide .bar { justify-content: flex-start; }

.nex-row { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; align-items: center; }
.boxed { display: flex; align-items: center; gap: 6px; }
.boxed small { font-size: 11px; font-weight: 700; text-transform: uppercase; }

.stats { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 18px; }
.stat { display: grid; gap: 4px; border: 2px solid var(--ink); padding: 0 10px 8px 0; }
.stat-head { display: flex; align-items: center; gap: 8px; }
.stat-head b {
  background: var(--ink); color: #fff; font-family: var(--head); font-size: 24px; padding: 2px 12px 0 10px;
  clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%);
}
.stat-head small { font-size: 11px; font-weight: 700; text-transform: uppercase; line-height: 1.1; max-width: 80px; }
.stat-vals { display: flex; align-items: center; gap: 8px; padding-left: 10px; }
.stat-vals label { display: grid; justify-items: center; gap: 2px; }
.stat-vals small { font-size: 11px; color: #555; }
.slash { font-size: 26px; font-weight: 300; }

.defense { border: 0; padding: 0; grid-template-columns: 82px 1fr; align-items: center; }
.shield {
  height: 92px; background: var(--ink); color: #fff; display: grid; justify-items: center; align-content: center; gap: 0;
  clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%);
}
.shield span { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
.shield output { font-family: var(--head); font-size: 30px; font-weight: 700; }
.formula { display: flex; align-items: end; gap: 6px; flex-wrap: wrap; }
.formula b { font-size: 14px; padding-bottom: 4px; white-space: nowrap; }
.formula label { display: grid; justify-items: center; width: 54px; }
.formula small { font-size: 10.5px; color: #555; }

.plain-field { display: grid; grid-template-columns: 120px 1fr; align-items: end; gap: 8px; }
.plain-field b { font-size: 14px; text-transform: uppercase; letter-spacing: 0.03em; }

/* Perícias */
.skills { border: 2px solid var(--ink); }
.skills-head, .skills li {
  display: grid; grid-template-columns: 1fr 58px 42px 48px 42px; gap: 6px; align-items: center; padding: 0 8px;
}
.skills-head { font-size: 10.5px; font-weight: 700; text-transform: uppercase; padding-top: 6px; padding-bottom: 4px; border-bottom: 1.5px solid var(--ink); }
.skills-head span:not(:first-child) { text-align: center; }
.skills ul { list-style: none; margin: 0; padding: 2px 0; }
.skills li { height: 28px; }
.skills li:nth-child(odd) { background: rgba(0, 0, 0, 0.035); }
.skill-name { border: 0; background: none; padding: 0; text-align: left; font-size: 13.5px; font-weight: 600; text-transform: uppercase; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.skill-name:hover { text-decoration: underline; }
.skill-name sup { font-size: 10px; }
.dice { font-size: 11px; font-weight: 700; color: #555; text-align: center; }
.bonus { display: grid; place-items: center; height: 22px; border: 1.5px solid var(--ink); font-weight: 700; font-size: 13px; background: #fff; }
.grade { border: 0; border-bottom: 1.5px solid var(--ink); background: transparent; font-size: 13px; padding: 0; text-align: center; cursor: pointer; }
.skills .line { font-size: 13px; padding: 1px 0; }
.note { font-size: 11px; padding: 6px 10px 8px; color: #444; }

/* Ataques */
.attacks { margin-top: 24px; border-top: 3px solid var(--ink); }
.attacks-head, .attack-row {
  display: grid; grid-template-columns: 1.6fr 0.8fr 0.9fr 1.6fr 30px; gap: 12px; align-items: end;
}
.attacks-head { font-size: 11px; font-weight: 700; text-transform: uppercase; }
.attacks-head .bar { font-size: 16px; padding: 4px 22px 4px 12px; }
.attacks-head span { text-align: center; padding-bottom: 3px; }
.attack-row { margin-top: 10px; }
.roll-btn { width: 30px; height: 28px; display: grid; place-items: center; border: 0; background: none; color: var(--grey); border-radius: 4px; }
.roll-btn:hover { background: var(--ink); color: #fff; }

/* Verso */
.back { display: grid; gap: 22px; padding-left: 30px; }
.back-block { display: grid; gap: 10px; align-content: start; }
.back-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid var(--ink); }
.add { display: inline-flex; align-items: center; gap: 4px; border: 1.5px solid var(--ink); background: transparent; border-radius: 999px; padding: 3px 12px; margin-bottom: 4px; font-size: 13px; font-weight: 600; }
.add:hover { background: var(--ink); color: #fff; }
.empty { color: var(--grey); font-size: 14px; }
.entry { display: grid; grid-template-columns: 1fr 30px; gap: 6px 10px; align-items: end; }
.entry.ritual { grid-template-columns: 1.6fr 100px 1fr 30px; }
.entry .lined { grid-column: 1 / -1; }
.mini { display: grid; grid-template-columns: auto 1fr; align-items: end; gap: 6px; font-size: 12px; }
.del { width: 30px; height: 30px; display: grid; place-items: center; border: 0; background: none; color: var(--grey); border-radius: 4px; }
.del:hover { background: var(--ink); color: #fff; }
.inv-head, .inv-row { display: grid; grid-template-columns: 1.8fr 1fr 80px 30px; gap: 12px; align-items: end; }
.inv-head { font-size: 11px; font-weight: 700; text-transform: uppercase; }
.lined {
  width: 100%; border: 0; outline: none; resize: vertical;
  background: repeating-linear-gradient(transparent 0 27px, rgba(0, 0, 0, 0.7) 27px 28.5px);
  line-height: 28.5px; padding: 0 4px; font-size: 15px;
}
.tall { min-height: 260px; }
.back-two { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }

@container sheet (max-width: 719px) {
  .page { padding: 22px 14px 22px 14px; }
  .agent-tab { display: none; }
  .head, .body, .stats, .nex-row, .back-two { grid-template-columns: 1fr; }
  .system-mark { justify-self: start; order: -1; }
  .attr-wheel { transform: scale(0.85); transform-origin: top center; height: 290px; }
  .attacks { overflow-x: auto; }
  .attacks-head, .attack-row { min-width: 600px; }
  .entry.ritual { grid-template-columns: 1fr 30px; }
}
</style>
