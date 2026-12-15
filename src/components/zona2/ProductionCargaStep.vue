<template>
  <section class="production-output-step">
    <header class="production-mobile-heading">
      <span>02</span>
      <div>
        <h2>Producción por calibre</h2>
        <p>Ingresá los cajones terminados y verificá las aves resultantes.</p>
      </div>
    </header>
    <section class="production-bird-balance">
      <header>
        <strong>Aves disponibles de los DTE seleccionados</strong>
        <span>{{ number(totalAvailableBirds) }} disponibles</span>
      </header>
      <div class="production-bird-balance-list">
        <div v-for="truck in activeTrucks" :key="truck.id" class="production-bird-balance-row">
          <span>
            <strong>{{ truck.vehiculo?.chasis || `Camión ${truck.id}` }}</strong>
            <small
              >DTE {{ truck.comercial?.documentos?.dte || '-' }} ·
              {{ truck.comercial?.marcaComercial?.nombre || 'Sin marca' }}</small
            >
          </span>
          <span>
            {{ number(remainingBirds(truck)) }} aves disponibles
            <small v-if="consumedBirds(truck)"
              >{{ number(consumedBirds(truck)) }} usadas en esta producción</small
            >
          </span>
        </div>
      </div>
      <p>
        Sobrantes disponibles del día: <strong>{{ number(surplusAvailable) }} aves</strong>
        <SurplusDetails :details="surplusDetails" />
      </p>
      <p v-if="surplusNeeded > 0" role="status">
        {{ production.productionConfirmedAt ? 'Sobrantes utilizados' : 'Sobrantes a utilizar' }}:
        <strong>{{ number(surplusNeeded) }} aves</strong>.
      </p>
      <p v-if="production.productionConfirmedAt && production.surplusAdded > 0">
        Sobrantes generados: <strong>{{ number(production.surplusAdded) }} aves</strong>.
      </p>
    </section>
    <div class="output-tables-grid">
      <section v-for="group in outputGroups" :key="group.brand" class="output-table-group">
        <div class="output-table-group-title">{{ group.brand || 'Cajas normales' }}</div>
        <div class="output-table">
          <div class="output-table-head">
            <span>Cajones</span><span>Producción</span><span>Aves</span>
          </div>
          <div
            v-for="output in group.outputs"
            :key="output.article || output.caliber"
            class="output-table-row"
          >
            <div class="output-quantity-cell">
              <NonNegativeInput
                :model-value="output.boxes"
                class="output-quantity-input"
                outlined
                dense
                :readonly="locked"
                :aria-label="`Cajas normales, calibre ${output.caliber}`"
                @update:model-value="
                  $emit('updateOutputBoxes', output.article || output.caliber, $event)
                "
              />
            </div>
            <div class="output-calculation closure-output-product">
              <span>{{ output.name || `Calibre ${output.caliber}` }}</span>
              <small>
                <template v-if="output.article">Código {{ output.article }} · </template
                >{{ number(output.boxes) }} {{ output.unit || 'unidades' }}
              </small>
            </div>
            <div :class="['output-birds-cell', { adjusted: hasManualOutputBirds(output) }]">
              <NonNegativeInput
                :model-value="birdsValue('normal', output)"
                class="output-birds-input"
                outlined
                dense
                :readonly="locked"
                :error="hasBirdsDraft('normal', output)"
                :error-message="birdsDraftMessage(output)"
                :aria-label="`Aves, calibre ${output.caliber}`"
                @update:model-value="updateBirds('normal', output, $event)"
                @blur="discardBirdsDraft('normal', output)"
              />
              <div class="output-birds-meta">
                <span class="output-birds-status">
                  {{
                    hasManualOutputBirds(output)
                      ? 'Manual'
                      : `Automático · ${output.caliber} x ${number(output.boxes)}`
                  }}
                </span>
                <button
                  v-if="
                    hasManualOutputBirds(output) &&
                    !locked &&
                    output.unit === 'CAJAS' &&
                    /^\d+$/.test(output.caliber)
                  "
                  class="output-recalculate-button"
                  type="button"
                  title="Volver al cálculo por calibre y cajones"
                  @click="$emit('resetOutputBirds', 'normal', output.article || output.caliber)"
                >
                  <RotateCcw :size="13" /> Usar cálculo
                </button>
              </div>
            </div>
          </div>
          <div class="output-table-row output-table-row--total">
            <span>Total</span><strong>{{ number(totalBoxes(group.outputs)) }} cajones</strong
            ><strong>{{ number(totalOutputBirds(group.outputs)) }} aves</strong>
          </div>
        </div>
      </section>

      <section v-if="!production.approvedCalibers" class="output-table-group">
        <div class="output-table-group-title" aria-label="Listado de cajas B por calibre">
          Cajas B
        </div>
        <div class="output-table output-table--b">
          <div class="output-table-head">
            <span>Cajones</span><span>Producción</span><span>Aves</span>
          </div>
          <div v-for="output in bOutputs" :key="output.caliber" class="output-table-row">
            <div class="output-quantity-cell">
              <NonNegativeInput
                :model-value="output.boxes"
                class="output-quantity-input"
                outlined
                dense
                :readonly="locked"
                :aria-label="`Cajas B, calibre ${output.caliber}`"
                @update:model-value="$emit('updateOutputBBoxes', output.caliber, $event)"
              />
            </div>
            <div class="output-calculation">
              {{ number(output.boxes) }} cajones de calibre {{ output.caliber }}
            </div>
            <div :class="['output-birds-cell', { adjusted: hasManualOutputBirds(output) }]">
              <NonNegativeInput
                :model-value="birdsValue('b', output)"
                class="output-birds-input"
                outlined
                dense
                :readonly="locked"
                :error="hasBirdsDraft('b', output)"
                :error-message="birdsDraftMessage(output)"
                :aria-label="`Aves B, calibre ${output.caliber}`"
                @update:model-value="updateBirds('b', output, $event)"
                @blur="discardBirdsDraft('b', output)"
              />
              <div class="output-birds-meta">
                <span class="output-birds-status">
                  {{
                    hasManualOutputBirds(output)
                      ? 'Manual'
                      : `Automático · ${output.caliber} x ${number(output.boxes)}`
                  }}
                </span>
                <button
                  v-if="hasManualOutputBirds(output) && !locked"
                  class="output-recalculate-button"
                  type="button"
                  title="Volver al cálculo por calibre y cajones"
                  @click="$emit('resetOutputBirds', 'b', output.caliber)"
                >
                  <RotateCcw :size="13" /> Usar cálculo
                </button>
              </div>
            </div>
          </div>
          <div class="output-table-row output-table-row--total">
            <span>Total</span><strong>{{ number(totalBoxes(bOutputs)) }} cajones</strong
            ><strong>{{ number(totalOutputBirds(bOutputs)) }} aves</strong>
          </div>
        </div>
      </section>

      <section v-if="!production.approvedCalibers" class="output-table-group">
        <div
          class="output-table-group-title"
          aria-label="Listado de cajas B de pollo trozado por calibre"
        >
          Cajas B · Pollo trozado
        </div>
        <div class="output-table output-table--b">
          <div class="output-table-head">
            <span>Cajones</span><span>Producción</span><span>Aves</span>
          </div>
          <div v-for="output in bTrozadoOutputs" :key="output.caliber" class="output-table-row">
            <div class="output-quantity-cell">
              <NonNegativeInput
                :model-value="output.boxes"
                class="output-quantity-input"
                outlined
                dense
                :readonly="locked"
                :aria-label="`Cajas B de pollo trozado, calibre ${output.caliber}`"
                @update:model-value="$emit('updateOutputBTrozadoBoxes', output.caliber, $event)"
              />
            </div>
            <div class="output-calculation">
              {{ number(output.boxes) }} cajones de calibre {{ output.caliber }}
            </div>
            <div :class="['output-birds-cell', { adjusted: hasManualOutputBirds(output) }]">
              <NonNegativeInput
                :model-value="birdsValue('bTrozado', output)"
                class="output-birds-input"
                outlined
                dense
                :readonly="locked"
                :error="hasBirdsDraft('bTrozado', output)"
                :error-message="birdsDraftMessage(output)"
                :aria-label="`Aves B de pollo trozado, calibre ${output.caliber}`"
                @update:model-value="updateBirds('bTrozado', output, $event)"
                @blur="discardBirdsDraft('bTrozado', output)"
              />
              <div class="output-birds-meta">
                <span class="output-birds-status">
                  {{
                    hasManualOutputBirds(output)
                      ? 'Manual'
                      : `Automático · ${output.caliber} x ${number(output.boxes)}`
                  }}
                </span>
                <button
                  v-if="hasManualOutputBirds(output) && !locked"
                  class="output-recalculate-button"
                  type="button"
                  title="Volver al cálculo por calibre y cajones"
                  @click="$emit('resetOutputBirds', 'bTrozado', output.caliber)"
                >
                  <RotateCcw :size="13" /> Usar cálculo
                </button>
              </div>
            </div>
          </div>
          <div class="output-table-row output-table-row--total">
            <span>Total</span><strong>{{ number(totalBoxes(bTrozadoOutputs)) }} cajones</strong
            ><strong>{{ number(totalOutputBirds(bTrozadoOutputs)) }} aves</strong>
          </div>
        </div>
      </section>

      <section class="output-table-group">
        <div class="output-table-group-title">Resumen de producción</div>
        <aside class="output-production-summary">
          <div class="output-summary-metrics">
            <div>
              <span>Cajones totales</span><strong>{{ number(totalOutputBoxes) }}</strong>
            </div>
            <div>
              <span>Aves totales</span><strong>{{ number(totalBirds) }}</strong>
            </div>
            <div>
              <span>Kilos totales</span><strong>{{ number(totalKilos) }} kg</strong>
            </div>
            <div>
              <span>Muertos</span><strong>{{ number(yieldSummary.muertos) }} aves</strong>
            </div>
            <div>
              <span>Decomisos</span><strong>{{ number(yieldSummary.decomisos) }} aves</strong>
            </div>
          </div>
          <div class="output-yield-head">
            <span></span><span>Camión</span><span>Faena</span><span>Rinde</span>
          </div>
          <div class="output-yield-row">
            <span>Total granja</span><strong>{{ number(yieldSummary.netoGranja) }} kg</strong
            ><strong>{{ number(totalKilos) }} kg</strong
            ><strong>{{ percentage(yieldSummary.rindeGranja) }}</strong>
          </div>
          <div class="output-yield-row">
            <span>Total planta</span><strong>{{ number(yieldSummary.netoPlanta) }} kg</strong
            ><strong>{{ number(totalKilos) }} kg</strong
            ><strong>{{ percentage(yieldSummary.rindePlanta) }}</strong>
          </div>
        </aside>
      </section>
    </div>

    <div v-if="!locked || busy" class="production-stage-actions">
      <p v-if="exceedsAvailable" class="text-negative" role="alert">
        La cantidad producida supera las aves disponibles de los DTE y los sobrantes del día.
      </p>
      <button
        class="primary-action"
        type="button"
        :disabled="busy || exceedsAvailable"
        @click="$emit('confirmOutput')"
      >
        {{ busy ? 'Confirmando…' : 'Confirmar producción' }} <ArrowRight :size="17" />
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed, reactive } from 'vue'
import SurplusDetails from './SurplusDetails.vue'
import { Notify } from 'quasar'
import NonNegativeInput from '@/components/NonNegativeInput.vue'
import { ArrowRight, RotateCcw } from '@lucide/vue'
import {
  DEFAULT_CALIBERS,
  hasManualOutputBirds,
  KILOS_POR_CAJA_RENDE,
  outputBirds,
  totalOutputBirds,
  truckAvailableBirds,
} from '@/utils/production'

