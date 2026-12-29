<script setup>
// Ficha de Tormenta20 — reprodução da folha oficial do sistema.
import { computed, ref } from 'vue';
import { Dices, Plus, Trash2 } from 'lucide-vue-next';
import {
  PERICIAS, SIGLAS, TAMANHOS, RACAS, CLASSES, bonusTreino, metadeNivel, totalPericia,
  defesaTotal, limiteCarga, cargaUsada,
} from '@/lib/systems/t20';
import { useRolls } from '@/stores/rolls';
import { signed } from '@/lib/dice';
import PortraitPicker from './PortraitPicker.vue';

const f = defineModel({ type: Object, required: true });
const props = defineProps({ author: { type: String, default: '' } });
const rolls = useRolls();

const face = ref('frente');

const ATTR_ORDER = ['for', 'des', 'con', 'int', 'sab', 'car'];
// Grupo de atributo exibido na primeira perícia de cada grupo, como na ficha.
const groupStart = computed(() => {
  const seen = new Set();
  return PERICIAS.map((p) => (seen.has(p.attr) ? false : (seen.add(p.attr), true)));
});

const treino = computed(() => bonusTreino(f.value.nivel));
const meioNivel = computed(() => metadeNivel(f.value.nivel));
const defesa = computed(() => defesaTotal(f.value));
const limite = computed(() => limiteCarga(f.value));
const usada = computed(() => cargaUsada(f.value));

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function rolarAtributo(a) {
  const v = num(f.value.atributos[a]);
  rolls.rollCheck(`Teste de ${SIGLAS[a]}`, v, { author: props.author });
}

function rolarPericia(p) {
  const total = totalPericia(f.value, p);
  const nome = p.especialidade && f.value.pericias[p.id].especialidade
    ? `${p.nome} (${f.value.pericias[p.id].especialidade})` : p.nome;
  rolls.rollCheck(nome, total, {
    author: props.author,
    breakdown: `½ nível ${meioNivel.value} · ${SIGLAS[p.attr]} ${signed(num(f.value.atributos[p.attr]))} · treino ${f.value.pericias[p.id].treinado ? treino.value : 0} · outros ${signed(num(f.value.pericias[p.id].outros))}`,
  });
}

function rolarAtaque(a) {
  if (!a.nome && !a.teste && !a.dano) return;
  rolls.rollAttack(a.nome, num(String(a.teste).replace('+', '')), a.dano, { author: props.author });
}

function addPoder() { f.value.poderes.push({ nome: '', descricao: '' }); }
function addMagia() { f.value.magias.push({ nome: '', circulo: 1, escola: '', descricao: '' }); }
</script>

