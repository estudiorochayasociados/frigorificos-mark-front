<template>
  <q-page class="page-shell">
    <div class="page-content">
      <PageHeader
        title="Balanza"
        description="Registrá ingresos, pesos y documentación de cada camión."
      >
        <template #actions>
          <button class="primary-action" type="button" @click="newTruck">
            <Plus :size="20" /> Nuevo camión
          </button>
        </template>
      </PageHeader>

      <section class="date-range-filters balanza-filters" aria-label="Filtro de balanza">
        <DateInput v-model="dateRange.desde" label="Desde" />
        <DateInput v-model="dateRange.hasta" label="Hasta" />
        <button class="secondary-action" type="button" @click="setTodayRange">Ver hoy</button>
        <span v-if="!dateRangeValid" class="date-range-error"
          >La fecha desde no puede ser posterior a la fecha hasta.</span
        >
      </section>

      <p
        v-if="!cargando && !listError && dateRangeValid && orderedTrucks.length > 1 && !canReorder"
        class="truck-order-note"
      >
        El orden de producción se edita de a un día: elegí la misma fecha en Desde y Hasta.
      </p>

      <p v-if="cargando" role="status">Cargando camiones…</p>
      <p v-else-if="listError" role="alert">
        {{ listError }}
        <button class="secondary-action" type="button" @click="loadTrucks">Reintentar</button>
      </p>
      <ResponsiveDataTable
        v-else
        :rows="orderedTrucks"
        :columns="columns"
        :mobile-fields="truckCardFields"
        clickable
        @select="runPrimaryAction"
      >
        <template #desktop-body="props">
          <q-tr
            :props="props"
            class="truck-order-row"
            :class="{
              'dragging-row': draggedTruckId === props.row.id,
              [`truck-drop-${dropTarget?.side}`]: dropTarget?.id === props.row.id,
            }"
            @click="runPrimaryAction(props.row)"
            @dragover="previewTruckDrop(props.row, $event)"
            @dragleave="leaveTruckDrop(props.row, $event)"
            @drop.prevent="dropTruck(props.row)"
          >
            <q-td key="productionOrder" :props="props" class="order-cell" @click.stop>
              <span
                :class="['drag-handle', { 'drag-handle--locked': !canReorder }]"
                :draggable="canReorder"
                :title="canReorder ? 'Arrastrar para ordenar' : 'Orden de producción'"
                @dragstart="startTruckDrag(props.row, $event)"
                @dragend="endTruckDrag"
              >
                <GripVertical v-if="canReorder" :size="16" />
                <strong>{{ productionOrderForTruck(props.row) }}</strong>
              </span>
            </q-td>
            <q-td key="marcaComercial" :props="props">
              <div class="client-cell">
                <span class="truck-avatar"><Truck :size="19" /></span>
                <div>
                  <strong>{{ props.row.comercial?.marcaComercial?.nombre || '-' }}</strong
                  ><small>{{ props.row.comercial?.documentos?.dte || 'Sin DTE' }}</small>
                </div>
              </div>
            </q-td>
            <q-td key="patentes" :props="props">
              {{ props.row.vehiculo?.chasis }} / {{ props.row.vehiculo?.acoplado || '-' }}
            </q-td>
            <q-td key="classification" :props="props">
              <span :class="['status-pill', truckClassificationClass(props.row)]">
                {{ truckClassificationLabel(props.row) }}
              </span>
            </q-td>
            <q-td key="date" :props="props">{{ truckDate(props.row) }}</q-td>
            <q-td key="weighing" :props="props">
              <div class="client-cell">
                <div>
                  <strong>{{ weighingSummary(props.row).main }}</strong>
                  <small>{{ weighingSummary(props.row).detail }}</small>
                </div>
              </div>
            </q-td>
            <q-td key="status" :props="props">
              <div class="truck-status-cell">
                <span :class="['status-pill', truckStatusClass(props.row)]">
                  {{ truckStatusLabel(props.row) }}
                </span>
                <span
                  v-if="truckSapAlert(props.row)"
                  class="status-pill status-warning truck-sap-pill"
                >
                  <TriangleAlert :size="14" aria-hidden="true" />
                  {{ truckSapAlert(props.row) }}
                </span>
              </div>
            </q-td>
            <q-td key="actions" :props="props" class="actions-cell" @click.stop>
              <div class="truck-row-actions">
                <q-btn
                  :to="primaryAction(props.row).to"
                  color="primary"
                  unelevated
                  no-caps
                  :label="primaryAction(props.row).label"
                  @click="primaryAction(props.row).to ? undefined : runPrimaryAction(props.row)"
                />
                <TruckRowMenu
                  :faena-label="faenaLabel(props.row)"
                  :can-reorder="canReorder"
                  :can-move-up="canReorder && productionOrderForTruck(props.row) > 1"
                  :can-move-down="
                    canReorder && productionOrderForTruck(props.row) < orderedTrucks.length
                  "
                  @edit="goToTruckEntry(props.row)"
                  @faena="goToTruckFaena(props.row)"
                  @up="moveTruck(props.row, -1)"
                  @down="moveTruck(props.row, 1)"
                  @delete="deleteTruck(props.row)"
                />
              </div>
            </q-td>
          </q-tr>
        </template>
        <template #mobile-leading
          ><span class="truck-avatar"><Truck :size="20" /></span
        ></template>
        <template #mobile-title="{ row }">{{
          row.comercial?.marcaComercial?.nombre || '-'
        }}</template>
        <template #mobile-subtitle="{ row }"
          >{{ row.vehiculo?.chasis }} / {{ row.vehiculo?.acoplado || '-' }}</template
        >
        <template #mobile-status="{ row }">
          <div class="truck-status-cell">
            <span :class="['status-pill', truckStatusClass(row)]">{{ truckStatusLabel(row) }}</span>
            <span v-if="truckSapAlert(row)" class="status-pill status-warning truck-sap-pill">
              <TriangleAlert :size="14" aria-hidden="true" />
              {{ truckSapAlert(row) }}
            </span>
          </div>
        </template>
        <template #mobile-actions="{ row }">
          <div class="truck-card-actions" @keydown.stop>
            <q-btn
              :to="primaryAction(row).to"
              color="primary"
              unelevated
              no-caps
              :label="primaryAction(row).label"
              @click="primaryAction(row).to ? undefined : runPrimaryAction(row)"
            />
            <TruckRowMenu
              :faena-label="faenaLabel(row)"
              :can-reorder="canReorder"
              :can-move-up="canReorder && productionOrderForTruck(row) > 1"
              :can-move-down="canReorder && productionOrderForTruck(row) < orderedTrucks.length"
              @edit="goToTruckEntry(row)"
              @faena="goToTruckFaena(row)"
              @up="moveTruck(row, -1)"
              @down="moveTruck(row, 1)"
              @delete="deleteTruck(row)"
            />
          </div>
        </template>
        <template #empty>
          <div class="truck-empty">
            <strong>No hay camiones en este rango</strong>
            <span>Registrá uno nuevo o cambiá las fechas.</span>
            <button class="primary-action" type="button" @click="newTruck">
              <Plus :size="20" /> Nuevo camión
            </button>
          </div>
        </template>
      </ResponsiveDataTable>
    </div>

    <div v-if="feedback.message" :class="['feedback-toast', `feedback-toast--${feedback.type}`]">
      <CheckCircle2 :size="19" /><span>{{ feedback.message }}</span>
    </div>
  </q-page>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Dialog } from 'quasar'
