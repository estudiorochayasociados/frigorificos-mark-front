<template>
  <q-page class="page-shell">
    <div class="page-content production-page">
      <PageHeader
        class="production-day-header"
        title="Producciones del día"
        description="Materia prima de SAP para Vía 1 y de Balanza para Vía 2."
      />

      <section class="date-range-filters" aria-label="Filtro de producciones">
        <DateInput v-model="dateRange.desde" label="Desde" />
        <DateInput v-model="dateRange.hasta" label="Hasta" />
        <button class="secondary-action" type="button" @click="setTodayRange">Ver hoy</button>
        <span v-if="!dateRangeValid" class="date-range-error"
          >La fecha desde no puede ser posterior a la fecha hasta.</span
        >
      </section>

      <p v-if="sapLoadError" role="alert">
        {{ sapLoadError }}
        <button class="secondary-action" type="button" @click="dateLoadRetry++">
          Reintentar SAP
        </button>
      </p>

      <p v-if="loadingDateData" role="status">Cargando producciones…</p>
      <p v-else-if="dateLoadError" role="alert">
        {{ dateLoadError }}
        <button class="secondary-action" type="button" @click="dateLoadRetry++">Reintentar</button>
      </p>
      <p v-if="loadingSap && !loadingDateData && !dateLoadError" role="status">
        Consultando nuevas recepciones en SAP…
      </p>
      <ResponsiveDataTable
        v-if="
          dateRangeValid &&
          !loadingDateData &&
          !dateLoadError &&
          (!loadingSap || dailyGroups.length)
        "
        class="production-list-card"
        :row-key="(group) => `${group.brandId}:${group.date}`"
        :rows="dailyGroups"
        :columns="productionColumns"
        :mobile-fields="productionCardFields"
        clickable
        @select="openProduction"
      >
        <template #desktop-body="props">
          <q-tr :props="props" @click="openProduction(props.row)">
            <q-td key="brand" :props="props">
              <div class="client-cell">
                <span class="truck-avatar"><Truck :size="19" /></span>
                <div>
                  <strong>{{ props.row.brand }}</strong>
                </div>
              </div>
            </q-td>
            <q-td key="trucks" :props="props">
              <div class="production-truck-counts">
                <strong>{{ number(props.row.trucks.length) }} total</strong>
                <small
                  >{{ number(whiteTruckCount(props.row)) }} Via 1 ·
                  {{ number(blackTruckCount(props.row)) }} Via 2</small
                >
              </div>
            </q-td>
            <q-td key="entryDate" :props="props">{{ shortDate(props.row.date) }}</q-td>
            <q-td key="processStatus" :props="props">
              <span :class="['status-pill', processStatusClass(props.row)]">
                {{ processStatusLabel(props.row) }}
              </span>
            </q-td>
          </q-tr>
        </template>
        <template #mobile-leading
          ><span class="truck-avatar"><Truck :size="19" /></span
        ></template>
        <template #mobile-title="{ row }">{{ row.brand }}</template>
        <template #mobile-subtitle>Marca comercial</template>
        <template #mobile-status="{ row }"
          ><span :class="['status-pill', processStatusClass(row)]">{{
            processStatusLabel(row)
          }}</span></template
        >
        <template #empty
          ><div class="production-empty">
            <Truck :size="36" />
            <strong>No hay camiones disponibles</strong>
            <span
              >Vía 1 requiere un remito vinculado en SAP. Vía 2 toma los ingresos de Balanza.</span
            >
          </div></template
        >
      </ResponsiveDataTable>
    </div>

    <div v-if="feedback.message" :class="['feedback-toast', `feedback-toast--${feedback.type}`]">
      <AlertCircle v-if="feedback.type === 'error'" :size="19" />
      <CheckCircle2 v-else :size="19" />
      <span>{{ feedback.message }}</span>
    </div>
  </q-page>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import ResponsiveDataTable from '@/components/ResponsiveDataTable.vue'
import DateInput from '@/components/DateInput.vue'
import { listarCamiones } from '@/api/camiones'
import {
  listarProducciones,
  listarMateriaPrimaSap,
  crearProduccion,
  agregarCamiones,
} from '@/api/producciones'
import { AlertCircle, CheckCircle2, Truck } from '@lucide/vue'
import { truckClassificationKey } from '@/utils/balanza'
import { dateRangeFromQuery, isValidDateRange, todayIsoDate } from '@/utils/date'
import { groupTrucksByBrand } from '@/utils/production'