<template>
  <div class="t20">
    <nav class="faces" aria-label="Lados da ficha">
      <button type="button" :class="{ on: face === 'frente' }" @click="face = 'frente'">Frente</button>
      <button type="button" :class="{ on: face === 'verso' }" @click="face = 'verso'">Verso: poderes, magias e história</button>
    </nav>

    <article v-show="face === 'frente'" class="page">
      <!-- ── Cabeçalho ── -->
      <header class="head">
        <div class="head-name">
          <div class="frame frame-ticket name-box">
            <PortraitPicker v-model="f.avatar" class="portrait" />
            <input v-model="f.nome" class="ink ink-xl" aria-label="Personagem" />
          </div>
          <span class="label">Personagem</span>
        </div>
        <div class="head-player">
          <span class="label">Jogador</span>
          <div class="frame frame-ticket"><input v-model="f.jogador" class="ink" aria-label="Jogador" /></div>
        </div>
        <p class="system-mark" aria-hidden="true">Tormenta<b>20</b></p>
      </header>

      <div class="identity">
        <label class="id-cell w-raca">
          <div class="frame frame-plain"><input v-model="f.raca" class="ink" list="t20-racas" /></div>
          <span class="label">Raça</span>
        </label>
        <label class="id-cell w-origem">
          <div class="frame frame-plain"><input v-model="f.origem" class="ink" /></div>
          <span class="label">Origem</span>
        </label>
        <div class="id-cell w-classe">
          <div class="frame frame-plain classe-nivel">
            <input v-model="f.classe" class="ink" list="t20-classes" aria-label="Classe" />
            <input v-model.number="f.nivel" class="ink ink-num nivel" type="number" min="1" max="20" aria-label="Nível" />
          </div>
          <span class="label">Classe &amp; nível</span>
        </div>
        <label class="id-cell w-divindade">
          <div class="frame frame-plain"><input v-model="f.divindade" class="ink" /></div>
          <span class="label">Divindade</span>
        </label>
      </div>
      <datalist id="t20-racas"><option v-for="r in RACAS" :key="r" :value="r" /></datalist>
      <datalist id="t20-classes"><option v-for="c in CLASSES" :key="c" :value="c" /></datalist>

      <div class="body">
        <!-- ── Coluna esquerda ── -->
        <div class="left">
          <section class="attrs brush-band" aria-label="Atributos">
            <div v-for="a in ATTR_ORDER" :key="a" class="attr">
              <button type="button" class="tab tab-attr" :title="`Rolar teste de ${SIGLAS[a]}`" @click="rolarAtributo(a)">
                <span>{{ SIGLAS[a] }}</span>
              </button>
              <div class="frame frame-attr">
                <input v-model.number="f.atributos[a]" class="ink ink-attr" type="number" min="-5" max="20" :aria-label="SIGLAS[a]" />
              </div>
            </div>
          </section>

          <section class="points brush-band" aria-label="Pontos de vida e mana">
            <div v-for="pt in [{ k: 'pv', t: 'Pontos de vida' }, { k: 'pm', t: 'Pontos de mana' }]" :key="pt.k" class="point">
              <div class="frame frame-octa point-max">
                <input v-model.number="f[pt.k].max" class="ink ink-big" type="number" :aria-label="`${pt.t} máximos`" />
                <small>Máximos</small>
              </div>
              <div class="frame frame-ticket point-cur">
                <span class="tab tab-title"><span>{{ pt.t }}</span></span>
                <div class="cur-row">
                  <button type="button" class="step" :aria-label="`Diminuir ${pt.t}`" @click="f[pt.k].atual = num(f[pt.k].atual) - 1">−</button>
                  <input v-model.number="f[pt.k].atual" class="ink ink-big" type="number" :aria-label="`${pt.t} atuais`" />
                  <button type="button" class="step" :aria-label="`Aumentar ${pt.t}`" @click="f[pt.k].atual = num(f[pt.k].atual) + 1">+</button>
                </div>
                <small>Atuais</small>
              </div>
            </div>
          </section>

          <section class="frame frame-ticket attacks" aria-label="Ataques">
            <div class="attacks-grid">
              <span class="title">Ataques</span>
              <span class="col">Teste de ataque</span><span class="col">Dano</span><span class="col">Crítico</span><span class="col">Tipo</span><span class="col">Alcance</span><span></span>
              <template v-for="(a, i) in f.ataques" :key="i">
                <input v-model="a.nome" class="line" :aria-label="`Ataque ${i + 1}`" />
                <input v-model="a.teste" class="line c" placeholder="" :aria-label="`Teste do ataque ${i + 1}`" />
                <input v-model="a.dano" class="line c" :aria-label="`Dano do ataque ${i + 1}`" />
                <input v-model="a.critico" class="line c" :aria-label="`Crítico do ataque ${i + 1}`" />
                <input v-model="a.tipo" class="line c" :aria-label="`Tipo do ataque ${i + 1}`" />
                <input v-model="a.alcance" class="line c" :aria-label="`Alcance do ataque ${i + 1}`" />
                <button type="button" class="roll-btn" :aria-label="`Rolar ${a.nome || 'ataque ' + (i + 1)}`" @click="rolarAtaque(a)"><Dices :size="16" /></button>
              </template>
            </div>
          </section>

          <div class="def-row">
            <section class="defense brush-band" aria-label="Defesa">
              <div class="shield">
                <span class="shield-title">Defesa</span>
                <output class="shield-val" aria-label="Defesa total">{{ defesa }}</output>
              </div>
              <span class="ten" aria-hidden="true">=10</span>
              <div class="frame frame-plain def-sum">
                <div class="sum">
                  <label><span>Mod. de Destreza</span>
                    <button type="button" class="line c toggle" :aria-pressed="f.defesa.usarDes" title="Somar Destreza na Defesa" @click="f.defesa.usarDes = !f.defesa.usarDes">{{ f.defesa.usarDes ? signed(num(f.atributos.des)) : '—' }}</button>
                  </label>
                  <i>+</i>
                  <label><span>Bônus de Armadura</span><input v-model.number="f.defesa.armadura" class="line c" type="number" /></label>
                  <i>+</i>
                  <label><span>Bônus de Escudo</span><input v-model.number="f.defesa.escudo" class="line c" type="number" /></label>
                  <i>+</i>
                  <label><span>Outros</span><input v-model.number="f.defesa.outros" class="line c" type="number" /></label>
                </div>
                <div class="sum sum-2">
                  <label class="inline"><span>Penalidade de Armadura</span><input v-model.number="f.defesa.penalidade" class="line c" type="number" min="0" /></label>
                  <label class="inline"><span>Redução de Dano</span><input v-model="f.defesa.reducao" class="line c" /></label>
                </div>
              </div>
            </section>

            <section class="frame frame-ticket effects" aria-label="Efeitos temporários">
              <span class="tab tab-title tab-center"><span>Efeitos temporários</span></span>
              <small class="hint">Condições, penalidades, perda de vida etc.</small>
              <textarea v-model="f.efeitos" class="lined" rows="4" aria-label="Efeitos temporários"></textarea>
            </section>
          </div>

          <div class="armor-row">
            <section class="frame frame-plain armor" aria-label="Armadura e escudo">
              <div class="armor-grid">
                <span class="title-sm">Armadura &amp; escudo</span><span class="col">Defesa</span><span class="col">Penalidade</span>
                <template v-for="(ar, i) in f.armaduras" :key="i">
                  <input v-model="ar.nome" class="line" :aria-label="`Armadura ou escudo ${i + 1}`" />
                  <input v-model="ar.defesa" class="line c" :aria-label="`Defesa ${i + 1}`" />
                  <input v-model="ar.penalidade" class="line c" :aria-label="`Penalidade ${i + 1}`" />
                </template>
              </div>
            </section>
            <section class="size frame frame-ticket" aria-label="Tamanho">
              <span class="label">Tamanho</span>
              <div class="frame frame-octa size-val">
                <select v-model="f.tamanho" class="ink" aria-label="Tamanho">
                  <option v-for="t in TAMANHOS" :key="t">{{ t }}</option>
                </select>
              </div>
            </section>
          </div>

          <div class="foot-row">
            <label class="frame frame-ticket strip"><span class="label">Pontos de experiência</span><input v-model.number="f.xp" class="ink" type="number" min="0" /></label>
            <label class="frame frame-ticket strip"><span class="label">Deslocamento</span><input v-model="f.deslocamento" class="ink" /></label>
          </div>
        </div>

        <!-- ── Coluna direita: perícias ── -->
        <div class="right">
          <section class="frame frame-skills skills" aria-label="Perícias">
            <div class="skills-head">
              <span class="col">Total</span>
              <span class="title">Perícias</span>
              <span class="col">Treino</span>
              <span class="col">Outros</span>
            </div>
            <ul class="skills-list">
              <li v-for="(p, i) in PERICIAS" :key="p.id" :class="{ 'group-end': PERICIAS[i + 1] && PERICIAS[i + 1].attr !== p.attr }">
                <output class="total">{{ totalPericia(f, p) }}</output>
                <button type="button" class="skill-name" :title="`Rolar ${p.nome}`" @click="rolarPericia(p)">
                  <span>{{ p.nome }}<template v-if="p.especialidade"> (<input v-model="f.pericias[p.id].especialidade" class="spec" :aria-label="`Especialidade de ${p.nome}`" @click.stop />)</template><sup v-if="p.treinada || p.armadura">{{ p.treinada ? '*' : '' }}{{ p.armadura ? '✝' : '' }}</sup></span>
                </button>
                <small v-if="groupStart[i + 1] && PERICIAS[i + 1]" class="attr-tag">{{ SIGLAS[PERICIAS[i + 1].attr] }}</small>
                <small v-if="i === 0" class="attr-tag first">FOR</small>
                <input v-model="f.pericias[p.id].treinado" type="checkbox" class="train" :aria-label="`${p.nome} treinada`" />
                <i>+</i>
                <input v-model.number="f.pericias[p.id].outros" class="line c outros" type="number" :aria-label="`Outros bônus de ${p.nome}`" />
              </li>
            </ul>
            <p class="skills-note">Total = 1/2 do nível + atributo + treino + outros<br><span>✝Penalidade de armadura.</span> <span>*Somente treinado.</span></p>
          </section>

          <aside class="side-tabs" aria-label="Bônus automáticos">
            <div class="side">
              <output class="circle" aria-label="Bônus de treinamento">+{{ treino }}</output>
              <span class="vertical">Bônus de treinamento</span>
            </div>
            <div class="side">
              <output class="circle" aria-label="Metade do nível">{{ meioNivel }}</output>
              <span class="vertical">1/2 do nível</span>
            </div>
          </aside>
        </div>
      </div>

      <!-- ── Equipamento ── -->
      <section class="frame frame-ticket equip" aria-label="Equipamento">
        <span class="tab tab-title tab-center tab-lg"><span>Equipamento</span></span>
        <div class="equip-cols">
          <div v-for="half in [0, 1]" :key="half" class="equip-grid">
            <span class="col-lg">Item</span><span class="col-lg">Qtd</span><span class="col-lg">Carga</span>
            <template v-for="(it, i) in f.equipamento.slice(half * 6, half * 6 + 6)" :key="i">
              <input v-model="it.nome" class="line" :aria-label="`Item ${half * 6 + i + 1}`" />
              <input v-model="it.qtd" class="line c" :aria-label="`Quantidade do item ${half * 6 + i + 1}`" />
              <input v-model="it.carga" class="line c" :aria-label="`Carga do item ${half * 6 + i + 1}`" />
            </template>
          </div>
        </div>
        <div class="equip-foot">
          <div class="coins">
            <label><b>TC</b><input v-model.number="f.moedas.tc" class="line c" type="number" min="0" /></label>
            <label><b>T$</b><input v-model.number="f.moedas.ts" class="line c" type="number" min="0" /></label>
            <label><b>TO</b><input v-model.number="f.moedas.to" class="line c" type="number" min="0" /></label>
            <small>1 TC = 1/10 T$ · 1 TO = 10 T$</small>
          </div>
          <div class="load">
            <span><b>Lim. carga</b><output class="line c">{{ limite }}</output></span>
            <span><b>Carga usada</b><output class="line c" :class="{ over: usada > limite }">{{ usada.toFixed(1).replace('.0', '') }}</output></span>
            <span><b>Carga máx.</b><output class="line c">{{ limite * 2 }}</output></span>
            <small>limite de carga = 10 + 2×Força (−1×Força se Força negativa) · carga máx = limite × 2</small>
          </div>
        </div>
      </section>
    </article>

    <!-- ── Verso ── -->
    <article v-show="face === 'verso'" class="page back">
      <section class="frame frame-ticket block">
        <div class="block-head"><span class="title">Poderes</span>
          <button type="button" class="add" @click="addPoder"><Plus :size="16" /> Poder</button></div>
        <p v-if="!f.poderes.length" class="empty">Poderes de raça, classe, origem e gerais.</p>
        <div v-for="(p, i) in f.poderes" :key="i" class="entry">
          <input v-model="p.nome" class="line entry-name" placeholder="Nome do poder" />
          <button type="button" class="del" :aria-label="`Remover ${p.nome || 'poder'}`" @click="f.poderes.splice(i, 1)"><Trash2 :size="15" /></button>
          <textarea v-model="p.descricao" class="lined" rows="2" placeholder="Efeito, custo em PM, pré-requisitos"></textarea>
        </div>
      </section>

      <section class="frame frame-ticket block">
        <div class="block-head"><span class="title">Magias</span>
          <button type="button" class="add" @click="addMagia"><Plus :size="16" /> Magia</button></div>
        <p v-if="!f.magias.length" class="empty">Magias conhecidas, por círculo.</p>
        <div v-for="(m, i) in f.magias" :key="i" class="entry entry-spell">
          <input v-model="m.nome" class="line entry-name" placeholder="Nome da magia" />
          <label class="mini"><span>Círculo</span><input v-model.number="m.circulo" class="line c" type="number" min="1" max="5" /></label>
          <input v-model="m.escola" class="line" placeholder="Escola" />
          <button type="button" class="del" :aria-label="`Remover ${m.nome || 'magia'}`" @click="f.magias.splice(i, 1)"><Trash2 :size="15" /></button>
          <textarea v-model="m.descricao" class="lined" rows="2" placeholder="Execução, alcance, efeito"></textarea>
        </div>
      </section>

      <div class="back-row">
        <section class="frame frame-ticket block">
          <span class="title">História</span>
          <textarea v-model="f.historia" class="lined tall" rows="10"></textarea>
        </section>
        <section class="frame frame-ticket block">
          <span class="title">Anotações</span>
          <textarea v-model="f.anotacoes" class="lined tall" rows="10"></textarea>
        </section>
      </div>
    </article>
  </div>
