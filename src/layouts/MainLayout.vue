<template>
  <q-layout view="lHh Lpr lFf" class="app-layout">
    <q-header class="app-header">
      <q-toolbar>
        <button
          class="header-menu-button lt-md"
          type="button"
          aria-label="Abrir menú principal"
          @click="drawerOpen = true"
        >
          <Menu :size="23" />
        </button>
        <router-link class="top-brand" :to="currentRoleData.to">
          <img class="top-brand-logo" src="/images/logo.png" alt="Mark" />
        </router-link>

        <nav class="top-nav gt-sm" aria-label="Navegación principal">
          <router-link
            v-for="item in currentNavigation"
            :key="item.to"
            :to="item.to"
            :class="['top-nav-item', { 'router-link-exact-active': item.active() }]"
          >
            <component :is="item.icon" :size="18" />
            <span>{{ item.label }}</span>
          </router-link>
        </nav>
        <span class="mobile-header-title lt-md">{{ currentRoleLabel }}</span>
        <div class="zone-switcher-float gt-sm">
          <button class="zone-fab" type="button">
            <span class="zone-fab-avatar"><component :is="currentRoleIcon" :size="19" /></span>
            <span class="zone-fab-copy">
              <strong>{{ currentRoleLabel }}</strong>
              <small>{{ currentRoleCaption }}</small>
            </span>
            <ChevronsUpDown :size="16" />
            <q-menu auto-close class="role-menu">
              <q-list padding class="workspace-menu-list">
                <q-item
                  v-for="role in visibleRoles"
                  :key="role.value"
                  clickable
                  :active="currentRole === role.value"
                  active-class="role-menu-active"
                  @click="setRole(role.value)"
                >
                  <q-item-section avatar><component :is="role.icon" :size="20" /></q-item-section>
                  <q-item-section>
                    <q-item-label>{{ role.label }}</q-item-label>
                    <q-item-label caption>{{ role.caption }}</q-item-label>
                  </q-item-section>
                </q-item>
                <q-separator v-if="adminNavigation.length" spaced />
                <q-item
                  v-for="item in adminNavigation"
                  :key="item.to"
                  clickable
                  :active="route.path.startsWith(item.to)"
                  active-class="role-menu-active"
                  @click="goToAdministration(item.to)"
                >
                  <q-item-section avatar><component :is="item.icon" :size="20" /></q-item-section>
                  <q-item-section>
                    <q-item-label>{{ item.label }}</q-item-label>
                    <q-item-label caption>{{ item.caption }}</q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </button>
          <button
            class="zone-fab zone-fab--icon"
            type="button"
            title="Cerrar sesión"
            @click="logout"
          >
            <LogOut :size="18" />
          </button>
        </div>
      </q-toolbar>
    </q-header>

    <q-drawer v-model="drawerOpen" overlay bordered :breakpoint="1024" class="mobile-drawer">
      <div class="mobile-drawer-content">
        <header class="mobile-drawer-header">
          <img src="/images/logo.png" alt="Mark" />
          <button type="button" aria-label="Cerrar menú" @click="drawerOpen = false">
            <X :size="22" />
          </button>
        </header>
        <div class="mobile-drawer-zone">
          <component :is="currentRoleIcon" :size="20" />
          <div>
            <strong>{{ currentRoleLabel }}</strong
            ><small>{{ currentRoleCaption }}</small>
          </div>
        </div>
        <nav class="mobile-drawer-nav" aria-label="Navegación principal">
          <router-link
            v-for="item in currentNavigation"
            :key="item.to"
            :to="item.to"
            :class="{ active: item.active() }"
            @click="drawerOpen = false"
          >
            <component :is="item.icon" :size="20" /><span>{{ item.label }}</span>
          </router-link>
        </nav>
        <div class="mobile-drawer-spacer"></div>
        <div class="mobile-drawer-roles">
          <span>Cambiar zona</span>
          <button
            v-for="role in visibleRoles"
            :key="role.value"
            type="button"
            :class="{ active: currentRole === role.value }"
            @click="setRole(role.value)"
          >
            <component :is="role.icon" :size="19" />
            <span
              ><strong>{{ role.label }}</strong
              ><small>{{ role.caption }}</small></span
            >
          </button>
        </div>
        <div v-if="adminNavigation.length" class="mobile-drawer-roles">
          <span>Administración</span>
          <button
            v-for="item in adminNavigation"
            :key="item.to"
            type="button"
            @click="goToAdministration(item.to)"
          >
            <component :is="item.icon" :size="19" />
            <span
              ><strong>{{ item.label }}</strong
              ><small>{{ item.caption }}</small></span
            >
          </button>
        </div>
        <button class="mobile-drawer-logout" type="button" @click="logout">
          <LogOut :size="19" /> Cerrar sesión
        </button>
      </div>
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Calculator,
  ChevronsUpDown,
  ClipboardList,
  Factory,
  LogOut,
  Menu,
  Scale,
  Tag,
  Truck,
  UserRound,
  Warehouse,
  X,
} from '@lucide/vue'
import { canAccessExpedition, clearSession, currentAccount } from '@/utils/session'

