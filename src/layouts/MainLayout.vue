<template>
  <q-layout view="lHh Lpr lFf" class="app-layout">
    <q-header class="app-header lt-md">
      <q-toolbar>
        <router-link class="top-brand" :to="currentRoleData.to">
          <img class="top-brand-logo" src="/images/logo.png" alt="Mark" />
        </router-link>
        <button
          class="header-menu-button"
          type="button"
          aria-label="Abrir menú principal"
          @click="drawerOpen = true"
        >
          <Menu :size="22" aria-hidden="true" /> Menú
        </button>
      </q-toolbar>
    </q-header>

    <aside class="app-sidebar gt-sm">
      <router-link class="sidebar-brand" :to="currentRoleData.to">
        <img class="sidebar-brand-logo" src="/images/logo.png" alt="Mark" />
        <span>Sistema de proceso</span>
      </router-link>

      <nav class="sidebar-nav" aria-label="Navegación principal">
        <p class="sidebar-label">Zonas</p>
        <router-link
          v-for="role in visibleRoles"
          :key="role.value"
          :to="role.to"
          custom
          #default="{ href, navigate }"
        >
          <a
            :href="href"
            :aria-current="currentRole === role.value ? 'true' : undefined"
            @click="navigate"
          >
            <span class="sidebar-icon"><component :is="role.icon" :size="18" /></span>
            <span class="sidebar-text">
              <strong>{{ role.label }}</strong>
              <small>{{ role.caption }}</small>
            </span>
          </a>
        </router-link>

        <template v-if="currentNavigation.length > 1">
          <p class="sidebar-label">{{ currentRoleLabel }}</p>
          <router-link
            v-for="item in currentNavigation"
            :key="item.to"
            :to="item.to"
            custom
            #default="{ href, navigate }"
          >
            <a :href="href" :aria-current="item.active() ? 'true' : undefined" @click="navigate">
              <span class="sidebar-icon"><component :is="item.icon" :size="18" /></span>
              <span class="sidebar-text">
                <strong>{{ item.label }}</strong>
              </span>
            </a>
          </router-link>
        </template>

        <template v-if="adminNavigation.length">
          <p class="sidebar-label">Administración</p>
          <router-link
            v-for="item in adminNavigation"
            :key="item.to"
            :to="item.to"
            custom
            #default="{ href, navigate }"
          >
            <a
              :href="href"
              :aria-current="route.path.startsWith(item.to) ? 'true' : undefined"
              @click="navigate"
            >
              <span class="sidebar-icon"><component :is="item.icon" :size="18" /></span>
              <span class="sidebar-text">
                <strong>{{ item.label }}</strong>
                <small>{{ item.caption }}</small>
              </span>
            </a>
          </router-link>
        </template>
      </nav>

      <footer class="sidebar-profile">
        <div class="sidebar-profile-card">
          <span class="sidebar-avatar" aria-hidden="true">{{ accountInitials }}</span>
          <div class="sidebar-profile-copy">
            <strong>{{ accountName }}</strong>
            <small>{{ accountRoleLabel }}</small>
          </div>
          <button type="button" class="sidebar-logout" aria-label="Cerrar sesión" @click="logout">
            <LogOut :size="18" aria-hidden="true" />
            <q-tooltip anchor="top middle" self="bottom middle">Cerrar sesión</q-tooltip>
          </button>
        </div>
      </footer>
    </aside>

    <q-drawer v-model="drawerOpen" overlay :breakpoint="1024" class="mobile-drawer">
      <div class="mobile-drawer-content">
        <header class="mobile-drawer-header">
          <img src="/images/logo.png" alt="Mark" />
          <button type="button" aria-label="Cerrar menú" @click="drawerOpen = false">
            <X :size="22" />
          </button>
        </header>
        <div class="mobile-drawer-zone">
          <span class="sidebar-avatar" aria-hidden="true">{{ accountInitials }}</span>
          <div>
            <strong>{{ accountName }}</strong
            ><small>{{ accountRoleLabel }} · {{ currentRoleLabel }}</small>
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
            <component :is="item.icon" :size="22" /><span>{{ item.label }}</span>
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
            <component :is="role.icon" :size="20" />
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
            :class="{ active: route.path.startsWith(item.to) }"
            @click="goToAdministration(item.to)"
          >
            <component :is="item.icon" :size="20" />
            <span
              ><strong>{{ item.label }}</strong
              ><small>{{ item.caption }}</small></span
            >
          </button>
        </div>
        <button class="mobile-drawer-logout" type="button" @click="logout">
          <LogOut :size="20" /> Cerrar sesión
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
  Activity,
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
import { areaHome, clearSession, currentAccount, roleLabel } from '@/utils/session'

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
const accountName = account?.nombre || account?.correo || 'Usuario'
const accountInitials =
  accountName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || 'U'
const accountRoleLabel = roleLabel(account?.rol)
const restrictedArea = ['balanza', 'empaque'].includes(account?.rol)
const visibleRoles = roles.filter((role) =>
  restrictedArea ? role.to === areaHome(account) : role.value !== 'expedicion',
)

const currentRole = computed(() => {
  if (route.path.startsWith('/produccion')) return 'produccion'
  if (route.path.startsWith('/expedicion')) return 'expedicion'
  return 'balanza'
})
const currentRoleData = computed(() => roles.find((role) => role.value === currentRole.value))
const currentRoleLabel = computed(() => currentRoleData.value?.label)
const adminNavigation = computed(() => restrictedArea ? [] : [
  {
    label: 'Marcas comerciales',
    caption: 'Clientes y códigos',
    icon: Tag,
    to: '/marcas-comerciales',
  },
  ...(account?.rol === 'admin'
    ? [
        { label: 'Usuarios', caption: 'Accesos y permisos', icon: UserRound, to: '/usuarios' },
        { label: 'Monitoreo', caption: 'Solicitudes y eventos', icon: Activity, to: '/monitoreo' },
      ]
    : []),
])
const navigation = {
  balanza: [{ label: 'Balanza', to: '/balanza', icon: Scale, section: 'balanza' }],
  produccion: [
    { label: 'Producciones', to: '/produccion', icon: Factory, section: 'producciones' },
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