</template>

<style scoped>
/* ── Paleta e traço da folha de referência ── */
.t20 {
  --paper: #f3f1ec;
  --ink: #141414;
  --red: #b2282c;
  --grey: #6d6a66;
  --stroke: 2.5px;
  --label: "Cinzel", Georgia, serif;
  color: var(--ink);
  font-family: var(--font-ui);
}

.faces { display: flex; gap: 6px; margin-bottom: 14px; }
.faces button {
  border: 1px solid rgba(0, 0, 0, 0.2); background: rgba(255, 255, 255, 0.4);
  padding: 7px 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600; color: #3a352b;
}
.faces button.on { background: var(--ink); color: var(--paper); border-color: var(--ink); }

.page {
  position: relative;
  background:
    radial-gradient(120% 80% at 20% 10%, rgba(255, 255, 255, 0.7), transparent 60%),
    radial-gradient(90% 60% at 90% 90%, rgba(0, 0, 0, 0.035), transparent 70%),
    var(--paper);
  padding: 34px 34px 28px;
  box-shadow: 0 30px 60px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(0, 0, 0, 0.08);
  isolation: isolate;
}

/* ── Molduras: contorno preto grosso com pontas laterais (como as caixas da ficha) ── */
.frame { position: relative; z-index: 1; }
.frame::before, .frame::after { content: ""; position: absolute; z-index: -1; pointer-events: none; }
.frame::before { inset: 0; background: var(--ink); }
.frame::after { inset: var(--stroke); background: var(--paper); }

