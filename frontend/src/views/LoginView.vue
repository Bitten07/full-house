<script setup>
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Eye, EyeOff, Crown, Swords, ImagePlus } from 'lucide-vue-next';
import { useSession } from '@/stores/session';
import { getToken } from '@/services/api';
import { rollDie } from '@/lib/dice';
import { shrinkImage } from '@/lib/image';
import DieShape from '@/components/ui/DieShape.vue';

const router = useRouter();
const route = useRoute();
const session = useSession();

const tab = ref('login');
const busy = ref(false);
const message = reactive(route.query.expirou
  ? { type: 'error', text: 'Sua sessão expirou. Entre de novo.' }
  : { type: '', text: '' });
const showPassword = ref(false);

const loginForm = reactive({ identificador: '', senha: '' });
const signupForm = reactive({ nome: '', usuario: '', email: '', senha: '', role: 'mestre', avatar: null });
const guestName = ref('');
const guestOpen = ref(false);

const activeSession = computed(() => (session.state.user && (session.state.guest || getToken())) ? session.state.user : null);

// d20 de demonstração na abertura
const demo = reactive({ value: 20, rolling: false, history: [] });
function rollDemo() {
  if (demo.rolling) return;
  demo.rolling = true;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => {
    demo.value = rollDie(20);
    demo.history = [demo.value, ...demo.history].slice(0, 5);
    demo.rolling = false;
  }, reduce ? 0 : 520);
}

function setTab(next) {
  tab.value = next;
  message.text = '';
}

function say(type, text) {
  message.type = type;
  message.text = text;
}

async function submitLogin() {
  if (!loginForm.identificador.trim() || !loginForm.senha) return say('error', 'Preencha usuário e senha.');
  busy.value = true;
  try {
    const user = await session.login(loginForm.identificador.trim(), loginForm.senha);
    say('success', `Bem-vindo de volta, ${user.nome}.`);
    router.push({ name: 'mesa' });
  } catch (err) {
    say('error', err.message);
  } finally {
    busy.value = false;
  }
}

async function submitSignup() {
  const f = signupForm;
  const usuario = f.usuario.trim().replace(/^@/, '').toLowerCase();
  if (!f.nome.trim() || !usuario || !f.email.trim() || !f.senha) return say('error', 'Preencha todos os campos.');
  if (!/^[a-z0-9._-]{3,20}$/.test(usuario)) return say('error', 'O usuário precisa ter de 3 a 20 letras, números, ponto, traço ou underline.');
  if (!/\S+@\S+\.\S+/.test(f.email)) return say('error', 'Esse e-mail não parece válido.');
  if (f.senha.length < 6) return say('error', 'A senha precisa ter pelo menos 6 caracteres.');
  busy.value = true;
  try {
    await session.register({ nome: f.nome.trim(), usuario, email: f.email.trim(), senha: f.senha, role: f.role, avatar: f.avatar });
    loginForm.identificador = usuario;
    loginForm.senha = '';
    tab.value = 'login';
    say('success', 'Conta criada. Agora é só entrar com a sua senha.');
  } catch (err) {
    say('error', err.message);
  } finally {
    busy.value = false;
  }
}

async function pickAvatar(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  e.target.value = '';
  try {
    signupForm.avatar = await shrinkImage(file, 256);
  } catch (err) {
    say('error', err.message);
  }
}

function enterGuest() {
  session.enterAsGuest(guestName.value.trim());
  router.push({ name: 'mesa' });
}

function continueSession() {
  router.push({ name: 'mesa' });
}

function switchAccount() {
  session.logout();
  say('', '');
}
</script>