import { CheckCircle2, GripVertical, Plus, TriangleAlert, Truck } from '@lucide/vue'
import PageHeader from '@/components/PageHeader.vue'
import ResponsiveDataTable from '@/components/ResponsiveDataTable.vue'
import DateInput from '@/components/DateInput.vue'
import TruckRowMenu from '@/components/TruckRowMenu.vue'
import { useCamiones } from '@/composables/useCamiones'
import { dateRangeFromQuery, isValidDateRange, todayIsoDate } from '@/utils/date'
import {
  calculateTruckMetrics,
  formatBirds,
  formatKg,
  formatPercent,
} from '@/utils/truckCalculations'
import {
  compareProductionOrder,
  productionOrderFor,
  truckClassificationClass,
  truckClassificationKey,
  truckClassificationLabel,
  truckDate,
  truckDteSapPending,
  truckSapAlert,
  truckStatusClass,
  truckStatusKey,
  truckStatusLabel,
} from '@/utils/balanza'

const router = useRouter()
const route = useRoute()
const today = todayIsoDate()
const dateRange = reactive(dateRangeFromQuery(route.query, today))
const {
  camiones,
  cargando,
  error: listError,
  cancelarListado,
  listarCamiones,
  eliminarCamion: eliminarCamionApi,
  ordenarCamiones,
} = useCamiones()
const trucks = camiones
const draggedTruckId = ref(null)
const dropTarget = ref(null)
const feedback = reactive({ message: '', type: 'success' })
const dateRangeValid = computed(() => isValidDateRange(dateRange.desde, dateRange.hasta))
const canReorder = computed(
  () =>
    dateRangeValid.value &&
    !cargando.value &&
    !listError.value &&
    dateRange.desde === dateRange.hasta,
)