const route = useRoute()
const router = useRouter()
const today = todayIsoDate()
const localTrucks = ref([])
const sapTrucks = ref([])
const productions = ref([])
const dateRange = reactive(dateRangeFromQuery(route.query, today))
const loadingDateData = ref(false)
const loadingSap = ref(false)
const dateLoadError = ref('')
const sapLoadError = ref('')
const dateLoadRetry = ref(0)
const feedback = reactive({ message: '', type: 'success' })
const dateRangeValid = computed(() => isValidDateRange(dateRange.desde, dateRange.hasta))

const productionColumns = [
  { name: 'brand', label: 'Marca', field: 'brand', align: 'left' },
  { name: 'trucks', label: 'Camiones', field: (row) => row.trucks.length, align: 'left' },
  {
    name: 'entryDate',
    label: 'Fecha de entrada',
    field: (row) => shortDate(row.date),
    align: 'left',
  },
  {
    name: 'processStatus',
    label: 'Estado',
    field: (row) => processStatusLabel(row),
    align: 'left',
  },
]
const productionCardFields = [
  { label: 'Camiones', value: (group) => number(group.trucks.length) },
  { label: 'Fecha de entrada', value: (group) => shortDate(group.date) },
  { label: 'Via 1', value: (group) => number(whiteTruckCount(group)) },
  { label: 'Via 2', value: (group) => number(blackTruckCount(group)) },
]

const dailyGroups = computed(() => {
  const entries = productions.value.flatMap((production) => production.entries)
  const assigned = new Set(entries.map(({ truckId }) => truckId))
  const trucks = new Map(
    localTrucks.value
      .filter((truck) => truckClassificationKey(truck) === 'negro' || assigned.has(truck.id))
      .map((truck) => [truck.id, truck]),
  )
  for (const truck of sapTrucks.value) trucks.set(truck.id, truck)
  for (const { truckId, sapReceipt } of entries) {
    if (sapReceipt) trucks.set(truckId, { ...sapReceipt, id: truckId })
  }
  return groupTrucksByBrand([...trucks.values()], dateRange)
})

watch(
  () => [dateRange.desde, dateRange.hasta, dateLoadRetry.value],
  async ([desde, hasta], previousRange, onCleanup) => {
    loadingDateData.value = false
    loadingSap.value = false
    dateLoadError.value = ''
    sapLoadError.value = ''
    if (!dateRangeValid.value || route.path !== '/produccion') return
    const request = new AbortController()
    onCleanup(() => request.abort())
    await loadDateData({ desde, hasta }, request.signal)
    if (request.signal.aborted || !previousRange?.length || route.path !== '/produccion') return
    router.replace({
      path: '/produccion',
      query: desde === today && hasta === today ? {} : { desde, hasta },
    })
  },
  { immediate: true },
)
watch(
  () => [route.query.desde, route.query.hasta, route.query.date],
  () => {
    const nextRange = dateRangeFromQuery(route.query, today)
    if (dateRange.desde !== nextRange.desde) dateRange.desde = nextRange.desde
    if (dateRange.hasta !== nextRange.hasta) dateRange.hasta = nextRange.hasta
  },
)

async function loadDateData(range, signal) {
  loadingDateData.value = true
  localTrucks.value = []
  sapTrucks.value = []
  productions.value = []
  void loadSapReceipts(range, signal)
  try {
    const [camiones, producciones] = await Promise.all([
      listarCamiones(range, signal),
      listarProducciones(range, signal),
    ])
    if (signal.aborted) return
    productions.value = producciones.map(productionViewModel)
    localTrucks.value = camiones
  } catch (error) {
    if (!signal.aborted && error.name !== 'AbortError') dateLoadError.value = error.message
  } finally {
    if (!signal.aborted) loadingDateData.value = false
  }
}

async function loadSapReceipts(range, signal) {
  loadingSap.value = true
  try {
    const receipts = await listarMateriaPrimaSap(range, signal)
    if (!signal.aborted) sapTrucks.value = receipts
  } catch (error) {
    if (!signal.aborted) sapLoadError.value = error.message
  } finally {
    if (!signal.aborted) loadingSap.value = false
  }
}

function setTodayRange() {
  dateRange.desde = today
  dateRange.hasta = today
}

function productionViewModel(production) {
  return {
    ...production,
    context: production.context || { date: '', brand: {} },
    entries: production.entries || [],
  }
}

