<template>
  <q-page class="page-shell">
    <div class="page-content production-page">
      <PageHeader
        title="Balance de masa"
        description="Balance diario generado desde Balanza y Producción, con detalle por lote de entrada."
      >
        <template #actions>
          <button
            v-if="!selectedMassBalance"
            class="primary-action"
            type="button"
            :disabled="
              changingBalance ||
              loadingDateData ||
              Boolean(dateLoadError) ||
              !singleDateSelected ||
              balanceSourceTrucks.length === 0
            "
            @click="createMassBalance"
          >
            Crear balance del día
          </button>
          <button
            v-else
            class="secondary-action"
            type="button"
            :disabled="changingBalance"
            @click="deleteMassBalance"
          >
            Eliminar balance
          </button>
        </template>
      </PageHeader>

      <section class="date-range-filters" aria-label="Filtro de balance">
        <DateInput v-model="dateRange.desde" label="Desde" />
        <DateInput v-model="dateRange.hasta" label="Hasta" />
        <button class="secondary-action" type="button" @click="setTodayRange">Ver hoy</button>
        <span v-if="!dateRangeValid" class="date-range-error"
          >La fecha desde no puede ser posterior a la fecha hasta.</span
        >
      </section>

      <p v-if="loadingDateData" role="status">Cargando balances…</p>
      <p v-else-if="dateLoadError" role="alert">
        {{ dateLoadError }}
        <button class="secondary-action" type="button" @click="dateLoadRetry++">Reintentar</button>
      </p>
      <section
        v-else-if="dateRangeValid && selectedMassBalance"
        class="mass-balance-card data-card"
      >
        <section class="mass-balance-summary-card" aria-label="Resumen del balance de masa">
          <div class="data-card-header">
            <div>
              <h2>Balance de masa</h2>
              <p>Entrada + absorción − subproductos − decomiso, contrastado con la salida real.</p>
            </div>
          </div>
          <div class="mass-balance-metrics">
            <article>
              <span>Entrada</span><strong>{{ kgValue(balanceTotals.inputKg) }} kg</strong>
            </article>
            <article>
              <span>Absorción máxima 8%</span
              ><strong>{{ kgValue(balanceTotals.absorptionKg) }} kg</strong>
            </article>
            <article>
              <span>Subproductos</span><strong>{{ kgValue(balanceTotals.byproductsKg) }} kg</strong>
            </article>
            <article>
              <span>Decomiso</span><strong>{{ kgValue(balanceTotals.confiscationKg) }} kg</strong>
            </article>
            <article>
              <span>Salida</span><strong>{{ kgValue(balanceTotals.yieldOutputKg) }} kg</strong>
            </article>
          </div>
          <div class="mass-balance-details">
            <section class="mass-balance-details-head">
              <article class="mass-balance-output">
                <span>Resultado del balance</span>
                <strong>{{ kgValue(balanceTotals.balanceOutputKg) }} kg</strong>
              </article>
              <article
                class="mass-balance-output"
                :class="{
                  'mass-balance-reconciliation--difference': balanceTotals.differenceKg !== 0,
                }"
              >
                <span>Diferencia</span
                ><strong>{{ signedKgValue(balanceTotals.differenceKg) }} kg</strong>
              </article>
              <header class="mass-balance-subproduct-heading">
                <h4>Vísceras</h4>
                <NonNegativeInput
                  :model-value="selectedMassBalance.general.visceraPercent"
                  class="mass-balance-percent-input"
                  outlined
                  dense
                  hide-bottom-space
                  suffix="%"
                  aria-label="Porcentaje de vísceras"
                  :maximum="100"
                  @update:model-value="saveSubproductPercent('visceraPercent', $event)"
                />
              </header>
              <header class="mass-balance-subproduct-heading">
                <h4>Plumas</h4>
                <NonNegativeInput
                  :model-value="selectedMassBalance.general.featherPercent"
                  class="mass-balance-percent-input"
                  outlined
                  dense
                  hide-bottom-space
                  suffix="%"
                  aria-label="Porcentaje de plumas"
                  :maximum="100"
                  @update:model-value="saveSubproductPercent('featherPercent', $event)"
                />
              </header>
            </section>
            <section class="mass-balance-subproducts">
              <div class="mass-balance-subproducts-grid">
                <section class="mass-balance-subproduct-group">
                  <div class="mass-balance-subproduct-item">
                    <span>Harina de vísceras</span>
                    <strong>{{ kgValue(balanceTotals.visceraKg) }} kg</strong>
                    <small>Kg de entrada: {{ kgValue(balanceTotals.visceraInputKg) }} kg</small>
                  </div>
                  <div class="mass-balance-subproduct-item">
                    <span>Aceite de vísceras</span>
                    <strong>{{ kgValue(balanceTotals.oilKg) }} kg</strong>
                    <small>Base: {{ kgValue(balanceTotals.visceraInputKg) }} kg</small>
                  </div>
                </section>
                <section class="mass-balance-subproduct-group">
                  <div class="mass-balance-subproduct-item">
                    <span>Harina de plumas</span>
                    <strong>{{ kgValue(balanceTotals.featherKg) }} kg</strong>
                    <small>Kg de entrada: {{ kgValue(balanceTotals.featherInputKg) }} kg</small>
                  </div>
                </section>
              </div>
            </section>
          </div>
        </section>
        <div class="data-card-header">
          <div>
            <h2>Trazabilidad de ingresos</h2>
            <p>Origen de las aves que integran el balance general del día.</p>
          </div>
        </div>
        <div class="mass-balance-trace-table gt-sm">
          <div class="mass-balance-trace-head">
            <span>Fecha de entrada</span><span>Lote</span><span>DTE</span><span>Camión</span
            ><span>Aves ingresadas</span><span>A faenar</span><span>Peso prom.</span
            ><span>Kg entrada</span><span>Rinde</span><span>KG SALIDA</span><span>Decomisos</span>
          </div>
          <div
            v-for="line in paginatedBalanceLines"
            :key="line.record.truckId"
            class="mass-balance-trace-row"
          >
            <span>{{ shortDate(line.source.fechas?.ingreso?.fecha) }}</span>
            <strong>{{ line.source.comercial?.loteSenasa || '-' }}</strong>
            <span>{{ line.source.comercial?.documentos?.dte || '-' }}</span>
            <span>{{ line.source.vehiculo?.chasis || '-' }}</span>
            <strong>{{ number(line.source.aves?.planta) }}</strong>
            <strong>{{ number(line.birdsToProcess) }}</strong>
            <span>{{ decimal(line.averagePlantWeight) }} kg</span>
            <strong>{{ decimal(line.inputKg) }} kg</strong>
            <div class="mass-balance-trace-yield">
              <NonNegativeInput
                :model-value="yieldPercentFor(line)"
                outlined
                dense
                hide-bottom-space
                suffix="%"
                aria-label="Rinde"
                @update:model-value="updateBalanceYield(line, $event)"
              />
            </div>
            <strong>{{ line.outputKg === null ? '-' : `${decimal(line.outputKg)} kg` }}</strong>
            <span>{{ number(confiscationsFor(line.source)) }}</span>
          </div>
        </div>
        <ResponsiveDataTable
          class="mass-balance-trace-cards lt-md"
          :rows="paginatedBalanceLines"
          :columns="balanceTraceColumns"
          :row-key="(line) => line.record.truckId"
          :mobile-fields="balanceTraceCardFields"
        >
          <template #mobile-leading
            ><span class="truck-avatar"><Truck :size="18" /></span
          ></template>
          <template #mobile-title="{ row }"
            >Lote {{ row.source.comercial?.loteSenasa || '-' }}</template
          >
          <template #mobile-subtitle="{ row }"
            >DTE {{ row.source.comercial?.documentos?.dte || '-' }} ·
            {{ row.source.vehiculo?.chasis || 'Sin patente' }}</template
          >
          <template #mobile-actions="{ row }">
            <label class="mass-balance-trace-yield mass-balance-trace-yield--mobile">
              <span>Rinde</span>
              <NonNegativeInput
                :model-value="yieldPercentFor(row)"
                outlined
                dense
                hide-bottom-space
                suffix="%"
                aria-label="Rinde"
                @update:model-value="updateBalanceYield(row, $event)"
              />
            </label>
          </template>
        </ResponsiveDataTable>
        <footer v-if="tracePageCount > 1" class="mass-balance-trace-pagination">
          <span>
            Mostrando {{ tracePageStart }}-{{ tracePageEnd }} de {{ balanceLines.length }} ingresos
          </span>
          <q-pagination
            v-model="tracePage"
            :max="tracePageCount"
            :max-pages="5"
            direction-links
            boundary-links
            color="primary"
          />
        </footer>
      </section>

      <section
        v-else-if="dateRangeValid && !singleDateSelected && massBalances.length"
        class="data-card date-range-results"
      >
        <div class="data-card-header">
          <div>
            <h2>Balances del período</h2>
            <p>Seleccioná un día para abrir su balance y editarlo.</p>
          </div>
        </div>
        <div class="date-range-result-list">
          <div v-for="balance in massBalances" :key="balance.id" class="date-range-result-row">
            <strong>{{ shortDate(balance.date) }}</strong>
            <span>{{ balance.lines.length }} lotes de entrada</span>
            <button class="secondary-action" type="button" @click="selectBalanceDate(balance.date)">
              Abrir balance
            </button>
          </div>
        </div>
      </section>

      <section v-else-if="dateRangeValid" class="data-card mass-balance-empty">
        <Calculator :size="36" />
        <strong>No hay balance creado</strong>
        <span v-if="!singleDateSelected"
          >Seleccioná una sola fecha para abrir o crear un balance diario.</span
        >
        <span v-else-if="balanceSourceTrucks.length"
          >Se generará con {{ balanceSourceTrucks.length }} lote{{
            balanceSourceTrucks.length === 1 ? '' : 's'
          }}
          de entrada de Zona 1.</span
        >
        <span v-else>No hay ingresos de Balanza finalizados para generar el balance.</span>
      </section>
    </div>

    <div v-if="feedback.message" :class="['feedback-toast', `feedback-toast--${feedback.type}`]">
      <AlertCircle v-if="feedback.type === 'error'" :size="19" />
      <CheckCircle2 v-else :size="19" />
      <span>{{ feedback.message }}</span>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { Notify } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