.frame-ticket::before, .frame-ticket::after {
  clip-path: polygon(8px 0, calc(100% - 8px) 0, calc(100% - 8px) calc(50% - 7px), 100% 50%, calc(100% - 8px) calc(50% + 7px), calc(100% - 8px) 100%, 8px 100%, 8px calc(50% + 7px), 0 50%, 8px calc(50% - 7px));
}
.frame-ticket { padding: 8px 18px; }
.frame-plain::before, .frame-plain::after {
  clip-path: polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px));
}
.frame-plain { padding: 6px 10px; }
.frame-octa::before, .frame-octa::after {
  clip-path: polygon(14px 0, calc(50% - 8px) 0, 50% 8px, calc(50% + 8px) 0, calc(100% - 14px) 0, 100% 14px, calc(100% - 6px) 50%, 100% calc(100% - 14px), calc(100% - 14px) 100%, calc(50% + 8px) 100%, 50% calc(100% - 8px), calc(50% - 8px) 100%, 14px 100%, 0 calc(100% - 14px), 6px 50%, 0 14px);
}
.frame-attr::before, .frame-attr::after {
  clip-path: polygon(0 0, 100% 0, 100% 42%, calc(100% - 7px) 50%, 100% 58%, 100% 100%, 0 100%, 0 58%, 7px 50%, 0 42%);
}
.frame-skills::before, .frame-skills::after {
  clip-path: polygon(0 0, 100% 0, 100% 100%, calc(50% + 10px) 100%, 50% calc(100% + 10px), calc(50% - 10px) 100%, 0 100%);
}