const route = useRoute()
const router = useRouter()
const drawerOpen = ref(false)

const roles = [
  {
    value: 'balanza',
    label: 'Zona 1',
    caption: 'Camiones y pesos',
    icon: Scale,
    to: '/balanza',
  },
  {
    value: 'produccion',
    label: 'Zona 2',
    caption: 'Producto terminado',
    icon: Factory,
    to: '/produccion',
  },
  {
    value: 'expedicion',
    label: 'Zona 3',
    caption: 'Cargas y despachos',
    icon: Warehouse,
    to: '/expedicion/stock',
  },
]
const account = currentAccount()
const visibleRoles = computed(() =>
  canAccessExpedition(account) ? roles : roles.filter((role) => role.value !== 'expedicion'),
)

const currentRole = computed(() => {
  if (route.path.startsWith('/produccion')) return 'produccion'
  if (route.path.startsWith('/expedicion')) return 'expedicion'
  return 'balanza'
})
const currentRoleData = computed(() => roles.find((role) => role.value === currentRole.value))
const currentRoleLabel = computed(() => currentRoleData.value?.label)
const currentRoleCaption = computed(() => currentRoleData.value?.caption)
const currentRoleIcon = computed(() => currentRoleData.value?.icon)
const adminNavigation = computed(() => [
  {
    label: 'Marcas comerciales',
    caption: 'Clientes y códigos',
    icon: Tag,
    to: '/marcas-comerciales',
  },
  ...(account?.rol === 'admin'
    ? [{ label: 'Usuarios', caption: 'Accesos y permisos', icon: UserRound, to: '/usuarios' }]
    : []),
])
const navigation = {
  balanza: [{ label: 'Balanza', to: '/balanza', icon: Scale, section: 'balanza' }],
  produccion: [
    { label: 'Producciones', to: '/produccion', icon: Factory, section: 'producciones' },
    { label: 'Balance de masa', to: '/produccion/balance', icon: Calculator, section: 'balance' },
  ],
  expedicion: [
    { label: 'Stock', to: '/expedicion/stock', icon: Warehouse, section: 'stock' },
    { label: 'Pedidos', to: '/expedicion/pedidos', icon: ClipboardList, section: 'pedidos' },
    { label: 'Repartos', to: '/expedicion/repartos', icon: Truck, section: 'repartos' },
    {
      label: 'Movimientos',
      to: '/expedicion/movimientos',
      icon: Warehouse,
      section: 'movimientos',
    },
  ],
}
const currentNavigation = computed(() =>
  navigation[currentRole.value].map((item) => ({
    ...item,
    active: () => sectionIsActive(currentRole.value, item.section),
  })),
)

watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
  },
)

function setRole(roleValue) {
  const role = roles.find((item) => item.value === roleValue)
  if (role) {
    drawerOpen.value = false
    router.push(role.to)
  }
}

function goToAdministration(path) {
  drawerOpen.value = false
  router.push(path)
}

function logout() {
  clearSession()
  router.replace('/')
}

function expeditionSectionClass(section) {
  const active =
    section === 'stock'
      ? (route.path === '/expedicion' || route.path === '/expedicion/stock') && !route.query.view
      : section === 'movimientos'
        ? route.path === '/expedicion/movimientos' || route.query.view === 'movimientos'
        : route.path.startsWith(`/expedicion/${section}`) || route.query.view === section
  return active ? 'router-link-exact-active' : ''
}

function productionSectionClass(section) {
  const active =
    section === 'producciones'
      ? route.path === '/produccion' || route.path === '/produccion/proceso'
      : route.path === `/produccion/${section}`
  return active ? 'router-link-exact-active' : ''
}

function sectionIsActive(role, section) {
  if (role === 'balanza') return route.path.startsWith('/balanza')
  if (role === 'produccion') return Boolean(productionSectionClass(section))
  return Boolean(expeditionSectionClass(section))
}
</script>

<style scoped lang="scss" src="./MainLayout.scss"></style>