<template>
  <main class="login">
    <section class="intro" aria-labelledby="brand">
      <p class="wordmark" id="brand">Full House</p>
      <h1 class="headline">Mapa, dados, combate e fichas na mesma mesa.</h1>
      <p class="lede">O mestre prepara a cena, os jogadores entram e todo mundo vê as rolagens na hora.</p>

      <div class="demo">
        <button
          type="button"
          class="demo-die"
          :class="{ rolling: demo.rolling, crit: !demo.rolling && demo.value === 20, fumble: !demo.rolling && demo.value === 1 }"
          :aria-label="`Rolar um d20 de teste. Último resultado: ${demo.value}`"
          @click="rollDemo"
        >
          <DieShape :sides="20" :size="148" :label="demo.rolling ? '' : demo.value" />
        </button>
        <div class="demo-copy" aria-live="polite">
          <p class="demo-title">Role um d20</p>
          <p class="demo-hint">
            <template v-if="demo.history.length">Últimos: {{ demo.history.join(' · ') }}</template>
            <template v-else>Clique no dado. Na mesa, cada rolagem fica registrada para o grupo.</template>
          </p>
        </div>
      </div>
    </section>

    <section class="panel" aria-label="Acesso">
      <div v-if="activeSession" class="resume">
        <p class="resume-label">Sessão aberta neste navegador</p>
        <p class="resume-name">{{ activeSession.nome }}</p>
        <button type="button" class="btn btn-primary btn-block" @click="continueSession">Voltar para a mesa</button>
        <button type="button" class="btn btn-ghost btn-block" @click="switchAccount">Trocar de conta</button>
      </div>

      <template v-else>
        <div class="tabs" role="tablist">
          <button type="button" role="tab" :aria-selected="tab === 'login'" :class="{ on: tab === 'login' }" @click="setTab('login')">Entrar</button>
          <button type="button" role="tab" :aria-selected="tab === 'signup'" :class="{ on: tab === 'signup' }" @click="setTab('signup')">Criar conta</button>
        </div>

        <p v-if="message.text" class="msg" :class="message.type" role="status">{{ message.text }}</p>

        <form v-if="tab === 'login'" class="form" novalidate @submit.prevent="submitLogin">
          <label class="field">
            <span>E-mail ou usuário</span>
            <input v-model="loginForm.identificador" class="input" autocomplete="username" placeholder="voce@email.com" />
          </label>
          <label class="field">
            <span>Senha</span>
            <span class="pw">
              <input v-model="loginForm.senha" class="input" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" />
              <button type="button" class="icon-btn" :aria-label="showPassword ? 'Esconder senha' : 'Mostrar senha'" @click="showPassword = !showPassword">
                <EyeOff v-if="showPassword" :size="18" /><Eye v-else :size="18" />
              </button>
            </span>
          </label>
          <button type="submit" class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Entrando…' : 'Entrar na mesa' }}</button>
        </form>

        <form v-else class="form" novalidate @submit.prevent="submitSignup">
          <div class="avatar-row">
            <label class="avatar-pick" :class="{ has: signupForm.avatar }">
              <img v-if="signupForm.avatar" :src="signupForm.avatar" alt="" />
              <ImagePlus v-else :size="22" />
              <input type="file" accept="image/*" class="sr-only" @change="pickAvatar" />
              <span class="sr-only">Escolher foto de perfil</span>
            </label>
            <p class="avatar-hint">Foto de perfil, opcional.</p>
          </div>
          <div class="two">
            <label class="field"><span>Nome</span><input v-model="signupForm.nome" class="input" maxlength="30" autocomplete="name" /></label>
            <label class="field"><span>Usuário</span><input v-model="signupForm.usuario" class="input" maxlength="21" placeholder="@usuario" autocomplete="username" /></label>
          </div>
          <label class="field"><span>E-mail</span><input v-model="signupForm.email" class="input" type="email" autocomplete="email" /></label>
          <label class="field">
            <span>Senha</span>
            <input v-model="signupForm.senha" class="input" type="password" placeholder="Pelo menos 6 caracteres" autocomplete="new-password" />
          </label>
          <fieldset class="roles">
            <legend class="field-label">Você costuma ser</legend>
            <label class="role" :class="{ on: signupForm.role === 'mestre' }">
              <input v-model="signupForm.role" type="radio" value="mestre" class="sr-only" />
              <Crown :size="20" /><span><strong>Mestre</strong><small>Prepara o mapa e conduz a história</small></span>
            </label>
            <label class="role" :class="{ on: signupForm.role === 'player' }">
              <input v-model="signupForm.role" type="radio" value="player" class="sr-only" />
              <Swords :size="20" /><span><strong>Jogador</strong><small>Cuida da ficha e rola os dados</small></span>
            </label>
          </fieldset>
          <button type="submit" class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'Criando…' : 'Criar conta' }}</button>
        </form>

        <div class="guest">
          <button v-if="!guestOpen" type="button" class="btn btn-ghost btn-block" @click="guestOpen = true">Entrar sem conta, como visitante</button>
          <form v-else class="guest-form" @submit.prevent="enterGuest">
            <label class="field">
              <span>Como quer ser chamado?</span>
              <input v-model="guestName" class="input" placeholder="Aventureiro" maxlength="24" autofocus />
            </label>
            <button type="submit" class="btn">Entrar como visitante</button>
            <p class="guest-note">Visitantes jogam como jogador, e a ficha fica salva só neste navegador.</p>
          </form>
        </div>
      </template>
    </section>
  </main>
</template>

<style scoped>
.login {
  min-height: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(340px, 440px);
  background:
    radial-gradient(120% 80% at 10% 0%, rgba(212, 175, 55, 0.08), transparent 60%),
    var(--ink-0);
}

