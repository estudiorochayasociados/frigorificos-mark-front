<template>
  <section class="monitoring-filters data-card" aria-label="Filtros de monitoreo">
    <div class="monitoring-filters__main">
      <q-input
        v-model="search"
        class="monitoring-filters__search"
        outlined
        dense
        clearable
        label="Buscar por ruta, mensaje, persona o ID"
        maxlength="80"
        @update:model-value="queueSearch"
        @clear="applySearch('')"
        @keyup.enter="applySearch(search)"
      >
        <template #prepend><Search :size="18" /></template>
      </q-input>
      <q-select
        :model-value="period"
        :options="PERIODS"
        option-value="value"
        option-label="label"
        emit-value
        map-options
        outlined
        dense
        label="Período"
        class="monitoring-filters__period"
        @update:model-value="emit('period', $event)"
      />
      <div
        v-if="view === 'registros'"
        class="monitoring-kind"
        role="group"
        aria-label="Tipo de registro"
      >
        <button
          v-for="item in kinds"
          :key="item.value"
          type="button"
          :class="{ active: kind === item.value }"
          :aria-pressed="kind === item.value"
          @click="emit('kind', item.value)"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <div v-if="view === 'registros'" class="monitoring-quick">
      <button
        v-for="item in quickFilters"
        :key="item.label"
        type="button"
        :class="['monitoring-chip', { active: item.active }]"
        :aria-pressed="item.active"
        @click="emit('update', item.active ? item.clear : item.patch)"
      >
        {{ item.label }}
      </button>
      <button type="button" class="monitoring-chip monitoring-chip--ghost" @click="open = !open">
        <SlidersHorizontal :size="15" /> Filtros avanzados
        <ChevronDown :size="15" :class="{ flipped: open }" />
      </button>
    </div>

    <div v-if="open && view === 'registros'" class="monitoring-advanced">
      <fieldset>
        <legend>Solicitud</legend>
        <q-select
          :model-value="filters.metodo || null"
          :options="methods"
          clearable
          outlined
          dense
          label="Método"
          @update:model-value="emit('update', { metodo: $event || undefined })"
        />
        <q-input
          :model-value="filters.ruta || ''"
          outlined
          dense
          clearable
          label="Ruta contiene"
          maxlength="80"
          @change="emit('update', { ruta: $event || undefined })"
        />
        <q-select
          :model-value="filters.estado || null"
          :options="statuses"
          clearable
          outlined
          dense
          label="Estado HTTP"
          @update:model-value="emit('update', { estado: $event || undefined })"
        />
      </fieldset>
      <fieldset>
        <legend>Seguimiento</legend>
        <q-select
          :model-value="filters.nivel || null"
          :options="LEVELS"
          option-value="value"
          option-label="label"
          emit-value
          map-options
          clearable
          outlined
          dense
          label="Nivel"
          @update:model-value="emit('update', { nivel: $event || undefined })"
        />
        <q-input
          :model-value="filters.modulo || ''"
          outlined
          dense
          clearable
          label="Módulo"
          maxlength="40"
          @change="emit('update', { modulo: $event || undefined })"
        />
        <q-input
          :model-value="filters.requestId || ''"
          outlined
          dense
          clearable
          label="ID de solicitud"
          maxlength="64"
          @change="emit('update', { requestId: $event || undefined })"
        />
        <q-input
          :model-value="filters.executionId || ''"
          outlined
          dense
          clearable
          label="ID de ejecución"
          maxlength="64"
          @change="emit('update', { executionId: $event || undefined })"
        />
      </fieldset>
      <q-toggle
        :model-value="filters.incluirMonitoreo === 'true'"
        label="Incluir health checks y consultas al monitoreo"
        @update:model-value="emit('update', { incluirMonitoreo: $event ? 'true' : undefined })"
      />
    </div>

    <ul v-if="applied.length" class="monitoring-applied" aria-label="Filtros aplicados">
      <li v-for="item in applied" :key="item.key">
        <span
          >{{ item.label }}: <strong>{{ item.value }}</strong></span
        >
        <button
          type="button"
          :aria-label="`Quitar filtro ${item.label}`"
          @click="emit('remove', item.key)"
        >
          <X :size="14" />
        </button>
      </li>
      <li>
        <button type="button" class="monitoring-applied__clear" @click="emit('clear')">
          Quitar todos
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { ChevronDown, Search, SlidersHorizontal, X } from '@lucide/vue'
import { FILTER_KEYS, FILTER_LABELS, LEVELS, PERIODS, levelLabel } from '@/utils/monitoreo'

const props = defineProps({
  filters: { type: Object, required: true },
  period: { type: String, required: true },
  kind: { type: String, required: true },
  view: { type: String, required: true },
})
const emit = defineEmits(['update', 'remove', 'clear', 'period', 'kind'])

const kinds = [
  { value: 'solicitudes', label: 'Solicitudes' },
  { value: 'eventos', label: 'Eventos' },
]
const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const statuses = ['2xx', '4xx', '5xx', '200', '400', '401', '403', '404', '409', '500']
const open = ref(false)
const search = ref(props.filters.q || '')
let searchTimer

watch(
  () => props.filters.q,
  (value) => {
    if ((value || '') !== (search.value || '')) search.value = value || ''
  },
)

function applySearch(value) {
  clearTimeout(searchTimer)
  const text = (value || '').trim()
  if (text !== (props.filters.q || '')) emit('update', { q: text || undefined })
}

function queueSearch(value) {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => applySearch(value), 450)
}
onBeforeUnmount(() => clearTimeout(searchTimer))

const quickFilters = computed(() => {
  const f = props.filters
  if (props.kind === 'eventos') {
    return [
      {
        label: 'Errores',
        active: f.nivel === 'error',
        patch: { nivel: 'error' },
        clear: { nivel: undefined },
      },
      {
        label: 'Advertencias',
        active: f.nivel === 'warn',
        patch: { nivel: 'warn' },
        clear: { nivel: undefined },
      },
    ]
  }
  return [
    {
      label: 'Errores 5xx',
      active: f.estado === '5xx',
      patch: { estado: '5xx' },
      clear: { estado: undefined },
    },
    {
      label: 'Rechazos 4xx',
      active: f.estado === '4xx',
      patch: { estado: '4xx' },
      clear: { estado: undefined },
    },
    {
      label: 'Interrumpidas',
      active: f.resultado === 'interrumpida',
      patch: { resultado: 'interrumpida' },
      clear: { resultado: undefined },
    },
  ]
})

const applied = computed(() =>
  FILTER_KEYS.filter((key) => props.filters[key]).map((key) => {
    const raw = props.filters[key]
    let value = raw
    if (key === 'nivel') value = levelLabel(raw)
    if (key === 'incluirMonitoreo') value = 'Sí'
    if (key === 'usuarioId') value = raw.slice(-6)
    if (key === 'requestId' || key === 'executionId') value = `${raw.slice(0, 8)}…`
    return { key, label: FILTER_LABELS[key], value }
  }),
)
</script>
