<template>
  <q-dialog :model-value="true" :persistent="processing" @hide="$emit('close')">
    <q-card class="q-pa-sm production-sap-receipt-dialog">
      <q-card-section>
        <div class="text-h6">Recibo de producción SAP</div>
        <div v-if="receipt" class="text-caption">Orden {{ receipt.order }}</div>
      </q-card-section>
      <q-card-section v-if="loading" class="row items-center q-gutter-sm" role="status">
        <q-spinner /> <span>Consultando artículos de la orden…</span>
      </q-card-section>
      <q-form v-else @submit="save">
        <q-card-section class="q-gutter-sm">
          <p v-if="error" class="text-negative" role="alert">{{ error }}</p>
          <p v-if="receipt?.reconcileOnly">
            Se verificará el recibo guardado y se completará el cierre de la orden.
          </p>
          <template v-else-if="receipt">
            <p>
              Ingresá la cantidad real de cada artículo en su unidad de SAP. Usá cero cuando no
              corresponda recibirlo.
            </p>
            <div v-for="line in receipt.lines" :key="line.line" class="q-pb-xs">
              <strong>{{ line.name || line.article }}</strong>
              <div class="text-caption">
                {{ line.article }} · Planificado: {{ line.planned }}
                {{ line.unit }}
              </div>
              <q-input
                v-model="line.warehouse"
                dense
                outlined
                required
                maxlength="8"
                label="Almacén de destino"
                :disable="processing"
              />
              <q-input
                v-model="line.quantity"
                type="number"
                min="0"
                step="any"
                dense
                outlined
                required
                :label="line.unit ? `Cantidad real (${line.unit})` : 'Cantidad real'"
                :disable="processing"
              />
            </div>
          </template>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Volver" :disable="processing" />
          <q-btn v-if="!receipt" flat no-caps label="Reintentar" @click="load" />
          <q-btn
            v-else-if="error"
            flat
            no-caps
            label="Actualizar estado"
            :disable="processing"
            @click="load"
          />
          <q-btn
            v-else
            type="submit"
            color="primary"
            no-caps
            :label="receipt.reconcileOnly ? 'Completar cierre' : 'Registrar recibo y cerrar orden'"
            :loading="processing"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { prepararReciboSap, registrarReciboSap } from '@/api/producciones'

const props = defineProps({
  productionId: { type: String, required: true },
  docEntry: { type: Number, required: true },
})
const emit = defineEmits(['close', 'saved'])
const loading = ref(true)
const processing = ref(false)
const error = ref('')
const receipt = ref(null)

async function load() {
  loading.value = true
  error.value = ''
  try {
    receipt.value = await prepararReciboSap(props.productionId, props.docEntry)
  } catch (failure) {
    error.value = failure.message
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!receipt.value || processing.value) return
  processing.value = true
  error.value = ''
  try {
    const lines = receipt.value.lines.map(({ line, quantity, warehouse }) => ({
      line,
      quantity: Number(quantity),
      warehouse: warehouse.trim(),
    }))
    emit('saved', await registrarReciboSap(props.productionId, props.docEntry, lines))
  } catch (failure) {
    error.value = failure.message
  } finally {
    processing.value = false
  }
}

onMounted(load)
</script>
