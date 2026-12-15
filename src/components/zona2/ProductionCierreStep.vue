<template>
  <section class="production-closure-step">
    <header class="production-mobile-heading">
      <span>03</span>
      <div>
        <h2>Cierre de producción</h2>
        <p>Verifica el resumen e identifica el lote terminado.</p>
      </div>
    </header>

    <div class="closure-grid">
      <div class="closure-results">
        <div class="closure-output-tables">
          <div class="output-table closure-output-table">
            <div class="output-table-head">
              <span>Cajones</span><span>Producción</span><span>Aves</span>
            </div>
            <section class="output-table-group">
              <div class="closure-output-section-title">Cajas normales</div>
              <div
                v-for="output in producedOutputs"
                :key="output.article || output.caliber"
                class="output-table-row"
              >
                <strong class="closure-output-quantity">{{ number(output.boxes) }}</strong>
                <div class="output-calculation closure-output-product">
                  <span>{{ output.name || `Calibre ${output.caliber}` }}</span>
                  <small v-if="output.article || output.name">
                    <template v-if="output.name">Calibre {{ output.caliber }}</template>
                    <template v-if="output.name && output.article"> · </template>
                    <template v-if="output.article">Código {{ output.article }}</template>
                  </small>
                </div>
                <strong class="closure-output-birds">{{ number(outputBirds(output)) }} aves</strong>
              </div>
              <div
                v-if="producedOutputsB.length || producedOutputsBTrozado.length"
                class="output-table-row output-table-row--total"
              >
                <span>Total</span><strong>{{ number(totalBoxes(producedOutputs)) }} cajones</strong
                ><strong>{{ number(totalOutputBirds(producedOutputs)) }} aves</strong>
              </div>
            </section>

            <section v-if="producedOutputsB.length" class="output-table-group">
              <div class="closure-output-section-title">Cajas B</div>
              <div
                v-for="output in producedOutputsB"
                :key="output.caliber"
                class="output-table-row"
              >
                <strong class="closure-output-quantity">{{ number(output.boxes) }}</strong>
                <div class="output-calculation">
                  {{ number(output.boxes) }} cajones de calibre B {{ output.caliber }}
                </div>
                <strong class="closure-output-birds">{{ number(outputBirds(output)) }} aves</strong>
              </div>
              <div class="output-table-row output-table-row--total">
                <span>Total</span
                ><strong>{{ number(totalBoxes(production.bOutputs)) }} cajones</strong
                ><strong>{{ number(totalOutputBirds(production.bOutputs)) }} aves</strong>
              </div>
            </section>

            <section v-if="producedOutputsBTrozado.length" class="output-table-group">
              <div class="closure-output-section-title">Cajas B · Pollo trozado</div>
              <div
                v-for="output in producedOutputsBTrozado"
                :key="output.caliber"
                class="output-table-row"
              >
                <strong class="closure-output-quantity">{{ number(output.boxes) }}</strong>
                <div class="output-calculation">
                  {{ number(output.boxes) }} cajones de calibre B {{ output.caliber }}
                </div>
                <strong class="closure-output-birds">{{ number(outputBirds(output)) }} aves</strong>
              </div>
              <div class="output-table-row output-table-row--total">
                <span>Total</span
                ><strong>{{ number(totalBoxes(production.bTrozadoOutputs)) }} cajones</strong
                ><strong>{{ number(totalOutputBirds(production.bTrozadoOutputs)) }} aves</strong>
              </div>
            </section>
            <div class="output-table-row output-table-row--grand-total">
              <span>Total producción</span>
              <strong>
                {{
                  number(
                    totalBoxes([
                      ...producedOutputs,
                      ...production.bOutputs,
                      ...production.bTrozadoOutputs,
                    ]),
                  )
                }}
                cajones
              </strong>
              <strong>
                {{
                  number(
                    totalOutputBirds([
                      ...producedOutputs,
                      ...production.bOutputs,
                      ...production.bTrozadoOutputs,
                    ]),
                  )
                }}
                aves
              </strong>
            </div>
          </div>
        </div>

        <div class="closure-summary">
          <section class="closure-summary-section">
            <h3>Entrada</h3>
            <div class="closure-summary-row">
              <span>Muertos</span><strong>{{ number(activeTotals.deaths) }}</strong>
            </div>
            <div class="closure-summary-row">
              <span>Decomisos</span><strong>{{ number(activeTotals.confiscations) }}</strong>
            </div>
          </section>
          <section class="closure-summary-section">
            <h3>Rinde</h3>
            <div class="closure-summary-row">
              <span>Kg totales</span><strong>{{ number(yieldSummary.faenaKg) }} kg</strong>
            </div>
            <div class="closure-summary-row">
              <span>Neto granja</span><strong>{{ number(yieldSummary.netoGranja) }} kg</strong>
            </div>
            <div class="closure-summary-row closure-summary-row--total">
              <span>Rinde granja</span><strong>{{ percentage(yieldSummary.rindeGranja) }}</strong>
            </div>
            <div class="closure-summary-row">
              <span>Neto planta</span><strong>{{ number(yieldSummary.netoPlanta) }} kg</strong>
            </div>
            <div class="closure-summary-row closure-summary-row--total">
              <span>Rinde planta</span><strong>{{ percentage(yieldSummary.rindePlanta) }}</strong>
            </div>
          </section>
        </div>
      </div>
      <div class="finished-data">
        <h3>Identificación del lote</h3>
        <q-input
          :model-value="production.finished.lot"
          class="closure-input"
          outlined
          dense
          label="Lote"
          :readonly="sendingSapOrder || production.status === 'completed'"
          @update:model-value="$emit('updateFinished', 'lot', $event)"
        />
        <DateInput
          :model-value="production.finished.manufactureDate"
          label="Fabricación"
          :readonly="!canEditDates || sendingSapOrder || production.status === 'completed'"
          @update:model-value="$emit('updateFinished', 'manufactureDate', $event)"
        />
        <DateInput
          :model-value="production.finished.expirationDate"
          label="Vencimiento"
          :readonly="!canEditDates || sendingSapOrder || production.status === 'completed'"
          @update:model-value="$emit('updateFinished', 'expirationDate', $event)"
        />

        <div class="stock-callout">
          <PackageCheck :size="22" />
          <div>
            <strong>{{ statusText }}</strong>
            <template v-if="hasSapReceipts">
              <span v-for="order in production.sapOrders" :key="order.docEntry">
                Orden SAP {{ order.docNum }} · {{ number(order.quantity) }} aves
                <template v-if="order.issueDocNum"> · Emisión {{ order.issueDocNum }}</template>
                <template v-if="order.receiptDocNum"> · Recibo {{ order.receiptDocNum }}</template>
                <template v-if="order.closedAt"> · Cerrada en SAP</template>
              </span>
            </template>
          </div>
        </div>
      </div>
    </div>

    <div class="production-stage-actions">
      <button
        class="primary-action"
        type="button"
        :disabled="sendingSapOrder || finished"
        @click="$emit('closeProduction')"
      >
        <PackageCheck :size="17" />
        {{ actionText }}
      </button>
    </div>
  </section>
