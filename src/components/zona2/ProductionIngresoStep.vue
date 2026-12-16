<template>
  <section class="production-entry-step">
    <header class="production-mobile-heading">
      <span>01</span>
      <div>
        <h2>Materia prima</h2>
      </div>
    </header>
    <p v-if="!selectionLocked" class="q-mb-sm">
      Seleccioná los camiones que vas a usar en esta producción.
    </p>
    <p class="q-mb-sm">
      Sobrantes disponibles del día: <strong>{{ number(surplusAvailable) }} aves</strong>
      <SurplusDetails :details="surplusDetails" />
    </p>
    <div class="raw-material-compact">
      <div class="raw-material-table">
        <div class="raw-material-table-head">
          <span>Orden</span><span>Camión</span><span>Vía</span><span>Estado</span><span>Lote</span
          ><span>Aves origen</span><span>Aves planta</span><span>Neto granja</span
          ><span>Neto planta</span><span>Merma</span><span>Muertos</span><span>Decomisos</span
          ><span>Disponibles</span>
        </div>
        <template v-for="truck in activeTrucks" :key="truck.id">
          <div
            :class="[
              'raw-material-table-row',
              { 'raw-material-table-row--active': isTruckActionOpen(truck) },
            ]"
            @click="canEditTrucks && !readonly && !truck.origenSap && toggleTruckActions(truck)"
          >
            <span data-label="Orden">{{ truckUseOrder(truck.id) }}</span>
            <div class="truck-cell">
              <span v-if="selectionLocked" class="truck-avatar"><Truck :size="17" /></span>
              <q-checkbox
                v-else
                v-model="selectedIds"
                :val="truck.id"
                :disable="confirming"
                :aria-label="`Usar camión ${truck.vehiculo?.chasis || truckUseOrder(truck.id)}`"
                dense
                @click.stop
              />
              <strong>{{ truck.vehiculo?.chasis || 'Sin patente' }}</strong>
              <small>DTE {{ truck.comercial?.documentos?.dte || '-' }}</small>
              <small v-if="truck.comercial?.marcaComercial?.nombre">{{
                truck.comercial.marcaComercial.nombre
              }}</small>
            </div>
            <span data-label="Vía" :class="['status-pill', truckClassificationClass(truck)]">
              {{ truckClassificationLabel(truck) }}
            </span>
            <div data-label="Estado" class="column items-start">
              <span :class="['status-pill', truckStatusClass(truck)]">{{
                truckStatusLabel(truck)
              }}</span>
              <small
                v-if="estadoSap[truck.id]"
                :title="estadoSap[truck.id].message"
                :class="estadoSap[truck.id].status === 'verificado' ? 'text-positive' : ''"
              >
                {{ etiquetasSap[estadoSap[truck.id].status] }}
                <template v-if="estadoSap[truck.id].docNum">
                  · {{ estadoSap[truck.id].docNum }}</template
                >
              </small>
              <small v-else-if="truck.origenSap && truck.sapRemito?.docNum">
                Remito SAP · {{ truck.sapRemito.docNum }}
              </small>
            </div>
            <div data-label="Lote" class="column items-start">
              <span>{{
                estadoSap[truck.id]?.lot ||
                truck.sapDte?.loteInterno ||
                truck.comercial?.loteSenasa ||
                '-'
              }}</span>
              <small v-if="truck.sapDte?.loteInterno && truck.comercial?.loteSenasa">
                SENASA {{ truck.comercial.loteSenasa }}
              </small>
            </div>
            <span data-label="Aves origen">{{ number(truck.aves?.origen) }}</span>
            <span data-label="Aves planta">{{ number(birdsFor(truck)) }}</span>
            <span data-label="Neto granja">{{ kg(metricsFor(truck).netoGranja) }}</span>
            <span data-label="Neto planta">{{ kg(metricsFor(truck).netoPlanta) }}</span>
            <span data-label="Merma">{{ kg(metricsFor(truck).diferenciaNetaGranjaPlanta) }}</span>
            <span data-label="Muertos">{{ number(truck.faena?.novedades?.muertas) }}</span>
            <span data-label="Decomisos">{{ number(confiscationsFor(truck)) }}</span>
            <strong data-label="Disponibles" class="available">{{
              number(availableForTruck(truck))
            }}</strong>
          </div>
          <div
            v-if="canEditTrucks && !readonly && isTruckActionOpen(truck)"
            class="raw-material-action-row"
          >
            <div class="truck-inline-actions">
              <span>¿Qué querés hacer con este camión?</span>
              <button type="button" @click.stop="editTruck(truck, 1)">
                <Pencil :size="16" /> Modificar ingreso
              </button>
              <button type="button" @click.stop="editTruck(truck, 2)">
                <ClipboardCheck :size="16" /> Cargar faena
              </button>
              <button
                v-if="truckClassificationKey(truck) === 'blanco' && truck.sapDte?.enviadoEn"
                type="button"
                @click.stop="editTruck(truck, 'remito')"
              >
                <FileText :size="16" /> Remito de compra
              </button>
              <small v-if="estadoSap[truck.id]?.message">{{ estadoSap[truck.id].message }}</small>
            </div>
          </div>
        </template>
        <div class="raw-material-table-row raw-material-table-row--total">
          <span></span>
          <strong>{{ selectionLocked ? 'Totales' : 'Total seleccionado' }}</strong>
          <span></span><span></span><span></span>
          <strong>{{ number(tableTotals.originBirds) }}</strong>
          <strong>{{ number(tableTotals.plantBirds) }}</strong>
          <strong>{{ kg(tableTotals.farmNetKg) }}</strong>
          <strong>{{ kg(tableTotals.plantNetKg) }}</strong>
          <strong>{{ kg(tableTotals.lossKg) }}</strong>
          <strong>{{ number(tableTotals.deaths) }}</strong>
          <strong>{{ number(tableTotals.confiscations) }}</strong>
          <strong class="available">{{ number(tableTotals.available) }}</strong>
        </div>
      </div>
      <dl class="production-entry-total">
        <div>
          <dt>{{ selectionLocked ? 'Camiones' : 'Seleccionados' }}</dt>
          <dd>{{ selectedTrucks.length }}</dd>
        </div>
        <div>
          <dt>Aves</dt>
          <dd>{{ number(tableTotals.plantBirds) }}</dd>
        </div>
        <div>
          <dt>Muertes + decomisos</dt>
          <dd>{{ number(tableTotals.deaths + tableTotals.confiscations) }}</dd>
        </div>
        <div class="available">
          <dt>Disponibles</dt>
          <dd>{{ number(tableTotals.available) }}</dd>
        </div>
      </dl>
    </div>
    <p v-if="errorSap" class="text-negative q-mt-sm" role="alert">{{ errorSap }}</p>
    <div class="production-stage-actions">
      <button
        v-if="productionId"
        class="secondary-action"
        type="button"
        :disabled="consultandoSap"
        @click="consultarRecepciones"
      >
        {{ consultandoSap ? 'Consultando SAP…' : 'Verificar remitos en SAP' }}
      </button>
      <button
        v-if="!readonly"
        class="primary-action"
        type="button"
        :disabled="confirming || !selectedTrucks.length"
        @click="
          $emit(
            'confirm',
            selectedTrucks.map(({ id }) => id),
          )
        "
      >
        {{ confirming ? 'Confirmando…' : 'Continuar' }} <ArrowRight :size="17" />
      </button>
    </div>
  </section>
