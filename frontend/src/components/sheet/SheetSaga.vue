<script setup>
// Ficha de Star Wars Saga Edition — reprodução da folha oficial do sistema.
import { ref } from 'vue';
import { Dices } from 'lucide-vue-next';
import { ATRIBUTOS, NOMES, PERICIAS, CONDICAO, mod, defesaTotal, limiarDano, totalPericia, penalidadeCondicao } from '@/lib/systems/saga';
import { useRolls } from '@/stores/rolls';
import { signed } from '@/lib/dice';
import PortraitPicker from './PortraitPicker.vue';

const f = defineModel({ type: Object, required: true });
const props = defineProps({ author: { type: String, default: '' } });
const rolls = useRolls();
const face = ref('frente');

const DEFESAS = [
  { id: 'reflexos', nome: 'Reflexos', attr: 'des' },
  { id: 'fortitude', nome: 'Fortitude', attr: 'con' },
  { id: 'vontade', nome: 'Vontade', attr: 'sab' },
];
const num = (v) => Number(v) || 0;

function rolarAtributo(a) {
  rolls.rollCheck(`Teste de ${NOMES[a]}`, mod(f.value.atributos[a]) + penalidadeCondicao(f.value), { author: props.author });
}
function rolarPericia(p) {
  rolls.rollCheck(p.nome, totalPericia(f.value, p), { author: props.author });
}
function rolarAtaque(a) {
  if (!a.nome && !a.bonus && !a.dano) return;
  rolls.rollAttack(a.nome, num(String(a.bonus).replace('+', '')) + penalidadeCondicao(f.value), a.dano, { author: props.author });
}
function setLadoSombrio(n) {
  f.value.ladoSombrio = f.value.ladoSombrio === n ? n - 1 : n;
}
</script>