/* Pinceladas vermelhas por trás das caixas */
.brush-band { position: relative; isolation: isolate; }
.brush-band > * { position: relative; z-index: 1; }
.brush-band::after {
  content: ""; position: absolute; z-index: 0; left: 2%; right: 2%; top: 22%; bottom: 14%;
  background: var(--red);
  clip-path: polygon(0 8%, 3% 0, 30% 6%, 62% 0, 100% 5%, 98% 92%, 70% 100%, 35% 94%, 2% 100%);
}

.label {
  font-family: var(--label);
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--ink);
}

/* ── Tinta: campos parecem escritos na folha ── */
input, select, textarea, output { font: inherit; color: var(--ink); }
.ink {
  width: 100%; border: 0; background: transparent; outline: none;
  padding: 4px 2px; font-size: 17px; font-weight: 500;
}
.ink-xl { font-size: 26px; font-weight: 600; }
.ink-num { text-align: center; }
.ink-big { font-size: 28px; font-weight: 600; text-align: center; }
.ink-attr { font-size: 40px; font-weight: 600; text-align: center; height: 100%; }
.ink:focus, .line:focus, .lined:focus { background: rgba(178, 40, 44, 0.07); }
input[type="number"] { -moz-appearance: textfield; appearance: textfield; }
input[type="number"]::-webkit-inner-spin-button, input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }

.line {
  width: 100%; min-width: 0; border: 0; border-bottom: 1.5px solid var(--ink);
  background: transparent; outline: none; padding: 4px 3px 2px; font-size: 15px;
  border-radius: 0;
}
.line.c { text-align: center; }
.lined {
  width: 100%; border: 0; outline: none; resize: vertical;
  background: repeating-linear-gradient(transparent 0 27px, rgba(20, 20, 20, 0.75) 27px 28.5px);
  line-height: 28.5px; padding: 0 4px; font-size: 15px;
}
.tall { min-height: 300px; }
:focus-visible { outline: 2px solid var(--red); outline-offset: 1px; }

/* ── Abas com pontas (títulos de seção e de atributo) ── */
.tab {
  position: relative; display: inline-grid; place-items: center;
  border: 0; padding: 0; background: var(--ink);
  clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 100%, 0 100%);
}
.tab > span {
  display: block; margin: var(--stroke) var(--stroke) 0;
  padding: 3px 18px 2px;
  background: var(--paper);
  clip-path: polygon(9px 0, calc(100% - 9px) 0, 100% 100%, 0 100%);
  font-family: var(--label); font-weight: 700; font-size: 15px; text-transform: uppercase; white-space: nowrap;
}
.tab-title { position: absolute; top: -15px; left: 28px; }
.tab-center { left: 50%; transform: translateX(-50%); }
.tab-lg > span { font-size: 20px; padding: 4px 26px 3px; }