const columns = [
  {
    name: 'productionOrder',
    label: 'Orden',
    field: (row) => row.operacion?.ordenProduccion,
    align: 'left',
  },
  {
    name: 'marcaComercial',
    label: 'Marca comercial',
    field: (row) => row.comercial?.marcaComercial,
    align: 'left',
  },
  { name: 'patentes', label: 'Patentes', field: (row) => row.vehiculo?.chasis, align: 'left' },
  { name: 'classification', label: 'Vía', field: 'classification', align: 'left' },
  { name: 'date', label: 'Fecha de entrada', field: (row) => truckDate(row), align: 'left' },
  { name: 'weighing', label: 'Pesaje de planta', field: 'weighing', align: 'left' },
  { name: 'status', label: 'Estado', field: (row) => row.operacion?.estado, align: 'left' },
  { name: 'actions', label: 'Acciones', field: 'actions', align: 'right' },
]

const orderedTrucks = computed(() => [...trucks.value].sort(compareProductionOrder(trucks.value)))
const truckCardFields = [
  { label: 'Fecha de entrada', value: (truck) => truckDate(truck) },
  { label: 'Orden', value: (truck) => productionOrderForTruck(truck) },
  { label: 'Vía', value: (truck) => truckClassificationLabel(truck) },
  { label: 'DTE', value: (truck) => truck.comercial?.documentos?.dte || 'Sin DTE' },
  {
    label: 'Pesaje de planta',
    value: (truck) => {
      const { main, detail } = weighingSummary(truck)
      return detail ? `${main} · ${detail}` : main
    },
  },
]

async function loadTrucks() {
  try {
    await listarCamiones(dateRange)
    return true
  } catch (error) {
    if (error.name !== 'AbortError' && !listError.value) showFeedback(error.message, 'error')
    return false
  }
}