</template>

<script setup>
import { ArrowRight, ClipboardCheck, FileText, Pencil, Truck } from '@lucide/vue'
import SurplusDetails from './SurplusDetails.vue'
import { computed, onScopeDispose, ref, watch } from 'vue'
import { verificarIngresoSap } from '@/api/producciones'
import {
  truckClassificationClass,
  truckClassificationKey,
  truckClassificationLabel,
  truckStatusClass,
  truckStatusLabel,
} from '@/utils/balanza'
import { calculateTruckMetrics, formatKg } from '@/utils/truckCalculations'

const emit = defineEmits(['confirm', 'edit-truck'])
const expandedTruckId = ref('')
const props = defineProps({
  surplusAvailable: { type: Number, default: 0 },
  surplusDetails: { type: Array, default: () => [] },
  productionId: { type: String, required: true },
  activeTrucks: { type: Array, required: true },
  readonly: { type: Boolean, default: false },
  canEditTrucks: { type: Boolean, default: false },
  selectionLocked: { type: Boolean, default: false },
  confirming: { type: Boolean, default: false },
  number: { type: Function, required: true },
  birdsFor: { type: Function, required: true },
  confiscationsFor: { type: Function, required: true },
  availableForTruck: { type: Function, required: true },
  truckUseOrder: { type: Function, required: true },
})
const estadoSap = ref({})
const selectedIds = ref([])
const selectedTrucks = computed(() =>
  props.selectionLocked
    ? props.activeTrucks
    : props.activeTrucks.filter(({ id }) => selectedIds.value.includes(id)),
)
watch(
  () => props.activeTrucks,
  (trucks) => {
    const ids = trucks.map(({ id }) => id)
    selectedIds.value = ids.length === 1 ? ids : selectedIds.value.filter((id) => ids.includes(id))
  },
  { immediate: true },
)
const consultandoSap = ref(false)
const errorSap = ref('')
let consulta
const etiquetasSap = {
  via_2: 'Vía 2',
  dte_pendiente: 'DTE pendiente',
  remito_pendiente: 'Remito pendiente',
  inconsistente: 'Revisar en SAP',
  verificado: 'Remito verificado',
  no_disponible: 'Sin verificar',
}