const emit = defineEmits([
  'confirmOutput',
  'resetOutputBirds',
  'updateOutputBBoxes',
  'updateOutputBTrozadoBoxes',
  'updateOutputBirds',
  'updateOutputBoxes',
])
const props = defineProps({
  surplusAvailable: { type: Number, default: 0 },
  surplusDetails: { type: Array, default: () => [] },
  production: { type: Object, required: true },
  activeTrucks: { type: Array, default: () => [] },
  busy: { type: Boolean, required: true },
  number: { type: Function, required: true },
  percentage: { type: Function, required: true },
  totalBoxes: { type: Function, required: true },
  yieldSummary: { type: Object, required: true },
})

// Al editar las aves de un calibre numérico se convierten a cajones (aves ÷ calibre).
// Si no son múltiplo del calibre se marca el error y no se cambia nada.
const birdsDrafts = reactive({})
const boxEvents = {
  normal: 'updateOutputBoxes',
  b: 'updateOutputBBoxes',
  bTrozado: 'updateOutputBTrozadoBoxes',
}

const outputId = (type, output) =>
  type === 'normal' ? output.article || output.caliber : output.caliber
const birdsKey = (type, output) => `${type}:${outputId(type, output)}`
const convertibleCaliber = (output) =>
  /^\d+$/.test(String(output.caliber)) &&
  Number(output.caliber) > 0 &&
  (output.unit === undefined || output.unit === 'CAJAS')