/* ── Cabeçalho ── */
.head { display: grid; grid-template-columns: 1.55fr 1fr 0.95fr; gap: 14px; align-items: start; }
.head-name { display: grid; gap: 6px; }
.name-box { display: flex; align-items: center; gap: 12px; min-height: 76px; }
.head-name { position: relative; }
.head-name::before {
  content: ""; position: absolute; left: -8px; top: -10px; width: 100%; height: 24px; z-index: 0;
  background: var(--red); clip-path: polygon(0 30%, 40% 0, 100% 40%, 96% 100%, 2% 90%);
}
.head-name::after {
  content: ""; position: absolute; left: 34%; top: 72px; width: 72%; height: 40px; z-index: 0;
  background: var(--red); clip-path: polygon(0 0, 100% 10%, 96% 100%, 4% 80%);
}
.head-name > * { position: relative; z-index: 1; }
.portrait { flex: none; }
.head-player { display: grid; gap: 2px; margin-top: 2px; }
.head-player .frame { min-height: 48px; display: flex; align-items: center; }
.system-mark {
  justify-self: end; margin-top: -4px;
  font-family: var(--label); font-weight: 700; font-size: 44px; line-height: 1;
  color: var(--red);
  text-shadow: 2px 2px 0 #3d0b0c;
}
.system-mark b { font-size: 0.62em; vertical-align: super; color: var(--ink); text-shadow: none; }

.identity {
  display: grid; grid-template-columns: 0.9fr 1.15fr 1.6fr 0.95fr; gap: 14px;
  margin: 4px 0 26px; padding-left: 18%;
}
.id-cell { display: grid; gap: 4px; }
.id-cell .frame { min-height: 46px; display: flex; align-items: center; }
.classe-nivel { gap: 8px; }
.classe-nivel .nivel { width: 52px; flex: none; border-left: 1.5px solid var(--ink); }

/* ── Corpo ── */
.body { display: grid; grid-template-columns: 1fr 34.5%; gap: 22px; align-items: start; }
.left { display: grid; gap: 22px; }

