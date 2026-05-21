import { createRouter, createWebHistory } from "vue-router";
import BibliotecaMensagemNovo from "../components/pages/BibliotecaMensagemNovo.vue";
import CronogramaGrupos from "../components/pages/CronogramaGrupos.vue";
import Grupos from "../components/pages/Grupos.vue";
import Dashboard from "../components/all/Dashboard.vue";
import ParticipantesDashboard from "../components/all/ParticipantesDashboard.vue";
import Login from "../components/Login.vue";
import Configuracoes from "../components/all/Configuracoes.vue";
import CriarGrupo from "../components/pages/CriarGrupo.vue";
import Usuarios from "../components/all/Usuarios.vue";
import Numeros from "../components/all/Numeros.vue";
import AdminsPadrao from "../components/all/AdminsPadrao.vue";
import ComoUsar from "../components/pages/ComoUsar.vue";
import { useAuth } from "../composables/useAuth";

const routes = [
  {
    path: '/',
    name: 'Login',
    component: Login,
    meta: { guestOnly: true },
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard,
    meta: { requiresAuth: true },
  },
  {
    path: '/participantes',
    name: 'ParticipantesDashboard',
    component: ParticipantesDashboard,
    meta: { requiresAuth: true },
  },
  {
    path: '/grupos',
    name: 'Grupos',
    component: Grupos,
    meta: { requiresAuth: true },
  },
  {
    path: '/grupos/novo',
    name: 'CriarGrupo',
    component: CriarGrupo,
    meta: { requiresAuth: true },
  },
  {
    path: '/mensagens',
    name: 'BibliotecaMensagem',
    component: BibliotecaMensagemNovo,
    meta: { requiresAuth: true },
  },
  {
    path: '/cronograma',
    name: 'CronogramaGrupos',
    component: CronogramaGrupos,
    meta: { requiresAuth: true },
  },
  {
    path: '/configuracoes',
    name: 'Configuracoes',
    component: Configuracoes,
    meta: { requiresAuth: true },
  },
  {
    path: '/usuarios',
    name: 'Usuarios',
    component: Usuarios,
    meta: { requiresAuth: true, requiresSuperAdmin: true },
  },
  {
    path: '/numeros',
    name: 'Numeros',
    component: Numeros,
    meta: { requiresAuth: true },
  },
  {
    path: '/admins-padrao',
    name: 'AdminsPadrao',
    component: AdminsPadrao,
    meta: { requiresAuth: true },
  },
  {
    path: '/como-usar',
    name: 'ComoUsar',
    component: ComoUsar,
    meta: { requiresAuth: true },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach((to, from, next) => {
  const auth = useAuth();

  if (to.meta?.requiresAuth && !auth.isAutenticado.value) {
    next({ name: 'Login', query: { redirect: to.fullPath } });
    return;
  }

  if (to.meta?.requiresSuperAdmin && !auth.isSuperAdmin.value) {
    next({ name: 'Dashboard' });
    return;
  }

  if (to.meta?.guestOnly && auth.isAutenticado.value) {
    const redirectTarget = typeof to.query.redirect === 'string' ? to.query.redirect : '/dashboard';
    next(redirectTarget);
    return;
  }

  next();
});

export default router;