import NonNegativeInput from '@/components/NonNegativeInput.vue'
import PageHeader from '@/components/PageHeader.vue'
import ResponsiveDataTable from '@/components/ResponsiveDataTable.vue'
import DateInput from '@/components/DateInput.vue'
import {
  listarBalances,
  crearBalance,
  actualizarBalance,
  eliminarBalance,
} from '@/api/balancesMasa'
import { listarCamiones } from '@/api/camiones'
import { listarProducciones } from '@/api/producciones'
import { createBalanceAutosave } from '@/utils/balanceAutosave'
import { currentSession, isCurrentSession } from '@/utils/session'
import { calculateNet } from '@/utils/truckCalculations'
import {
  dateInRange,
  dateRangeFromQuery,
  isSingleDateRange,
  isValidDateRange,
  todayIsoDate,
} from '@/utils/date'
import { AlertCircle, Calculator, CheckCircle2, Truck } from '@lucide/vue'
import { truckClassificationKey } from '@/utils/balanza'
import {
  calcularRindeProduccion,
  consumedByTruck,
  productionDateForTruck,
  truckBirds,
  truckConfiscations,
  truckReadyForProduction,
} from '@/utils/production'

const route = useRoute()
const router = useRouter()
const today = todayIsoDate()
const trucks = ref([])
const productions = ref([])
const massBalances = ref([])
const dateRange = reactive(dateRangeFromQuery(route.query, today))
const loadingDateData = ref(false)
const dateLoadError = ref('')
const dateLoadRetry = ref(0)
const feedback = reactive({ message: '', type: 'success' })
const dateRangeValid = computed(() => isValidDateRange(dateRange.desde, dateRange.hasta))
const singleDateSelected = computed(() => isSingleDateRange(dateRange))
const ABSORPTION_RATE = 0.08
const DEFAULT_VISCERA_PERCENT = 15
const DEFAULT_FEATHER_PERCENT = 8
const VISCERA_MEAL_RATE = 0.2
const OIL_FROM_VISCERA_RATE = 0.1
const FEATHER_MEAL_RATE = 0.3
const TRACE_ROWS_PER_PAGE = 30
const changingBalance = ref(false)
const autosave = createBalanceAutosave(actualizarBalance, (error) => {
  Notify.create({
    type: 'negative',
    message: `No se pudo guardar el balance. ${error.message}`,
    actions: [{ label: 'Reintentar', color: 'white', handler: () => autosave.flush() }],
  })
})
const tracePage = ref(1)