async function consultarRecepciones() {
  consulta?.abort()
  const actual = new AbortController()
  consulta = actual
  errorSap.value = ''
  consultandoSap.value = true
  try {
    const resultado = await verificarIngresoSap(props.productionId, actual.signal)
    if (!actual.signal.aborted) {
      estadoSap.value = Object.fromEntries(resultado.map((item) => [item.truckId, item]))
    }
  } catch (error) {
    if (!actual.signal.aborted) {
      estadoSap.value = {}
      errorSap.value = error.message
    }
  } finally {
    if (!actual.signal.aborted) consultandoSap.value = false
  }
}

watch(
  () => props.productionId,
  () => {
    consulta?.abort()
    estadoSap.value = {}
    errorSap.value = ''
    consultandoSap.value = false
  },
)
onScopeDispose(() => consulta?.abort())

const tableTotals = computed(() =>
  selectedTrucks.value.reduce(
    (totals, truck) => {
      const metrics = metricsFor(truck)
      totals.originBirds += Number(truck.aves?.origen || 0)
      totals.plantBirds += Number(props.birdsFor(truck) || 0)
      totals.farmNetKg += metrics.netoGranja
      totals.plantNetKg += metrics.netoPlanta
      totals.lossKg += metrics.diferenciaNetaGranjaPlanta
      totals.deaths += Number(truck.faena?.novedades?.muertas || 0)
      totals.confiscations += Number(props.confiscationsFor(truck) || 0)
      totals.available += Number(props.availableForTruck(truck) || 0)
      return totals
    },
    {
      originBirds: 0,
      plantBirds: 0,
      farmNetKg: 0,
      plantNetKg: 0,
      lossKg: 0,
      deaths: 0,
      confiscations: 0,
      available: 0,
    },
  ),
)

function editTruck(truck, step) {
  expandedTruckId.value = ''
  emit('edit-truck', { truck, step })
}

function toggleTruckActions(truck) {
  const truckId = String(truck.id)
  expandedTruckId.value = expandedTruckId.value === truckId ? '' : truckId
}

function isTruckActionOpen(truck) {
  return expandedTruckId.value === String(truck.id)
}

function metricsFor(truck) {
  return calculateTruckMetrics(truck)
}

function kg(value) {
  return formatKg(value)
}
</script>
