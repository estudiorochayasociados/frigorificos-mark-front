<template>
  <section class="monitoring-records" aria-live="polite">
    <div v-if="error" class="monitoring-state" role="alert">
      <AlertCircle :size="28" />
      <strong>No se pudo cargar el monitoreo</strong>
      <span>{{ error }}</span>
      <button class="secondary-action" type="button" @click="emit('retry')">Reintentar</button>
    </div>

    <div
      v-else-if="loading"
      class="monitoring-skeleton"
      role="status"
      aria-label="Cargando registros"
    >
      <q-skeleton v-for="n in 8" :key="n" type="rect" class="monitoring-skeleton-row" />
    </div>

    <div v-else-if="!records.length" class="monitoring-state">
      <SearchX :size="28" />
      <strong>No hay registros para estos filtros</strong>
      <span
        >Probá con otro período o quitá algún filtro. Las solicitudes y eventos se conservan 14
        días.</span
      >
    </div>

    <ResponsiveDataTable
      v-else
      :rows="records"
      :columns="columns"
      row-key="_id"
      clickable
      :mobile-fields="mobileFields"
      @select="emit('select', $event)"
    >
      <template #desktop-body="props">
        <q-tr
          :props="props"
          class="monitoring-row"
          tabindex="0"
          @click="emit('select', props.row)"
          @keydown.enter.prevent="emit('select', props.row)"
        >
          <q-td key="fecha" :props="props" class="monitoring-nowrap">{{
            formatDateTime(props.row.fecha)
          }}</q-td>
          <template v-if="kind === 'solicitudes'">
            <q-td key="ruta" :props="props">
              <span class="monitoring-method">{{ props.row.metodo }}</span>
              <code>{{ props.row.ruta }}</code>
            </q-td>
            <q-td key="estado" :props="props">
              <span
                :class="[
                  'status-pill',
                  'monitoring-pill',
                  `monitoring-pill--${recordTone(props.row)}`,
                ]"
                >{{ statusLabel(props.row) }}</span
              >
            </q-td>
            <q-td key="duracion" :props="props" class="monitoring-nowrap">{{
              formatDuration(props.row.duracionMs)
            }}</q-td>
          </template>
          <template v-else>
            <q-td key="nivel" :props="props">
              <span
                :class="[
                  'status-pill',
                  'monitoring-pill',
                  `monitoring-pill--${recordTone(props.row)}`,
                ]"
                >{{ levelLabel(props.row.nivel) }}</span
              >
            </q-td>
            <q-td key="evento" :props="props">
              <strong>{{ props.row.evento }}</strong>
              <small class="monitoring-sub">{{ props.row.mensaje }}</small>
            </q-td>
          </template>
          <q-td key="usuario" :props="props">{{ userLabel(props.row) }}</q-td>
        </q-tr>
      </template>
      <template #mobile-title="{ row }">
        <template v-if="kind === 'solicitudes'">{{ row.metodo }} {{ row.ruta }}</template>
        <template v-else>{{ row.evento }}</template>
      </template>
      <template #mobile-subtitle="{ row }">{{ formatDateTime(row.fecha) }}</template>
      <template #mobile-status="{ row }">
        <span :class="['status-pill', 'monitoring-pill', `monitoring-pill--${recordTone(row)}`]">
          {{ kind === 'solicitudes' ? statusLabel(row) : levelLabel(row.nivel) }}
        </span>
      </template>
    </ResponsiveDataTable>

    <div v-if="!loading && !error && records.length" class="monitoring-more">
      <span>{{ records.length }} registros cargados</span>
      <button
        v-if="hasMore"
        class="secondary-action"
        type="button"
        :disabled="loadingMore"
        @click="emit('more')"
      >
        {{ loadingMore ? 'Cargando…' : 'Cargar más' }}
      </button>
      <span v-else>No hay más registros en este período.</span>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { AlertCircle, SearchX } from '@lucide/vue'
import ResponsiveDataTable from '@/components/ResponsiveDataTable.vue'
import {
  formatDateTime,
  formatDuration,
  levelLabel,
  recordTone,
  statusLabel,
  userLabel,
} from '@/utils/monitoreo'

const props = defineProps({
  records: { type: Array, required: true },
  kind: { type: String, required: true },
  loading: { type: Boolean, default: false },
  loadingMore: { type: Boolean, default: false },
  hasMore: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
const emit = defineEmits(['select', 'more', 'retry'])

const column = (name, label, align = 'left') => ({ name, label, align, field: name })
const columns = computed(() =>
  props.kind === 'solicitudes'
    ? [
        column('fecha', 'Fecha'),
        column('ruta', 'Solicitud'),
        column('estado', 'Estado'),
        column('duracion', 'Duración'),
        column('usuario', 'Usuario'),
      ]
    : [
        column('fecha', 'Fecha'),
        column('nivel', 'Nivel'),
        column('evento', 'Evento'),
        column('usuario', 'Usuario'),
      ],
)
const mobileFields = computed(() => [
  { label: 'Usuario', value: (row) => userLabel(row) },
  props.kind === 'solicitudes'
    ? { label: 'Duración', value: (row) => formatDuration(row.duracionMs) }
    : { label: 'Mensaje', value: (row) => row.mensaje || '-' },
])
</script>