function productionFor(group) {
  const matches = productions.value.filter(
    (production) =>
      production.context.date === group.date && production.context.brand.id === group.brandId,
  )
  const openProduction = matches.find((production) => production.status !== 'completed')
  if (openProduction) return openProduction
  const assignedIds = new Set(
    matches.flatMap((production) => production.entries.map(({ truckId }) => truckId)),
  )
  if (group.trucks.some((truck) => !assignedIds.has(truck.id))) return undefined
  return matches.at(-1)
}

function seleccionDeIngresos(trucks) {
  return {
    truckIds: trucks.filter((truck) => !truck.origenSap).map(({ id }) => id),
    sapCodes: trucks.filter((truck) => truck.origenSap).map(({ sapDte }) => sapDte.codigo),
  }
}

async function openProduction(group) {
  let production = productionFor(group)
  if (!production) {
    const previousProductions = productions.value.filter(
      (item) => item.context.date === group.date && item.context.brand.id === group.brandId,
    )
    const assignedIds = new Set(
      previousProductions.flatMap((item) => item.entries.map(({ truckId }) => truckId)),
    )
    const productionTrucks = group.trucks.filter((truck) => !assignedIds.has(truck.id))
    try {
      production = productionViewModel(
        await crearProduccion({
          date: group.date,
          brandId: group.brandId,
          ...seleccionDeIngresos(productionTrucks),
        }),
      )
      productions.value.push(production)
    } catch (error) {
      showFeedback(error.message, 'error')
      return
    }
  } else if (production.status !== 'completed' && !production.productionConfirmedAt) {
    const occupiedTruckIds = new Set(
      productions.value.flatMap((item) => item.entries.map(({ truckId }) => truckId)),
    )
    const addedTrucks = group.trucks.filter(
      (truck) =>
        !production.entries.some((entry) => entry.truckId === truck.id) &&
        !occupiedTruckIds.has(truck.id),
    )
    if (addedTrucks.length) {
      try {
        const nuevos = seleccionDeIngresos(addedTrucks)
        production = productionViewModel(
          await agregarCamiones(production.id, {
            truckIds: [
              ...production.entries
                .filter((entry) => !entry.sapReceipt)
                .map(({ truckId }) => truckId),
              ...nuevos.truckIds,
            ],
            sapCodes: [
              ...production.entries
                .filter((entry) => entry.sapReceipt)
                .map(({ sapReceipt }) => sapReceipt.sapDte.codigo),
              ...nuevos.sapCodes,
            ],
          }),
        )
        const index = productions.value.findIndex((item) => item.id === production.id)
        if (index >= 0) productions.value[index] = production
      } catch (error) {
        showFeedback(error.message, 'error')
        return
      }
    }
  }
  router.push({
    path: '/produccion/proceso',
    query: {
      id: production.id,
      step: nextStepFor(production),
      ...(group.date === today ? {} : { date: group.date }),
    },
  })
}

function nextStepFor(production) {
  if (production.status === 'completed' || production.productionConfirmedAt) return 'cierre'
  if (production.productionConfirmedAt) return 'cierre'
  if (production.entryConfirmedAt) return 'carga'
  return 'ingreso'
}

function blackTruckCount(group) {
  return truckTypeCount(group, 'negro')
}

function whiteTruckCount(group) {
  return truckTypeCount(group, 'blanco')
}

function truckTypeCount(group, type) {
  return group.trucks.filter((truck) => truckClassificationKey(truck) === type).length
}

function processStatusLabel(group) {
  const production = productionFor(group)
  if (production?.status === 'completed') return 'Finalizada'
  const step = production ? nextStepFor(production) : 'ingreso'
  return {
    ingreso: 'Ingreso',
    carga: 'Producción',
    cierre: 'Cierre',
  }[step]
}
function processStatusClass(group) {
  const production = productionFor(group)
  if (production?.status === 'completed') return 'status-success'
  const step = production ? nextStepFor(production) : 'ingreso'
  return step === 'ingreso'
    ? 'status-warning'
    : step === 'cierre'
      ? 'status-success'
      : 'status-active'
}
function number(value) {
  return Math.max(0, Number(value || 0)).toLocaleString('es-AR')
}
function shortDate(value) {
  if (!value) return '-'
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('es-AR')
}
function showFeedback(message, type = 'success') {
  feedback.message = message
  feedback.type = type
  window.setTimeout(() => {
    feedback.message = ''
  }, 3000)
}
</script>