.attrs { display: grid; grid-template-columns: repeat(6, 1fr); gap: 16px; padding-top: 12px; }
.attr { display: grid; justify-items: center; }
.tab-attr { margin-bottom: -4px; z-index: 2; cursor: pointer; }
.tab-attr > span { font-size: 18px; padding: 2px 16px 1px; }
.tab-attr:hover > span { background: #fff; color: var(--red); }
.frame-attr { width: 100%; height: 84px; padding: 6px; }

.points { display: grid; grid-template-columns: 1fr 1fr; gap: 26px; padding-top: 14px; }
.point { display: grid; grid-template-columns: 96px 1fr; align-items: center; }
.point-max { display: grid; place-items: center; height: 104px; padding: 10px 8px 4px; z-index: 2; }
.point-max small, .point-cur small { font-size: 12.5px; color: #333; }
.point-cur { margin-left: -6px; height: 84px; display: grid; grid-template-rows: 1fr auto; justify-items: center; padding-top: 14px; }
.cur-row { display: flex; align-items: center; gap: 4px; width: 100%; }
.step {
  width: 26px; height: 26px; flex: none; border-radius: 50%;
  border: 1.5px solid var(--ink); background: transparent; font-weight: 700; line-height: 1;
}
.step:hover { background: var(--ink); color: var(--paper); }

.attacks { padding: 14px 22px 18px; }
.attacks-grid {
  display: grid; grid-template-columns: 2fr 1fr 1fr 0.9fr 0.9fr 1fr 28px;
  column-gap: 14px; row-gap: 10px; align-items: end;
}
.title {
  font-family: var(--label); font-weight: 700; font-size: 21px; text-transform: uppercase; line-height: 1;
}
.title-sm { font-family: var(--font-ui); font-weight: 700; font-size: 14px; text-transform: uppercase; }
.col { font-size: 13px; text-align: center; color: #222; }
.col-lg { font-family: var(--label); font-weight: 700; font-size: 16px; text-transform: uppercase; text-align: center; }
.roll-btn {
  width: 28px; height: 28px; display: grid; place-items: center; border-radius: 6px;
  border: 0; background: transparent; color: var(--grey);
}
.roll-btn:hover { background: var(--red); color: #fff; }

.def-row { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; align-items: start; }
.defense { display: grid; grid-template-columns: 100px 46px 1fr; align-items: center; }
.defense::after { top: 0; bottom: 30%; left: 0; right: 20%; }
.shield {
  position: relative; height: 132px; display: grid; justify-items: center; align-content: start; gap: 6px;
  padding-top: 10px; background: var(--ink);
  clip-path: polygon(0 0, 100% 0, 100% 68%, 50% 100%, 0 68%);
}
.shield::before {
  content: ""; position: absolute; inset: var(--stroke); background: var(--paper);
  clip-path: polygon(0 0, 100% 0, 100% 68%, 50% 100%, 0 68%);
}
.shield > * { position: relative; }
.shield-title { font-family: var(--label); font-weight: 700; font-size: 16px; text-transform: uppercase; }
.shield-val { font-size: 38px; font-weight: 700; line-height: 1; }
.ten {
  width: 46px; height: 46px; border-radius: 50%; background: var(--paper);
  border: var(--stroke) solid var(--ink); display: grid; place-items: center;
  font-weight: 700; font-size: 17px; margin-left: -10px; z-index: 2;
}
.def-sum { margin-left: -12px; padding: 10px 12px 10px 22px; display: grid; gap: 8px; }
.sum { display: grid; grid-template-columns: 1fr auto 1fr auto 1fr auto 1fr; gap: 4px; align-items: end; }
.sum label { display: grid; gap: 4px; text-align: center; }
.sum label span { font-size: 11.5px; line-height: 1.15; color: #222; }
.sum i { font-style: normal; font-weight: 600; padding-bottom: 4px; }
.sum-2 { grid-template-columns: 1fr 1fr; gap: 14px; }
.sum .inline { grid-template-columns: auto 1fr; align-items: end; text-align: left; }
.toggle { background: transparent; border-top: 0; border-left: 0; border-right: 0; cursor: pointer; font-weight: 600; }

.effects { padding: 22px 18px 12px; display: grid; gap: 6px; }
.hint { font-size: 12.5px; text-align: center; color: #222; }

.armor-row { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; align-items: center; }
.armor { padding: 10px 14px 14px; }
.armor-grid { display: grid; grid-template-columns: 2fr 0.8fr 0.8fr; column-gap: 14px; row-gap: 10px; align-items: end; }
.size { display: grid; grid-template-columns: 1fr 1.1fr; align-items: center; min-height: 64px; padding-right: 0; }
.size-val { height: 64px; display: grid; place-items: center; padding: 0 10px; }
.size-val select { text-align: center; appearance: none; cursor: pointer; font-weight: 600; }

.foot-row { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; }
.strip { display: flex; align-items: center; gap: 12px; min-height: 52px; }
.strip .label { white-space: nowrap; font-size: 14px; }

/* ── Perícias ── */
.right { display: grid; grid-template-columns: 1fr 46px; gap: 0; align-items: start; }
.skills { padding: 14px 14px 22px 12px; }
.right { position: relative; }
.right::before {
  content: ""; position: absolute; z-index: 0; top: 2%; bottom: 3%; right: 10px; width: 64px;
  background: var(--red); clip-path: polygon(0 0, 100% 1%, 96% 100%, 6% 98%);
}
.right > * { position: relative; z-index: 1; }
.skills-head { display: grid; grid-template-columns: 54px 1fr 44px 54px; align-items: end; gap: 6px; padding-bottom: 4px; }
.skills-head .title { font-size: 19px; border-bottom: 1.5px solid var(--ink); padding-bottom: 3px; }
.skills-head .col { font-size: 11px; font-family: var(--label); font-weight: 700; text-transform: uppercase; }
.skills-list { list-style: none; margin: 0; padding: 0; }
.skills-list li {
  position: relative;
  display: grid; grid-template-columns: 54px 1fr 20px 12px 42px; align-items: center; gap: 6px;
  height: 31px;
}
.total {
  height: 28px; display: grid; place-items: center; font-weight: 700; font-size: 15px;
  border: 2px solid var(--ink); border-radius: 7px 7px 7px 7px / 10px 10px 10px 10px;
  background: #fff;
}
.skill-name {
  border: 0; background: none; padding: 0 0 2px; text-align: left; cursor: pointer;
  font-family: var(--label); font-weight: 500; font-size: 15px; letter-spacing: 0.01em;
  font-variant: small-caps; text-transform: none;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.skill-name:hover { color: var(--red); }
.skill-name sup { font-size: 10px; margin-left: 1px; }
.group-end .skill-name { border-bottom: 1.5px solid #9a9794; }
.attr-tag {
  position: absolute; right: 108px; bottom: -3px; font-size: 10px; letter-spacing: 0.04em;
  color: #7a7672; font-weight: 600; background: var(--paper); padding: 0 2px; z-index: 2;
}
.attr-tag.first { bottom: auto; top: -14px; }
.spec { width: 82px; border: 0; border-bottom: 1px solid var(--ink); background: transparent; font: inherit; font-size: 13px; padding: 0 2px; }
.train {
  appearance: none; width: 15px; height: 15px; margin: 0; border-radius: 50%;
  border: 1.5px solid var(--ink); background: transparent; cursor: pointer; justify-self: center;
}
.train:checked { background: var(--ink); box-shadow: inset 0 0 0 2.5px var(--paper); }
.skills-list i { font-style: normal; font-weight: 600; text-align: center; }
.outros { font-size: 14px; padding: 2px 0 1px; }
.skills-note { margin-top: 10px; font-size: 12px; font-style: italic; text-align: center; color: #222; line-height: 1.4; }
.skills-note span { font-size: 11px; }

.side-tabs { display: grid; gap: 22px; padding-top: 4px; }
.side { display: grid; justify-items: center; gap: 6px; }
.circle {
  width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center;
  background: var(--paper); border: 3px solid var(--ink); font-weight: 700; font-size: 17px;
}
.vertical {
  writing-mode: vertical-rl; font-family: var(--label); font-weight: 700; font-size: 15px;
  text-transform: uppercase; padding: 12px 6px; background: var(--paper); border: var(--stroke) solid var(--ink);
  border-top: 0;
}

/* ── Equipamento ── */
.equip { margin-top: 30px; padding: 34px 26px 16px; }
.equip-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
.equip-grid { display: grid; grid-template-columns: 1fr 56px 64px; column-gap: 14px; row-gap: 10px; align-items: end; }
.equip-foot { display: grid; grid-template-columns: 1fr 1.25fr; gap: 40px; margin-top: 18px; align-items: end; }
.coins, .load { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px 16px; align-items: end; }
.coins label, .load span { display: grid; grid-template-columns: auto 1fr; gap: 8px; align-items: end; }
.coins b, .load b { font-family: var(--label); font-weight: 700; font-size: 15px; white-space: nowrap; }
.coins small, .load small { grid-column: 1 / -1; font-size: 12px; color: #4a4744; }
.load output { min-height: 25px; font-weight: 600; }
.load output.over { color: var(--red); }

/* ── Verso ── */
.back { display: grid; gap: 26px; padding-top: 40px; }
.block { padding: 16px 24px 18px; display: grid; gap: 12px; }
.block-head { display: flex; align-items: center; justify-content: space-between; }
.add {
  display: inline-flex; align-items: center; gap: 4px; border: 1.5px solid var(--ink); background: transparent;
  border-radius: 999px; padding: 4px 12px; font-weight: 600; font-size: 13px;
}
.add:hover { background: var(--ink); color: var(--paper); }
.empty { color: var(--grey); font-size: 14px; }
.entry { display: grid; grid-template-columns: 1fr 30px; gap: 6px 10px; }
.entry .lined { grid-column: 1 / -1; }
.entry-name { font-weight: 600; font-size: 16px; }
.entry-spell { grid-template-columns: 1.6fr 92px 1fr 30px; align-items: end; }
.mini { display: grid; grid-template-columns: auto 1fr; gap: 6px; align-items: end; font-size: 12px; }
.del { width: 30px; height: 30px; display: grid; place-items: center; border: 0; background: none; color: var(--grey); border-radius: 6px; }
.del:hover { background: var(--red); color: #fff; }
.back-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }

/* ── Telas estreitas: a folha vira uma coluna ── */
@container sheet (max-width: 719px) {
  .page { padding: 24px 16px; }
  .head { grid-template-columns: 1fr; }
  .system-mark { justify-self: start; order: -1; font-size: 34px; }
  .head-name::before, .head-name::after { display: none; }
  .identity { grid-template-columns: 1fr 1fr; padding-left: 0; }
  .body { grid-template-columns: 1fr; }
  .attrs { grid-template-columns: repeat(3, 1fr); row-gap: 20px; }
  .points, .def-row, .armor-row, .foot-row, .equip-cols, .equip-foot, .back-row { grid-template-columns: 1fr; }
  .attacks { overflow-x: auto; }
  .attacks-grid { min-width: 600px; }
  .defense { grid-template-columns: 90px 40px 1fr; }
  .sum { grid-template-columns: 1fr 1fr; }
  .sum i { display: none; }
  .entry-spell { grid-template-columns: 1fr 30px; }
}
</style>
