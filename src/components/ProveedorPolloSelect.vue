<template>
  <q-select
    ref="selector"
    :model-value="modelValue"
    :options="opciones"
    :option-label="etiqueta"
    :label="requerido ? 'Proveedor *' : 'Proveedor'"
    :loading="cargando"
    :readonly="readonly"
    :clearable="!requerido && !readonly"
    :rules="requerido ? [(valor) => Boolean(valor?.codigo) || 'Seleccioná el proveedor.'] : []"
    :hint="error || undefined"
    lazy-rules="ondemand"
    hide-bottom-space
    outlined
    dense
    @popup-show="cargar"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template v-if="!readonly" #append>
      <button
        class="select-add-action"
        type="button"
        aria-label="Actualizar proveedores desde SAP"
        title="Actualizar proveedores desde SAP"
        :disabled="cargando"
        @mousedown.stop
        @click.stop="sincronizar"
      >
        <Plus :size="18" />
      </button>
    </template>
    <template #no-option>
      <q-item>
        <q-item-section>{{
          cargando
            ? 'Cargando proveedores…'
            : error || 'Sin proveedores disponibles. Usá + para sincronizar.'
        }}</q-item-section>
      </q-item>
    </template>
  </q-select>
</template>

<script setup>
import { ref } from 'vue'
import { Plus } from '@lucide/vue'
import { listarProveedoresPollo, sincronizarProveedoresPollo } from '@/api/camiones'

const props = defineProps({
  modelValue: { type: Object, default: null },
  requerido: Boolean,
  readonly: Boolean,
})

defineEmits(['update:modelValue'])

const opciones = ref([])
const selector = ref(null)
const cargando = ref(false)
const error = ref('')

function etiqueta(proveedor) {
  return proveedor?.codigo ? `${proveedor.nombre || proveedor.codigo} (${proveedor.codigo})` : ''
}

async function cargar() {
  if (props.readonly || cargando.value) return
  cargando.value = true
  error.value = ''
  try {
    opciones.value = await listarProveedoresPollo()
  } catch (exception) {
    error.value = exception.message
  } finally {
    cargando.value = false
  }
}

async function sincronizar() {
  if (cargando.value) return
  cargando.value = true
  error.value = ''
  try {
    opciones.value = await sincronizarProveedoresPollo()
    selector.value?.showPopup()
  } catch (exception) {
    error.value = exception.message
  } finally {
    cargando.value = false
  }
}
</script>
