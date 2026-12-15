<template>
  <q-page class="page-shell">
    <div class="page-content monitoring-page">
      <PageHeader
        title="Monitoreo"
        description="Solicitudes y eventos del sistema de los últimos 14 días. Solo administradores."
      >
        <template #actions>
          <q-toggle v-model="autoRefresh" label="Actualizar cada 30 s" dense />
          <button class="secondary-action" type="button" :disabled="loading" @click="load()">
            <RefreshCw :size="17" /> Actualizar
          </button>
        </template>
      </PageHeader>

      <nav class="monitoring-tabs" aria-label="Vistas del monitoreo">
        <button
          v-for="item in views"
          :key="item.value"
          type="button"
          :class="{ active: view === item.value }"
          :aria-current="view === item.value ? 'page' : undefined"
          @click="setQuery({ vista: item.value === 'registros' ? undefined : item.value })"
        >
          <component :is="item.icon" :size="17" /> {{ item.label }}
        </button>
      </nav>

      <MonitoreoFilters
        :filters="filters"
        :period="period"
        :kind="kind"
        :view="view"
        @update="setFilters"
        @remove="removeFilter"
        @clear="clearFilters"
        @period="setQuery({ p: $event === '24h' ? undefined : $event })"
        @kind="setQuery({ tipo: $event === 'solicitudes' ? undefined : $event })"
      />

      <p v-if="updatedAt && !error" class="monitoring-meta" role="status">
        Horario de Buenos Aires · actualizado {{ formatFullDateTime(updatedAt) }}
        <template v-if="view === 'registros'"> · {{ records.length }} registros cargados</template>
      </p>

      <MonitoreoRecords
        v-if="view === 'registros'"
        :records="records"
        :kind="kind"
        :loading="loading"
        :loading-more="loadingMore"
        :has-more="Boolean(nextCursor)"
        :error="error"
        @select="selected = $event"
        @more="loadMore"
        @retry="load()"
      />
      <MonitoreoOverview
        v-else
        :summary="summary"
        :loading="loading"
        :error="error"
        @drill="drill"
        @retry="load()"
      />
    </div>

    <MonitoreoLogDetail
      :record="selected"
      @close="selected = null"
      @open="selected = $event"
      @filter="filterFromDetail"
    />
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { BarChart3, ListFilter, RefreshCw } from '@lucide/vue'
import PageHeader from '@/components/PageHeader.vue'
import MonitoreoFilters from '@/components/monitoreo/MonitoreoFilters.vue'
import MonitoreoLogDetail from '@/components/monitoreo/MonitoreoLogDetail.vue'
import MonitoreoOverview from '@/components/monitoreo/MonitoreoOverview.vue'
import MonitoreoRecords from '@/components/monitoreo/MonitoreoRecords.vue'
import { useMonitoreo } from '@/composables/useMonitoreo'
import { formatFullDateTime } from '@/utils/monitoreo'

const views = [
  { value: 'registros', label: 'Registros', icon: ListFilter },
  { value: 'resumen', label: 'Resumen y tendencias', icon: BarChart3 },
]
const {
  view,
  kind,
  period,
  filters,
  records,
  nextCursor,
  summary,
  loading,
  loadingMore,
  error,
  updatedAt,
  autoRefresh,
  setQuery,
  setFilters,
  removeFilter,
  clearFilters,
  load,
  loadMore,
} = useMonitoreo()
const selected = ref(null)

// Desde un indicador o ranking se abren los registros que lo explican.
function drill(patch) {
  const { evento, ...filtersPatch } = patch
  setQuery({ vista: undefined, tipo: evento ? 'eventos' : undefined, ...filtersPatch })
}

function filterFromDetail(patch) {
  selected.value = null
  setQuery({ vista: undefined, ...patch })
}
</script>