onBeforeUnmount(() => void autosave.flush())

const balanceTraceColumns = [
  { name: 'lot', label: 'Lote', field: (line) => line.source.comercial?.loteSenasa, align: 'left' },
]
const balanceTraceCardFields = [
  { label: 'Aves ingresadas', value: (line) => number(line.source.aves?.planta) },
  { label: 'A faenar', value: (line) => number(line.birdsToProcess) },
  { label: 'Peso promedio', value: (line) => `${decimal(line.averagePlantWeight)} kg` },
  { label: 'Kg entrada', value: (line) => `${decimal(line.inputKg)} kg` },
  {
    label: 'KG SALIDA',
    value: (line) => (line.outputKg === null ? '-' : `${decimal(line.outputKg)} kg`),
  },
  { label: 'Decomisos', value: (line) => number(confiscationsFor(line.source)) },
]

const balanceSourceTrucks = computed(() =>
  trucks.value
    .filter(
      (truck) =>
        dateInRange(productionDateForTruck(truck), dateRange) &&
        Boolean(truck.faena?.confirmadaEn) &&
        truckReadyForProduction(truck) &&
        truckClassificationKey(truck) === 'blanco',
    )
    .sort(
      (left, right) =>
        Number(left.operacion?.ordenProduccion || 0) -
        Number(right.operacion?.ordenProduccion || 0),
    ),
)
const selectedMassBalance = computed(() =>
  singleDateSelected.value
    ? massBalances.value.find((balance) => balance.date === dateRange.desde)
    : undefined,
)
const confirmedConsumption = computed(() => consumedByTruck(productions.value))
const balanceLines = computed(() =>
  (selectedMassBalance.value?.lines || []).map((line) => {
    const source = trucks.value.find((truck) => truck.id === line.truckId) || line.source
    const birdsToProcess = Number(confirmedConsumption.value[line.truckId] || 0)
    const sourceBirds = truckBirds(source)
    const plantNetKg = Math.max(
      0,
      calculateNet(source?.pesos?.planta?.brutoKg, source?.pesos?.planta?.taraKg),
    )
    const averagePlantWeight = sourceBirds > 0 ? plantNetKg / sourceBirds : 0
    const productionYieldRate = productionYieldForTruck(line.truckId)
    const yieldRate =
      line.yieldPercent === null || line.yieldPercent === undefined
        ? productionYieldRate
        : nonNegative(line.yieldPercent) / 100
    const inputKg = birdsToProcess * averagePlantWeight
    return {
      record: line,
      source,
      birdsToProcess,
      plantNetKg,
      averagePlantWeight,
      inputKg,
      yieldRate,
      confiscationKg: confiscationsFor(source) * averagePlantWeight,
      outputKg: yieldRate === null ? null : inputKg * yieldRate,
    }
  }),
)
const tracePageCount = computed(() =>
  Math.max(1, Math.ceil(balanceLines.value.length / TRACE_ROWS_PER_PAGE)),
)
const paginatedBalanceLines = computed(() => {
  const page = Math.min(tracePage.value, tracePageCount.value)
  const start = (page - 1) * TRACE_ROWS_PER_PAGE
  return balanceLines.value.slice(start, start + TRACE_ROWS_PER_PAGE)
})
const tracePageStart = computed(() =>
  balanceLines.value.length
    ? (Math.min(tracePage.value, tracePageCount.value) - 1) * TRACE_ROWS_PER_PAGE + 1
    : 0,
)
const tracePageEnd = computed(() =>
  Math.min(tracePageStart.value + TRACE_ROWS_PER_PAGE - 1, balanceLines.value.length),
)
const balanceTotals = computed(() => {
  const inputKg = balanceLines.value.reduce((total, line) => total + line.inputKg, 0)
  const absorptionKg = inputKg * ABSORPTION_RATE
  const visceraPercent = nonNegative(selectedMassBalance.value?.general?.visceraPercent)
  const featherPercent = nonNegative(selectedMassBalance.value?.general?.featherPercent)
  const visceraInputKg = inputKg * (visceraPercent / 100)
  const featherInputKg = inputKg * (featherPercent / 100)
  const visceraKg = visceraInputKg * VISCERA_MEAL_RATE
  const oilKg = visceraInputKg * OIL_FROM_VISCERA_RATE
  const featherKg = featherInputKg * FEATHER_MEAL_RATE
  const byproductsKg = visceraInputKg + featherInputKg
  const confiscationKg = balanceLines.value.reduce((total, line) => total + line.confiscationKg, 0)
  const yieldOutputKg = balanceLines.value.length
    ? balanceLines.value.reduce((total, line) => total + Number(line.outputKg || 0), 0)
    : null
  const balanceOutputKg = inputKg + absorptionKg - byproductsKg - confiscationKg

  return {
    inputKg,
    absorptionKg,
    visceraPercent,
    featherPercent,
    visceraInputKg,
    featherInputKg,
    visceraKg,
    featherKg,
    oilKg,
    byproductsKg,
    confiscationKg,
    yieldOutputKg,
    balanceOutputKg,
    differenceKg: yieldOutputKg === null ? null : balanceOutputKg - yieldOutputKg,
  }
})
watch(tracePageCount, (pageCount) => {
  if (tracePage.value > pageCount) tracePage.value = pageCount
})
watch(
  () => [
    dateRange.desde,
    dateRange.hasta,
    balanceSourceTrucks.value.map((truck) => truck.id).join('|'),
  ],
  () => syncMassBalanceSources(),
  { immediate: true },
)
watch(
  () => [dateRange.desde, dateRange.hasta, dateLoadRetry.value],
  async ([desde, hasta], previousRange, onCleanup) => {
    loadingDateData.value = false
    dateLoadError.value = ''
    if (!dateRangeValid.value || route.path !== '/produccion/balance') return
    const request = new AbortController()
    onCleanup(() => request.abort())
    await loadDateData({ desde, hasta }, request.signal)
    if (request.signal.aborted || !previousRange?.length || route.path !== '/produccion/balance')
      return
    router.replace({
      path: '/produccion/balance',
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
  const session = currentSession()
  loadingDateData.value = true
  trucks.value = []
  productions.value = []
  massBalances.value = []
  try {
    await autosave.flush()
    if (signal.aborted || !isCurrentSession(session)) return
    const [camiones, producciones, balances] = await Promise.all([
      listarCamiones(range, signal),
      listarProducciones(range, signal),
      listarBalances(range, signal),
    ])
    if (signal.aborted) return
    trucks.value = camiones
    productions.value = producciones.map(productionViewModel)
    massBalances.value = balances.map((balance) => ({
      ...balanceViewModel(balance),
      ...autosave.draftFor(balance.id),
    }))
  } catch (error) {
    if (!signal.aborted && error.name !== 'AbortError') dateLoadError.value = error.message
  } finally {
    if (!signal.aborted) loadingDateData.value = false
  }
}

function setTodayRange() {
  dateRange.desde = today
  dateRange.hasta = today
}

function selectBalanceDate(date) {
  dateRange.desde = date
  dateRange.hasta = date
}

function productionViewModel(production) {
  return {
    ...production,
    context: production.context || { date: '', brand: {} },
    entries: production.entries || [],
    outputs: production.outputs || [],
  }
}

function balanceViewModel(balance) {
  return {
    ...balance,
    general: balanceGeneral(balance.general),
    lines: (balance.lines || []).map((line) => ({
      ...line,
      source: line.source || {},
      averageWeight: optionalNumber(line.averageWeight),
      yieldPercent: optionalNumber(line.yieldPercent),
      absorptionPercent: optionalNumber(line.absorptionPercent),
      visceraPercent: optionalNumber(line.visceraPercent),
      featherPercent: optionalNumber(line.featherPercent),
    })),
  }
}

async function createMassBalance() {
  if (changingBalance.value || selectedMassBalance.value) return
  if (!singleDateSelected.value)
    return showFeedback('Seleccioná una sola fecha para crear el balance diario', 'error')
  if (balanceSourceTrucks.value.length === 0)
    return showFeedback('No hay lotes de entrada disponibles', 'error')

  changingBalance.value = true
  const date = dateRange.desde
  try {
    const balance = await crearBalance({
      date,
      general: balanceGeneral(),
      lines: balanceSourceTrucks.value.map((truck) => balanceLineFromTruck(truck)),
    })
    if (dateRange.desde === date && singleDateSelected.value) {
      massBalances.value = [
        ...massBalances.value.filter(({ id }) => id !== balance.id),
        balanceViewModel(balance),
      ]
    }
    showFeedback('Balance diario creado y guardado en la base de datos')
  } catch (error) {
    showFeedback(error.message, 'error')
  } finally {
    changingBalance.value = false
  }
}

async function deleteMassBalance() {
  const balance = selectedMassBalance.value
  if (changingBalance.value || !balance) return
  const session = currentSession()
  changingBalance.value = true
  try {
    await autosave.flush()
    if (!isCurrentSession(session)) return
    await eliminarBalance(balance.id)
    autosave.discard(balance.id)
    massBalances.value = massBalances.value.filter(({ id }) => id !== balance.id)
    showFeedback('Balance diario eliminado')
  } catch (error) {
    showFeedback(error.message, 'error')
  } finally {
    changingBalance.value = false
  }
}

function balanceGeneral(values = {}) {
  return {
    subproductsKg: optionalNumber(values.subproductsKg),
    yieldPercent: optionalNumber(values.yieldPercent),
    absorptionPercent: optionalNumber(values.absorptionPercent),
    visceraPercent: percentageOrDefault(values.visceraPercent, DEFAULT_VISCERA_PERCENT),
    featherPercent: percentageOrDefault(values.featherPercent, DEFAULT_FEATHER_PERCENT),
  }
}

function syncMassBalanceSources() {
  const balance = selectedMassBalance.value
  if (!balance) return

  const savedLines = new Map((balance.lines || []).map((line) => [line.truckId, line]))
  const nextLines = balanceSourceTrucks.value.map((truck) =>
    balanceLineFromTruck(truck, savedLines.get(truck.id)),
  )
  const hasSameSources =
    nextLines.length === balance.lines.length &&
    nextLines.every((line, index) => line.truckId === balance.lines[index]?.truckId)

  if (!hasSameSources) {
    balance.lines = nextLines
    balance.updatedAt = new Date().toISOString()
  }
}

function saveSubproductPercent(field, value) {
  const balance = selectedMassBalance.value
  if (!balance || changingBalance.value) return
  balance.general[field] = nonNegative(value)
  autosave.schedule(balance)
}

function updateBalanceYield(line, value) {
  const balance = selectedMassBalance.value
  if (!balance || changingBalance.value || !balance.lines.includes(line?.record)) return
  line.record.yieldPercent = nonNegative(value)
  autosave.schedule(balance)
}

function yieldPercentFor(line) {
  return Math.round(nonNegative(line?.yieldRate) * 10000) / 100
}

function balanceLineFromTruck(truck, savedLine = null) {
  return {
    ...savedLine,
    truckId: truck.id,
    source: { ...truck },
    averageWeight: optionalNumber(savedLine?.averageWeight),
    yieldPercent: optionalNumber(savedLine?.yieldPercent),
    absorptionPercent: optionalNumber(savedLine?.absorptionPercent),
    visceraPercent: optionalNumber(savedLine?.visceraPercent),
    featherPercent: optionalNumber(savedLine?.featherPercent),
  }
}

function productionYieldForTruck(truckId) {
  const production = productions.value.find(
    (item) => item.productionConfirmedAt && item.entries.some((entry) => entry.truckId === truckId),
  )
  if (!production) return null
  const productionTrucks = production.entries
    .map(({ truckId: id }) => trucks.value.find((truck) => truck.id === id))
    .filter(Boolean)
  return calcularRindeProduccion(productionTrucks, production.outputs).rindePlanta
}

function confiscationsFor(truck) {
  return truckConfiscations(truck)
}
function number(value) {
  return nonNegative(value).toLocaleString('es-AR')
}
function decimal(value) {
  return nonNegative(value).toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })
}
function kgValue(value) {
  return value === null || value === undefined ? '-' : decimal(value)
}
function signedKgValue(value) {
  if (value === null || value === undefined) return '-'
  return Number(value || 0).toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })
}
function nonNegative(value) {
  return Math.max(0, Number(value || 0))
}
function optionalNumber(value) {
  if (value === null || value === undefined || value === '') return null
  return nonNegative(value)
}
function percentageOrDefault(value, defaultValue) {
  const normalized = optionalNumber(value)
  return normalized === null ? defaultValue : normalized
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
