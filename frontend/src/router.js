import { createRouter, createWebHashHistory } from 'vue-router';
import { useSession } from '@/stores/session';
import { getToken, setUnauthorizedHandler } from '@/services/api';
import { disconnect } from '@/services/socket';

// Hash history: funciona em hospedagem estática sem configurar o servidor.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/mesa' },
    { path: '/entrar', name: 'login', component: () => import('@/views/LoginView.vue') },
    {
      path: '/mesa',
      name: 'mesa',
      component: () => import('@/views/TableView.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/mesa' },
  ],
});

// Token recusado pelo backend no meio do uso: encerra a sessão e volta ao login.
setUnauthorizedHandler(() => {
  const session = useSession();
  if (session.isGuest.value) return;
  disconnect();
  session.logout();
  if (router.currentRoute.value.name !== 'login') router.push({ name: 'login', query: { expirou: '1' } });
});

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true;
  const session = useSession();
  const hadToken = !!getToken();
  await session.refresh();
  if (!session.isAuthenticated.value) {
    // Havia token e o backend recusou: avisa que a sessão expirou.
    return hadToken ? { name: 'login', query: { expirou: '1' } } : { name: 'login' };
  }
  return true;
});
