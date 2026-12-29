// Sessão do usuário: conta real (token JWT) ou visitante local.
import { computed, reactive } from 'vue';
import { auth, getToken, setToken, ApiError } from '@/services/api';
import { load, save, remove } from '@/lib/storage';

const USER_KEY = 'rpgUsuario';
const GUEST_KEY = 'rpgVisitante';

const state = reactive({
  user: load(USER_KEY, null),
  guest: load(GUEST_KEY, false) === true || localStorage.getItem(GUEST_KEY) === 'true',
  checked: false,
});

function setUser(user) {
  state.user = user;
  if (user) save(USER_KEY, user);
  else remove(USER_KEY);
}

export function useSession() {
  return {
    state,
    isAuthenticated: computed(() => !!state.user && (state.guest || !!getToken())),
    isMaster: computed(() => state.user?.role === 'mestre' && !state.guest),
    isGuest: computed(() => state.guest),
    login,
    register,
    enterAsGuest,
    refresh,
    logout,
  };
}

async function login(identificador, senha) {
  const data = await auth.login(identificador, senha);
  setToken(data.token);
  remove(GUEST_KEY);
  state.guest = false;
  setUser(data.usuario);
  state.checked = true;
  return data.usuario;
}

async function register(payload) {
  return auth.cadastro(payload);
}

function enterAsGuest(nome) {
  setToken(null);
  state.guest = true;
  save(GUEST_KEY, true);
  setUser({ nome: nome || 'Aventureiro', role: 'player', visitante: true });
  state.checked = true;
}

/**
 * Confere o token com o backend uma vez por carregamento.
 * Servidor fora do ar: mantém o usuário em cache para a mesa continuar usável.
 */
async function refresh() {
  if (state.checked || state.guest) return state.user;
  state.checked = true;
  if (!getToken()) { setUser(null); return null; }
  try {
    const { usuario } = await auth.me();
    setUser(usuario);
  } catch (err) {
    if (err instanceof ApiError && err.status !== 0) {
      setToken(null);
      setUser(null);
    }
  }
  return state.user;
}

function logout() {
  setToken(null);
  remove(GUEST_KEY);
  state.guest = false;
  state.checked = false;
  setUser(null);
}