watch(
  () => [dateRange.desde, dateRange.hasta],
  async ([desde, hasta], previousRange) => {
    if (!dateRangeValid.value || route.path !== '/balanza') {
      cancelarListado()
      return
    }
    const loaded = await loadTrucks()
    if (!loaded || !previousRange?.length || route.path !== '/balanza') return
    if (dateRange.desde !== desde || dateRange.hasta !== hasta) return
    await router.replace({
      path: '/balanza',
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

function setTodayRange() {
  dateRange.desde = today
  dateRange.hasta = today
}

function productionOrderForTruck(truck) {
  return productionOrderFor(trucks.value, truck)
}

function newTruck() {
  router.push('/balanza/form1')
}

function weighingSummary(truck) {
  const metrics = calculateTruckMetrics(truck)
  if (!metrics.netoPlanta) return { main: 'Sin pesaje', detail: '' }
  const parts = [`${formatBirds(truck.aves?.planta)} aves`]
  if (metrics.netoGranja > 0) parts.push(`merma ${formatPercent(metrics.porcentajeMerma)}`)
  return { main: formatKg(metrics.netoPlanta), detail: parts.join(' · ') }
}

function faenaLabel(truck) {
  return truckStatusKey(truck) === 'faeneado' ? 'Ver faena' : 'Cargar faena'
}

// Una acción principal según el estado del camión; el resto va en el menú "⋯".
function primaryAction(truck) {
  if (truckDteSapPending(truck)) return { label: 'Reintentar envío a SAP', run: goToTruckFaena }
  if (truckStatusKey(truck) !== 'faeneado') return { label: 'Cargar faena', run: goToTruckFaena }
  if (tieneAccesoRemito(truck)) return { label: rotuloRemito(truck), to: rutaRemito(truck) }
  return { label: 'Ver faena', run: goToTruckFaena }
}

function runPrimaryAction(truck) {
  const action = primaryAction(truck)
  if (action.to) router.push(action.to)
  else action.run(truck)
}

function goToTruckEntry(truck) {
  router.push({ name: 'balanza-form1', params: { id: String(truck.id) } })
}

function goToTruckFaena(truck) {
  router.push({ name: 'balanza-form2', params: { id: String(truck.id) } })
}

function tieneAccesoRemito(truck) {
  return truckClassificationKey(truck) === 'blanco' && Boolean(truck.sapDte?.enviadoEn)
}

function rotuloRemito(truck) {
  if (truck.sapRemito?.vinculadoEn) {
    const remito = truck.comercial?.documentos?.remito?.trim()
    return remito ? `Remito · ${remito}` : 'Ver remito'
  }
  return truck.sapRemito?.recepcionConfirmadaEn ? 'Reintentar remito' : 'Generar remito de compra'
}

function rutaRemito(truck) {
  return {
    name: 'balanza-remito',
    params: { id: String(truck.id) },
    query: { desde: dateRange.desde, hasta: dateRange.hasta },
  }
}

function deleteTruck(truck) {
  Dialog.create({
    title: 'Eliminar camión',
    message:
      `¿Eliminar el camión ${truck.vehiculo?.chasis || ''} de ${truck.comercial?.marcaComercial?.nombre || 'esta marca'} del ${truckDate(truck)}?` +
      (truck.sapDte?.enviadoEn
        ? ` El DTE ${truck.sapDte.codigo || ''} ya está en SAP y eliminar el camión no lo anula.`
        : ''),
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: 'Eliminar', color: 'negative' },
    persistent: true,
    focus: 'cancel',
  }).onOk(async () => {
    try {
      await eliminarCamionApi(truck.id)
      const remaining = orderedTrucks.value
        .filter((item) => item.id !== truck.id)
        .map((item, index) =>
          canReorder.value
            ? { ...item, operacion: { ...item.operacion, ordenProduccion: index + 1 } }
            : item,
        )
      trucks.value = remaining
      if (remaining.length && canReorder.value) {
        await ordenarCamiones(
          remaining.map((item) => item.id),
          dateRange.desde,
        )
      }
      showFeedback('Camión eliminado correctamente')
    } catch (error) {
      showFeedback(error.message, 'error')
    }
  })
}

function startTruckDrag(truck, event) {
  if (!canReorder.value) return
  dropTarget.value = null
  draggedTruckId.value = truck.id
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', truck.id)
}

function previewTruckDrop(truck, event) {
  const draggedId = draggedTruckId.value
  if (!canReorder.value || !draggedId || draggedId === truck.id) {
    dropTarget.value = null
    return
  }
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  if (dropTarget.value?.id === truck.id) return

  const rows = orderedTrucks.value
  const from = rows.findIndex((row) => row.id === draggedId)
  const to = rows.findIndex((row) => row.id === truck.id)
  dropTarget.value =
    from < 0 || to < 0 ? null : { id: truck.id, side: from < to ? 'after' : 'before' }
}

function leaveTruckDrop(truck, event) {
  if (dropTarget.value?.id === truck.id && !event.currentTarget.contains(event.relatedTarget)) {
    dropTarget.value = null
  }
}

async function dropTruck(targetTruck) {
  if (!canReorder.value) return endTruckDrag()
  const draggedId = draggedTruckId.value
  endTruckDrag()
  if (!draggedId || draggedId === targetTruck.id) return

  const reorderedTrucks = [...orderedTrucks.value]
  const fromIndex = reorderedTrucks.findIndex((truck) => truck.id === draggedId)
  const toIndex = reorderedTrucks.findIndex((truck) => truck.id === targetTruck.id)
  if (fromIndex < 0 || toIndex < 0) return

  const [draggedTruck] = reorderedTrucks.splice(fromIndex, 1)
  reorderedTrucks.splice(toIndex, 0, draggedTruck)
  const reordered = reorderedTrucks.map((truck, index) => ({
    ...truck,
    operacion: { ...truck.operacion, ordenProduccion: index + 1 },
  }))
  trucks.value = reordered
  try {
    await ordenarCamiones(
      reordered.map((truck) => truck.id),
      dateRange.desde,
    )
  } catch (error) {
    showFeedback(error.message, 'error')
    if (dateRangeValid.value) await loadTrucks()
  }
}

function endTruckDrag() {
  draggedTruckId.value = null
  dropTarget.value = null
}

async function moveTruck(truck, offset) {
  if (!canReorder.value) return
  const reorderedTrucks = [...orderedTrucks.value]
  const fromIndex = reorderedTrucks.findIndex((item) => item.id === truck.id)
  const toIndex = fromIndex + offset
  if (fromIndex < 0 || toIndex < 0 || toIndex >= reorderedTrucks.length) return
  const [movedTruck] = reorderedTrucks.splice(fromIndex, 1)
  reorderedTrucks.splice(toIndex, 0, movedTruck)
  const reordered = reorderedTrucks.map((item, index) => ({
    ...item,
    operacion: { ...item.operacion, ordenProduccion: index + 1 },
  }))
  trucks.value = reordered
  try {
    await ordenarCamiones(
      reordered.map((item) => item.id),
      dateRange.desde,
    )
  } catch (error) {
    showFeedback(error.message, 'error')
    if (dateRangeValid.value) await loadTrucks()
  }
}

function showFeedback(message, type = 'success') {
  feedback.message = message
  feedback.type = type
  window.setTimeout(() => {
    feedback.message = ''
  }, 2800)
}
</script>