<template>
  <div class="saga">
    <nav class="faces" aria-label="Lados da ficha">
      <button type="button" :class="{ on: face === 'frente' }" @click="face = 'frente'">Frente</button>
      <button type="button" :class="{ on: face === 'verso' }" @click="face = 'verso'">Verso: talentos, Força e equipamento</button>
    </nav>

    <article v-show="face === 'frente'" class="page">
      <header class="head">
        <div class="panel head-panel">
          <p class="caption">Ficha de personagem</p>
          <div class="row r-2">
            <label class="fld"><input v-model="f.nome" class="box strong" /><small>Nome</small></label>
            <label class="fld"><input v-model="f.jogador" class="box" /><small>Jogador</small></label>
          </div>
          <div class="row r-3">
            <label class="fld"><input v-model="f.classe" class="box" /><small>Classe</small></label>
            <label class="fld"><input v-model="f.especie" class="box" /><small>Espécie</small></label>
            <label class="fld narrow"><input v-model.number="f.nivel" class="box c" type="number" min="1" max="20" /><small>Nível</small></label>
          </div>
          <div class="row r-5">
            <label class="fld"><input v-model="f.idade" class="box" /><small>Idade</small></label>
            <label class="fld"><input v-model="f.sexo" class="box" /><small>Sexo</small></label>
            <label class="fld"><input v-model="f.altura" class="box" /><small>Altura</small></label>
            <label class="fld"><input v-model="f.peso" class="box" /><small>Peso</small></label>
            <label class="fld"><input v-model="f.destino" class="box" /><small>Destino</small></label>
          </div>
        </div>
        <div class="mark">
          <PortraitPicker v-model="f.avatar" :size="70" class="portrait" />
          <p class="system-mark" aria-hidden="true">Star Wars<small>Saga Edition</small></p>
        </div>
      </header>

      <div class="grid-top">
        <!-- Atributos -->
        <section class="panel attrs" aria-label="Atributos">
          <div class="attrs-head"><span></span><small>Valor</small><small>Mod.</small></div>
          <div v-for="a in ATRIBUTOS" :key="a" class="attr-row">
            <button type="button" class="tag" :title="`Rolar ${NOMES[a]}`" @click="rolarAtributo(a)">{{ NOMES[a] }}</button>
            <input v-model.number="f.atributos[a]" class="box c strong" type="number" min="1" max="40" :aria-label="NOMES[a]" />
            <output class="box c mod">{{ signed(mod(f.atributos[a])) }}</output>
          </div>
        </section>

        <!-- Vida e recursos -->
        <section class="panel vitals" aria-label="Pontos de vida e recursos">
          <div class="vital-hp">
            <span class="tag">Pontos de vida</span>
            <div class="hp">
              <label class="fld"><input v-model.number="f.pv.atual" class="box c big" type="number" /><small>Atual</small></label>
              <label class="fld"><input v-model.number="f.pv.max" class="box c big" type="number" /><small>Máximo</small></label>
            </div>
          </div>
          <div class="vital-line">
            <span class="tag">Limiar de dano</span>
            <output class="box c strong">{{ limiarDano(f) }}</output>
            <label class="fld tiny"><input v-model.number="f.limiarExtra" class="box c" type="number" /><small>Outros</small></label>
          </div>
          <div class="vital-line">
            <span class="tag">Deslocamento</span>
            <input v-model="f.deslocamento" class="box" aria-label="Deslocamento" />
          </div>
          <div class="vital-line three">
            <label class="fld"><input v-model.number="f.bba" class="box c" type="number" /><small>Bônus base de ataque</small></label>
            <label class="fld"><input v-model.number="f.pontosForca" class="box c" type="number" min="0" /><small>Pontos da Força</small></label>
            <label class="fld"><input v-model.number="f.pontosDestino" class="box c" type="number" min="0" /><small>Pontos de destino</small></label>
          </div>
        </section>

        <!-- Trilha de condição -->
        <section class="panel condition" aria-label="Trilha de condição">
          <span class="tag">Trilha de condição</span>
          <ol>
            <li v-for="c in CONDICAO" :key="c.passo">
              <button type="button" :class="{ on: f.condicao === c.passo, dead: c.passo === 5 }" :aria-pressed="f.condicao === c.passo" @click="f.condicao = c.passo">
                <span class="step-name">{{ c.nome }}</span>
                <small v-if="c.passo > 0 && c.passo < 5">em defesas, ataques e perícias</small>
                <small v-else-if="c.passo === 5">inconsciente ou incapaz de agir</small>
              </button>
            </li>
          </ol>
        </section>
      </div>

      <!-- Defesas -->
      <section class="panel defenses" aria-label="Defesas">
        <span class="tag tag-title">Defesas</span>
        <div class="def-head"><span></span><small>Total</small><span></span><small>Nível ou armadura</small><small>Mod.</small><small>Classe</small><small>Outros</small></div>
        <div v-for="d in DEFESAS" :key="d.id" class="def-row">
          <span class="tag">{{ d.nome }}</span>
          <output class="box c strong big">{{ defesaTotal(f, d.id) }}</output>
          <b class="eq">= 10 +</b>
          <input v-model.number="f.defesas[d.id].nivelArmadura" class="box c" type="number" :aria-label="`${d.nome}: nível ou armadura`" />
          <output class="box c mod">{{ signed(mod(f.atributos[d.attr])) }}</output>
          <input v-model.number="f.defesas[d.id].classe" class="box c" type="number" :aria-label="`${d.nome}: bônus de classe`" />
          <input v-model.number="f.defesas[d.id].outros" class="box c" type="number" :aria-label="`${d.nome}: outros`" />
        </div>
      </section>

      <!-- Ataques -->
      <section class="panel attacks" aria-label="Ataques">
        <span class="tag tag-title">Ataques</span>
        <div class="atk-head"><small>Arma</small><small>Bônus</small><small>Dano</small><small>Crítico</small><small>Tipo</small><small>Notas</small><span></span></div>
        <div v-for="(a, i) in f.ataques" :key="i" class="atk-row">
          <input v-model="a.nome" class="box" :aria-label="`Arma ${i + 1}`" />
          <input v-model="a.bonus" class="box c" :aria-label="`Bônus da arma ${i + 1}`" />
          <input v-model="a.dano" class="box c" :aria-label="`Dano da arma ${i + 1}`" />
          <input v-model="a.critico" class="box c" :aria-label="`Crítico da arma ${i + 1}`" />
          <input v-model="a.tipo" class="box c" :aria-label="`Tipo da arma ${i + 1}`" />
          <input v-model="a.notas" class="box" :aria-label="`Notas da arma ${i + 1}`" />
          <button type="button" class="roll" :aria-label="`Rolar ${a.nome || 'ataque ' + (i + 1)}`" @click="rolarAtaque(a)"><Dices :size="16" /></button>
        </div>
      </section>

      <!-- Perícias -->
      <section class="panel skills" aria-label="Perícias">
        <span class="tag tag-title">Perícias</span>
        <div class="skills-grid">
          <div v-for="p in PERICIAS" :key="p.id" class="skill">
            <output class="box c strong total">{{ totalPericia(f, p) }}</output>
            <button type="button" class="skill-name" :title="`Rolar ${p.nome}`" @click="rolarPericia(p)">{{ p.nome }}<sup v-if="p.treinada">*</sup><sup v-if="p.armadura">✝</sup></button>
            <label class="chk"><input v-model="f.pericias[p.id].treinado" type="checkbox" /><small>Trein.</small></label>
            <label class="chk"><input v-model="f.pericias[p.id].foco" type="checkbox" /><small>Foco</small></label>
            <input v-model.number="f.pericias[p.id].outros" class="box c outros" type="number" :aria-label="`Outros bônus de ${p.nome}`" />
          </div>
        </div>
        <p class="note">Total = ½ nível + mod. + 5 treinada + 5 foco + outros. * Somente treinada. ✝ Penalidade de armadura.</p>
      </section>

      <!-- Lado Sombrio -->
      <section class="panel dark" aria-label="Lado Sombrio">
        <span class="tag">Lado Sombrio</span>
        <div class="dark-track">
          <button
            v-for="n in 20" :key="n" type="button"
            :class="{ on: n <= f.ladoSombrio, limit: n === num(f.atributos.sab) }"
            :aria-label="`Pontuação de Lado Sombrio ${n}`" :aria-pressed="n <= f.ladoSombrio"
            @click="setLadoSombrio(n)"
          >{{ n }}</button>
        </div>
      </section>
    </article>

    <article v-show="face === 'verso'" class="page back">
      <section class="panel block"><span class="tag tag-title">Talentos e características de classe</span><textarea v-model="f.talentos" class="area" rows="8"></textarea></section>
      <section class="panel block"><span class="tag tag-title">Poderes da Força</span><textarea v-model="f.poderesForca" class="area" rows="6"></textarea></section>
      <div class="back-two">
        <section class="panel block">
          <span class="tag tag-title">Equipamento</span>
          <textarea v-model="f.equipamento" class="area" rows="8"></textarea>
          <label class="vital-line"><span class="tag">Créditos</span><input v-model.number="f.creditos" class="box" type="number" min="0" /></label>
        </section>
        <section class="panel block"><span class="tag tag-title">História</span><textarea v-model="f.historia" class="area" rows="10"></textarea></section>
      </div>
    </article>
  </div>