function birdsValue(type, output) {
  const key = birdsKey(type, output)
  return key in birdsDrafts ? birdsDrafts[key] : outputBirds(output)
}

function hasBirdsDraft(type, output) {
  return birdsKey(type, output) in birdsDrafts
}

function birdsDraftMessage(output) {
  return `Ingresá un múltiplo de ${output.caliber}`
}

function updateBirds(type, output, value) {
  if (!convertibleCaliber(output)) {
    emit('updateOutputBirds', type, outputId(type, output), value)
    return
  }
  const caliber = Number(output.caliber)
  const key = birdsKey(type, output)
  if (value % caliber !== 0) {
    birdsDrafts[key] = value
    return
  }
  delete birdsDrafts[key]
  if (hasManualOutputBirds(output)) emit('resetOutputBirds', type, outputId(type, output))
  emit(boxEvents[type], outputId(type, output), value / caliber)
}

function discardBirdsDraft(type, output) {
  const key = birdsKey(type, output)
  if (!(key in birdsDrafts)) return
  delete birdsDrafts[key]
  Notify.create({
    type: 'warning',
    message: `Las aves deben ser múltiplo del calibre (${output.caliber}). Se mantuvo el valor anterior.`,
  })
}

const outputGroups = computed(() => {
  const groups = new Map()
  for (const output of props.production.normalOutputs) {
    if (!groups.has('normal')) groups.set('normal', { brand: '', outputs: [] })
    groups.get('normal').outputs.push(output)
  }
  return [...groups.values()]
})
const totalAvailableBirds = computed(() =>
  props.activeTrucks.reduce((total, truck) => total + remainingBirds(truck), 0),
)