</template>

<script setup>
import DateInput from '@/components/DateInput.vue'
import { PackageCheck } from '@lucide/vue'
import { computed } from 'vue'
import { outputBirds, totalOutputBirds } from '@/utils/production'

defineEmits(['closeProduction', 'updateFinished'])
const props = defineProps({
  canEditDates: Boolean,
  production: { type: Object, required: true },
  activeTrucks: { type: Array, required: true },
  activeTotals: { type: Object, required: true },
  producedOutputs: { type: Array, required: true },
  producedOutputsB: { type: Array, required: true },
  producedOutputsBTrozado: { type: Array, required: true },
  hasSapReceipts: { type: Boolean, required: true },
  sendingSapOrder: { type: Boolean, required: true },
  yieldSummary: { type: Object, required: true },
  number: { type: Function, required: true },
  percentage: { type: Function, required: true },
  totalBoxes: { type: Function, required: true },
})

const sapClosed = computed(() =>
  Boolean(
    props.production.sapOrders?.length &&
    props.production.sapOrders.every(({ closedAt }) => closedAt),
  ),
)
const finished = computed(() =>
  props.hasSapReceipts ? sapClosed.value : props.production.status === 'completed',
)
const statusText = computed(() => {
  if (finished.value) return 'Producción cerrada'
  if (props.hasSapReceipts && props.production.status === 'completed')
    return 'Cierre pendiente en SAP'
  return props.hasSapReceipts ? 'Cierre de producción en SAP' : 'Cierre en MarkApp'
})
const actionText = computed(() => {
  if (props.sendingSapOrder) return 'Procesando cierre…'
  if (finished.value) return 'Producción cerrada'
  if (!props.hasSapReceipts) return 'Cerrar producción'
  return props.production.status === 'completed'
    ? 'Reintentar cierre en SAP'
    : 'Cerrar producción en SAP'
})
</script>