</template>

<style scoped>
.saga {
  --paper: #ffffff;
  --panel: #d6d6d6;
  --tag: #707070;
  --ink: #1b1b1b;
  color: var(--ink);
}
.faces { display: flex; gap: 6px; margin-bottom: 14px; }
.faces button { border: 1px solid rgba(0, 0, 0, 0.2); background: rgba(255, 255, 255, 0.4); padding: 7px 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600; color: #333; }
.faces button.on { background: var(--ink); color: #fff; border-color: var(--ink); }

.page {
  background: var(--paper); padding: 26px; display: grid; gap: 16px;
  box-shadow: 0 30px 60px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(0, 0, 0, 0.08);
}
input, output, button, textarea { font: inherit; color: inherit; }
input[type="number"] { -moz-appearance: textfield; appearance: textfield; }
input[type="number"]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
:focus-visible { outline: 2px solid #333; outline-offset: 1px; }

.panel { position: relative; background: var(--panel); border-radius: 16px; padding: 12px 14px; }
.tag {
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--tag); color: #fff; border: 0; border-radius: 999px;
  padding: 4px 12px; font-size: 12.5px; font-weight: 700; white-space: nowrap;
}
button.tag { cursor: pointer; }
button.tag:hover { background: #3d3d3d; }
.tag-title { position: absolute; top: -10px; left: 18px; }

.box {
  width: 100%; min-width: 0; height: 32px; border: 0; border-radius: 8px; background: #fff;
  padding: 0 8px; outline: none; display: grid; place-items: center; font-size: 15px;
}
.box.c { text-align: center; }
.box.strong { font-weight: 700; }
.box.big { height: 42px; font-size: 21px; }
.box.mod { background: #efefef; font-weight: 600; }
.box:focus { box-shadow: 0 0 0 2px #555; }
.fld { display: grid; gap: 2px; }
.fld small, .attrs-head small, .def-head small, .atk-head small { font-size: 10.5px; color: #4a4a4a; text-align: center; }
.caption { text-align: center; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #555; margin-bottom: 6px; }

.head { display: grid; grid-template-columns: 1fr 230px; gap: 16px; align-items: stretch; }
.head-panel { display: grid; gap: 6px; }
.row { display: grid; gap: 8px; }
.r-2 { grid-template-columns: 1.4fr 1fr; }
.r-3 { grid-template-columns: 1fr 1fr 70px; }
.r-5 { grid-template-columns: repeat(5, 1fr); }
.mark { display: grid; justify-items: center; align-content: center; gap: 10px; }
.portrait { color: #555; }
.system-mark { display: grid; justify-items: center; font-family: "Cinzel", Georgia, serif; font-weight: 700; font-size: 26px; line-height: 1; text-transform: uppercase; letter-spacing: 0.04em; }
.system-mark small { font-family: var(--font-ui); font-size: 11px; letter-spacing: 0.3em; margin-top: 4px; }

.grid-top { display: grid; grid-template-columns: 1.1fr 1fr 0.85fr; gap: 16px; align-items: start; }
.attrs { display: grid; gap: 6px; }
.attrs-head, .attr-row { display: grid; grid-template-columns: 1fr 64px 56px; gap: 8px; align-items: center; }
.attr-row .tag { justify-content: flex-start; }

.vitals { display: grid; gap: 10px; }
.vital-hp { display: grid; gap: 6px; }
.hp { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.vital-line { display: grid; grid-template-columns: auto 1fr; gap: 8px; align-items: center; }
.vital-line:has(.tiny) { grid-template-columns: auto 1fr 70px; }
.vital-line.three { grid-template-columns: repeat(3, 1fr); align-items: start; }

.condition { display: grid; gap: 8px; }
.condition ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.condition li button {
  width: 100%; display: grid; grid-template-columns: 62px 1fr; align-items: center; gap: 6px; text-align: left;
  border: 0; border-radius: 8px; background: #fff; padding: 5px 8px; cursor: pointer;
}
.condition li button small { font-size: 10.5px; color: #5c5c5c; line-height: 1.15; }
.step-name { font-weight: 700; }
.condition li button.on { background: #2e2e2e; color: #fff; }
.condition li button.on small { color: #d0d0d0; }
.condition li button.dead.on { background: #8e1c1c; }

.defenses { padding-top: 18px; display: grid; gap: 6px; }
.def-head, .def-row { display: grid; grid-template-columns: 110px 70px 56px repeat(4, 1fr); gap: 8px; align-items: center; }
.eq { font-size: 14px; text-align: center; }

.attacks { padding-top: 18px; display: grid; gap: 6px; }
.atk-head, .atk-row { display: grid; grid-template-columns: 1.6fr 0.7fr 0.8fr 0.7fr 0.8fr 1.4fr 30px; gap: 8px; align-items: center; }
.roll { width: 30px; height: 30px; display: grid; place-items: center; border: 0; border-radius: 8px; background: transparent; color: #555; }
.roll:hover { background: var(--tag); color: #fff; }

.skills { padding-top: 18px; }
.skills-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 20px; }
.skill { display: grid; grid-template-columns: 44px 1fr auto auto 48px; gap: 6px; align-items: center; }
.total { height: 28px; }
.skill-name { border: 0; background: none; text-align: left; font-weight: 600; font-size: 14px; padding: 0; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.skill-name:hover { text-decoration: underline; }
.skill-name sup { font-size: 10px; }
.chk { display: flex; align-items: center; gap: 3px; }
.chk input {
  appearance: none; width: 15px; height: 15px; margin: 0; border-radius: 3px; cursor: pointer;
  background: #fff; border: 1.5px solid #6a6a6a; display: grid; place-items: center;
}
.chk input:checked { background: #2e2e2e; border-color: #2e2e2e; }
.chk input:checked::after { content: ""; width: 4px; height: 8px; border: solid #fff; border-width: 0 2px 2px 0; transform: translateY(-1px) rotate(45deg); }
.chk input:focus-visible { outline: 2px solid #2e2e2e; outline-offset: 2px; }
.chk small { font-size: 10.5px; color: #4a4a4a; }
.outros { height: 28px; }
.note { margin-top: 8px; font-size: 11.5px; color: #4a4a4a; }

.dark { display: grid; grid-template-columns: auto 1fr; gap: 12px; align-items: center; }
.dark-track { display: grid; grid-template-columns: repeat(20, 1fr); gap: 4px; }
.dark-track button {
  height: 30px; border: 0; border-radius: 6px; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer; padding: 0;
}
.dark-track button.limit { box-shadow: inset 0 0 0 2px #6a6a6a; }
.dark-track button.on { background: #1c1c1c; color: #fff; }

.back { gap: 22px; padding-top: 34px; }
.block { padding-top: 20px; display: grid; gap: 10px; }
.area { width: 100%; border: 0; border-radius: 10px; background: #fff; padding: 10px 12px; resize: vertical; outline: none; line-height: 1.5; }
.area:focus { box-shadow: 0 0 0 2px #555; }
.back-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

@container sheet (max-width: 719px) {
  .page { padding: 16px 12px; }
  .head, .grid-top, .back-two, .skills-grid { grid-template-columns: 1fr; }
  .mark { grid-auto-flow: column; justify-content: start; }
  .r-5 { grid-template-columns: repeat(3, 1fr); }
  .defenses, .attacks { overflow-x: auto; }
  .def-head, .def-row { min-width: 560px; }
  .atk-head, .atk-row { min-width: 640px; }
  .dark { grid-template-columns: 1fr; }
  .dark-track { grid-template-columns: repeat(10, 1fr); }
}
</style>