/* ── Abertura ── */
.intro {
  position: relative;
  display: flex; flex-direction: column; justify-content: center;
  gap: 22px;
  padding: clamp(32px, 7vw, 96px);
}
.wordmark {
  position: absolute; top: clamp(24px, 4vw, 40px); left: clamp(32px, 7vw, 96px);
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 22px;
  color: var(--gold);
}
.headline {
  font-size: clamp(36px, 5.2vw, 68px);
  font-weight: 560;
  line-height: 1.02;
  max-width: 17ch;
  color: #f4ead0;
  text-wrap: balance;
}
.lede { max-width: 42ch; font-size: 18px; color: var(--text-muted); }

.demo { display: flex; align-items: center; gap: 22px; margin-top: 18px; }
.demo-die {
  border: 0; background: none; padding: 0;
  color: var(--gold);
  border-radius: 24px;
  transition: transform 0.2s var(--ease), color 0.2s;
}
.demo-die:hover { transform: rotate(-6deg) scale(1.03); }
.demo-die.rolling { animation: tumble 0.52s var(--ease); }
.demo-die.crit { color: #ffe27a; }
.demo-die.fumble { color: var(--red-soft); }
.demo-die :deep(text) { font-family: var(--font-display); font-size: 11px; }
.demo-title { font-weight: 600; color: var(--gold-soft); font-size: 17px; }
.demo-hint { color: var(--text-muted); max-width: 30ch; }

@keyframes tumble {
  0% { transform: rotate(0) scale(1); }
  40% { transform: rotate(200deg) scale(0.86); }
  100% { transform: rotate(360deg) scale(1); }
}

/* ── Painel de acesso ── */
.panel {
  align-self: stretch;
  display: flex; flex-direction: column; justify-content: center; gap: 18px;
  padding: clamp(28px, 4vw, 48px);
  background: var(--ink-1);
  border-left: 1px solid var(--line);
}

.tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--line); }
.tabs button {
  border: 0; background: none;
  padding: 10px 4px; margin-right: 18px;
  color: var(--text-muted); font-weight: 600; font-size: 16px;
  border-bottom: 2px solid transparent; margin-bottom: -1px;
}
.tabs button.on { color: var(--gold-soft); border-bottom-color: var(--gold); }

.form { display: grid; gap: 14px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.pw { position: relative; display: block; }
.pw .input { padding-right: 44px; }
.pw .icon-btn { position: absolute; right: 3px; top: 3px; }

.msg { padding: 10px 12px; border-radius: var(--radius-sm); font-size: 14px; }
.msg.error { background: rgba(192, 57, 43, 0.14); color: #f2a79d; }
.msg.success { background: rgba(63, 166, 106, 0.14); color: #93d8ae; }

.avatar-row { display: flex; align-items: center; gap: 14px; }
.avatar-pick {
  width: 56px; height: 56px; border-radius: 50%;
  display: grid; place-items: center; overflow: hidden;
  border: 1px dashed var(--line-strong); color: var(--text-muted);
  cursor: pointer; transition: border-color 0.15s, color 0.15s;
}
.avatar-pick:hover, .avatar-pick:focus-within { border-color: var(--gold); color: var(--gold); }
.avatar-pick.has { border-style: solid; }
.avatar-pick img { width: 100%; height: 100%; object-fit: cover; }
.avatar-hint { color: var(--text-muted); font-size: 14px; }

.roles { border: 0; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.roles legend { margin-bottom: 6px; }
.role {
  display: flex; gap: 10px; align-items: flex-start;
  padding: 12px; border-radius: var(--radius-sm);
  border: 1px solid var(--line); cursor: pointer;
  color: var(--text-muted);
  transition: border-color 0.15s, background 0.15s;
}
.role span { display: grid; gap: 2px; }
.role strong { color: var(--text); font-weight: 600; }
.role small { font-size: 12.5px; line-height: 1.3; }
.role.on { border-color: var(--gold); background: var(--gold-wash); color: var(--gold); }
.role:focus-within { outline: 2px solid var(--gold); outline-offset: 2px; }

.guest { border-top: 1px solid var(--line); padding-top: 14px; }
.guest-form { display: grid; gap: 10px; }
.guest-note { font-size: 13px; color: var(--text-muted); }

.resume { display: grid; gap: 12px; }
.resume-label { color: var(--text-muted); }
.resume-name { font-size: 28px; font-weight: 600; color: var(--gold-soft); margin-bottom: 8px; }

@media (max-width: 860px) {
  .login { grid-template-columns: 1fr; }
  .intro { padding: 76px 22px 8px; gap: 14px; }
  .wordmark { left: 22px; top: 26px; }
  .headline { font-size: 36px; }
  .lede { font-size: 16px; }
  .demo { margin-top: 4px; }
  .demo-die :deep(svg) { width: 92px; height: 92px; }
  .panel { border-left: 0; border-top: 1px solid var(--line); padding: 24px 22px 40px; }
}
@media (max-width: 420px) {
  .two, .roles { grid-template-columns: 1fr; }
}
</style>