function consumedBirds(truck) {
  const entry = props.production.entries?.find(
    ({ truckId }) => String(truckId) === String(truck.id),
  )
  return Number(entry?.consumedBirds || 0)
}
function remainingBirds(truck) {
  const entry = props.production.entries?.find(
    ({ truckId }) => String(truckId) === String(truck.id),
  )
  return Math.max(
    0,
    Number(truck.saldoDisponible ?? truckAvailableBirds(truck)) -
      consumedBirds(truck) -
      Number(entry?.transferredBirds || 0),
  )
}
const exceedsAvailable = computed(
  () =>
    totalOutputBirds(props.production.normalOutputs) +
      totalOutputBirds(bOutputs.value) +
      totalOutputBirds(bTrozadoOutputs.value) >
    totalAvailableBirds.value + props.surplusAvailable,
)
const surplusNeeded = computed(() => {
  if (props.production.productionConfirmedAt) return Number(props.production.surplusUsed || 0)

  return Math.max(
    0,
    totalOutputBirds(props.production.normalOutputs) +
      totalOutputBirds(bOutputs.value) +
      totalOutputBirds(bTrozadoOutputs.value) -
      totalAvailableBirds.value,
  )
})

const locked = computed(
  () =>
    props.busy ||
    props.production.status === 'completed' ||
    Boolean(props.production.sapOrders?.length),
)

const bOutputs = computed(() =>
  props.production.bOutputs?.length
    ? props.production.bOutputs
    : DEFAULT_CALIBERS.map((caliber) => ({ caliber, boxes: 0 })),
)

const bTrozadoOutputs = computed(() =>
  props.production.bTrozadoOutputs?.length
    ? props.production.bTrozadoOutputs
    : DEFAULT_CALIBERS.map((caliber) => ({ caliber, boxes: 0 })),
)

const totalOutputBoxes = computed(
  () =>
    props.totalBoxes(props.production.normalOutputs) +
    props.totalBoxes(bOutputs.value) +
    props.totalBoxes(bTrozadoOutputs.value),
)
const totalBirds = computed(
  () =>
    totalOutputBirds(props.production.normalOutputs) +
    totalOutputBirds(bOutputs.value) +
    totalOutputBirds(bTrozadoOutputs.value),
)
const totalKilos = computed(() => totalOutputBoxes.value * KILOS_POR_CAJA_RENDE)
</script>
