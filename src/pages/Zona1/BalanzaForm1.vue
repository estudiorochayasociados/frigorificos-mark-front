<template>
  <q-page class="page-shell">
    <div class="page-content">
      <PageHeader
        class="balanza-form-header"
        :title="form.id ? `Registro de ${clientName}` : 'Registrar camión'"
        description="Alta rápida de ingreso, documentos, pesajes y aves."
      >
        <template v-if="actualizacionSapPendiente || form.sapDte?.enviadoEn" #title-aside>
          <span v-if="actualizacionSapPendiente" class="status-pill status-warning">
            Actualización SAP pendiente
            <template v-if="form.sapDte?.codigo"> · {{ form.sapDte.codigo }}</template>
          </span>
          <span v-else class="status-pill status-success"
            >Enviado a SAP · {{ form.sapDte.codigo }}</span
          >
        </template>
        <template #actions
          ><button class="secondary-action" type="button" @click="goToList">
            <X :size="18" /> Cerrar
          </button></template
        >
      </PageHeader>

      <q-form class="balanza-form" @submit.prevent="saveTruck">
        <div class="balanza-form-body balanza-form-body--two-cols">
          <section class="form-section">
            <div class="form-section-heading">
              <span>1</span>
              <div>
                <h3>Identificación y documentos</h3>
                <p>Marca comercial, trazabilidad y comprobantes.</p>
              </div>
            </div>
            <div class="form-grid form-grid--dialog">
              <q-select
                ref="brandSelector"
                v-model="form.comercial.marcaComercialId"
                :options="brandOptions"
                :loading="cargandoMarcas || syncingBrands"
                label="Marca comercial *"
                outlined
                dense
                class="field-control field-span-2"
                hide-bottom-space
                :rules="[(value) => !!value || 'Campo obligatorio']"
                emit-value
                map-options
              >
                <template #append>
                  <button
                    class="select-add-action"
                    type="button"
                    aria-label="Actualizar marcas desde SAP"
                    title="Actualizar marcas desde SAP"
                    :disabled="cargandoMarcas || syncingBrands"
                    @mousedown.stop
                    @click.stop="refreshSapBrands"
                  >
                    <Plus :size="18" />
                  </button>
                </template>
              </q-select>
              <div v-if="sapBrandError" class="field-span-2 brand-sync-error" role="status">
                {{ sapBrandError }} Se muestra el último listado disponible.
              </div>
              <ProveedorPolloSelect
                v-model="form.comercial.proveedorPollo"
                :readonly="proveedorBloqueado"
                class="field-control field-span-2"
              />
            </div>
            <div class="form-grid form-grid-spaced">
              <q-input
                v-model="form.comercial.loteSenasa"
                label="Lote SENASA"
                outlined
                dense
                class="field-control"
              />
              <q-input
                v-model="form.comercial.documentos.dte"
                label="Numero DTE"
                :readonly="dteBloqueado"
                outlined
                dense
                class="field-control"
              />
              <q-input
                v-model="form.comercial.documentos.remito"
                label="Remito"
                outlined
                dense
                class="field-control"
              />
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span>2</span>
              <div>
                <h3>Vehículo y turno</h3>
                <p>Patentes y horarios de la operación.</p>
              </div>
            </div>
            <div class="form-grid form-grid--dialog">
              <q-input
                v-model="form.vehiculo.chasis"
                label="Patente chasis *"
                outlined
                dense
                class="field-control uppercase-field"
                hide-bottom-space
                :rules="[(value) => !!value || 'Campo obligatorio']"
              />
              <q-input
                v-model="form.vehiculo.acoplado"
                label="Patente acoplado"
                outlined
                dense
                class="field-control uppercase-field"
              />
              <q-input
                v-model="form.fechas.ingreso.hora"
                type="time"
                label="Horario llegada"
                outlined
                dense
                class="field-control"
              />
              <DateInput :model-value="fechaEgreso" label="Fecha de egreso" readonly />
              <q-input
                v-model="form.fechas.egreso.hora"
                type="time"
                label="Hora de egreso"
                outlined
                dense
                class="field-control"
              />
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span>3</span>
              <div>
                <h3>Pesaje y aves</h3>
                <p>Ingresa valores en kilogramos, sin puntos.</p>
              </div>
            </div>
            <div class="form-grid">
              <NonNegativeInput
                v-model="form.pesos.origen.brutoKg"
                label="Peso bruto granja"
                :error="Boolean(errorBrutoGranja)"
                :error-message="errorBrutoGranja"
                hide-bottom-space
                suffix="kg"
                outlined
                dense
                class="field-control"
              />
              <NonNegativeInput
                v-model="form.pesos.faena.brutoKg"
                label="Peso bruto real"
                suffix="kg"
                outlined
                dense
                class="field-control"
              />
              <NonNegativeInput
                v-model="form.pesos.planta.brutoKg"
                label="Peso bruto planta"
                suffix="kg"
                outlined
                dense
                class="field-control"
              />
            </div>
            <div class="form-grid form-grid-spaced">
              <NonNegativeInput
                v-model="form.pesos.origen.taraKg"
                label="Tara granja"
                :error="Boolean(errorTaraGranja)"
                :error-message="errorTaraGranja"
                hide-bottom-space
                suffix="kg"
                outlined
                dense
                class="field-control"
              />
              <NonNegativeInput
                v-model="form.pesos.planta.taraKg"
                label="Tara de entrada"
                suffix="kg"
                outlined
                dense
                class="field-control"
              />
            </div>
            <div class="form-grid form-grid-spaced">
              <NonNegativeInput
                v-model="form.aves.origen"
                label="Aves origen"
                outlined
                dense
                class="field-control"
              />
              <NonNegativeInput
                v-model="form.aves.planta"
                label="Cantidad de aves planta"
                outlined
                dense
                class="field-control"
              />
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span>4</span>
              <div>
                <h3>Cálculos automáticos</h3>
                <p>Resultados del ingreso de camión.</p>
              </div>
            </div>
            <div class="calculation-panel">
              <div>
                <span>Neto granja</span><strong>{{ kg(formMetrics.netoGranja) }}</strong>
              </div>
              <div>
                <span>Neto real</span><strong>{{ kg(formMetrics.netoReal) }}</strong>
              </div>
              <div>
                <span>Neto planta</span><strong>{{ kg(formMetrics.netoPlanta) }}</strong>
              </div>
              <div>
                <span>Dif. granja - planta</span
                ><strong>{{ kg(formMetrics.diferenciaNetaGranjaPlanta) }}</strong>
              </div>
              <div>
                <span>Dif. planta - real</span
                ><strong>{{ kg(formMetrics.diferenciaNetaRealPlanta) }}</strong>
              </div>
              <div>
                <span>Promedio granja</span><strong>{{ avg(formMetrics.promedioGranja) }}</strong>
              </div>
              <div>
                <span>Promedio real</span><strong>{{ avg(formMetrics.promedioReal) }}</strong>
              </div>
              <div>
                <span>Promedio planta</span><strong>{{ avg(formMetrics.promedioPlanta) }}</strong>
              </div>
              <div>
                <span>Dif. aves planta - origen</span
                ><strong>{{ birds(formMetrics.diferenciaAvesGranjaPlanta) }}</strong>
              </div>
            </div>
          </section>
        </div>

        <footer class="balanza-form-footer">
          <button class="secondary-action" type="button" @click="goToList">Cancelar</button>
          <button
            class="primary-action"
            type="submit"
            :disabled="cargando || guardando || !isStep1Complete"
          >
            <Save :size="19" />
            {{
              actualizacionSapPendiente
                ? 'Guardar y reintentar SAP'
                : form.id
                  ? 'Guardar registro'
                  : 'Crear camión'
            }}
          </button>
        </footer>
      </q-form>
      <div v-if="error" class="feedback-toast feedback-toast--error">{{ error }}</div>
    </div>
  </q-page>
</template>

<script setup>
import PageHeader from '@/components/PageHeader.vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus, Save, X } from '@lucide/vue'
import DateInput from '@/components/DateInput.vue'
import NonNegativeInput from '@/components/NonNegativeInput.vue'
import ProveedorPolloSelect from '@/components/ProveedorPolloSelect.vue'
import { useCamiones } from '@/composables/useCamiones'
import { useMarcasComerciales } from '@/composables/useMarcasComerciales'
import { listarCatalogoMarcasSap, sincronizarMarcasSap } from '@/api/marcasComerciales'
import {
  calculateNet,
  calculateTruckMetrics,
  formatAverageKg,
  formatBirds,
  formatKg,
} from '@/utils/truckCalculations'
import { emptyTruckForm, loteSenasaPorFecha } from '@/utils/balanza'

const route = useRoute()
const router = useRouter()
const form = reactive(emptyTruckForm())
form.comercial.loteSenasa = loteSenasaPorFecha(form.fechas.ingreso.fecha)
const { obtenerCamion, crearCamion, actualizarCamion } = useCamiones()
const { marcas, cargando: cargandoMarcas, listarMarcasComerciales } = useMarcasComerciales()
const cargando = ref(Boolean(route.params.id))
const guardando = ref(false)
const error = ref('')
const actualizacionSapPendiente = computed(() => Boolean(form.sapDte?.actualizacionPendiente))
const proveedorBloqueado = ref(false)
const dteBloqueado = ref(false)
const brandSelector = ref(null)
const syncingBrands = ref(false)
const sapBrandError = ref('')
const sapBrands = ref(null)

onMounted(async () => {
  try {
    await listarMarcasComerciales()
    void cargarCatalogoMarcas()
    if (!route.params.id) return
    const camion = await obtenerCamion(route.params.id)
    Object.assign(form, camion)
    form.comercial.loteSenasa ||= loteSenasaPorFecha(form.fechas.ingreso.fecha)
    form.fechas.egreso ||= {}
    form.comercial.marcaComercialId = camion.comercial?.marcaComercial?.id || ''
    proveedorBloqueado.value = Boolean(camion.sapDte?.loteInterno)
    dteBloqueado.value = Boolean(camion.sapDte?.numeroDteBloqueado)
    form.comercial.proveedorPollo = proveedorBloqueado.value
      ? { codigo: camion.sapDte.proveedorCodigo, nombre: camion.sapDte.proveedorNombre }
      : (camion.comercial?.proveedorPollo ?? null)
  } catch (exception) {
    error.value = exception.message
    goToList()
  } finally {
    cargando.value = false
  }
})

const fechaEgreso = computed(() => form.fechas.egreso?.fecha || form.fechas.ingreso.fecha)
const formMetrics = computed(() => calculateTruckMetrics(form))
watch(
  () => [form.pesos.faena.brutoKg, form.pesos.planta.taraKg],
  () => {
    form.pesos.faena.netoKg = calculateNet(form.pesos.faena.brutoKg, form.pesos.planta.taraKg)
  },
  { immediate: true },
)
const sapBrandOptions = computed(() =>
  (sapBrands.value || []).map((marca) => ({
    label: `${marca.nombre} (${marca.codigoSap})`,
    value: marca.id,
  })),
)
const brandOptions = computed(() => {
  const locales = marcas.value.map((marca) => ({
    label: `${marca.nombre} (${marca.codigo || 'Sin código'})`,
    value: marca.id,
  }))
  if (!sapBrands.value) return locales
  const idActual = form.comercial.marcaComercialId
  const actual = locales.find((marca) => marca.value === idActual)
  return actual && !sapBrandOptions.value.some((marca) => marca.value === idActual)
    ? [...sapBrandOptions.value, actual]
    : sapBrandOptions.value
})
const clientName = computed(() => {
  const id = form.comercial.marcaComercialId
  const marca =
    sapBrands.value?.find((item) => item.id === id) || marcas.value.find((item) => item.id === id)
  return marca?.nombre || ''
})
const requierePesosOrigen = computed(() => Boolean(form.comercial.documentos.dte?.trim()))
const pesoOrigenValido = (peso) => Number.isInteger(peso) && peso > 0 && peso <= 9_999_999
const errorBrutoGranja = computed(() =>
  requierePesosOrigen.value && !pesoOrigenValido(form.pesos.origen.brutoKg)
    ? 'Ingresá el peso bruto de granja en kilos enteros, entre 1 y 9.999.999.'
    : '',
)
const errorTaraGranja = computed(() => {
  if (!requierePesosOrigen.value) return ''
  const { brutoKg, taraKg } = form.pesos.origen
  if (!pesoOrigenValido(taraKg))
    return 'Ingresá la tara de granja en kilos enteros, entre 1 y 9.999.999.'
  if (taraKg >= brutoKg && !errorBrutoGranja.value) {
    return 'La tara de granja debe ser menor que el peso bruto de granja.'
  }
  return ''
})
const formValidationMessage = computed(() => {
  if (!form.comercial.marcaComercialId) return 'Seleccioná una marca comercial.'
  if (!form.vehiculo.chasis?.trim()) return 'Ingresá la patente de chasis.'
  if (errorBrutoGranja.value || errorTaraGranja.value)
    return errorBrutoGranja.value || errorTaraGranja.value
  if (
    calculateNet(form.pesos.origen.brutoKg, form.pesos.origen.taraKg) <= 0 &&
    calculateNet(form.pesos.faena.brutoKg, form.pesos.planta.taraKg) <= 0 &&
    calculateNet(form.pesos.planta.brutoKg, form.pesos.planta.taraKg) <= 0
  ) {
    return 'Ingresá al menos un peso bruto mayor que su tara.'
  }
  return ''
})
const isStep1Complete = computed(() => !formValidationMessage.value)

async function saveTruck() {
  if (cargando.value || guardando.value || !isStep1Complete.value) return

  guardando.value = true
  error.value = ''
  try {
    const payload = { ...form, comercial: { ...form.comercial } }
    delete payload.comercial.marcaComercial
    if (proveedorBloqueado.value) {
      delete payload.comercial.proveedorPollo
    }
    payload.aves = { ...form.aves, planta: Number(form.aves.planta || 0) }
    payload.fechas = {
      ingreso: form.fechas.ingreso,
      egreso: { fecha: fechaEgreso.value, hora: form.fechas.egreso.hora ?? '' },
    }
    const camion = form.id ? await actualizarCamion(form.id, payload) : await crearCamion(payload)
    form.sapDte = camion.sapDte
    if (camion.envioDte) {
      error.value = `El ingreso se guardó. La actualización en SAP sigue pendiente. ${camion.envioDte.mensaje}`
      return
    }
    goToList()
  } catch (exception) {
    error.value = exception.message
  } finally {
    guardando.value = false
  }
}

async function cargarCatalogoMarcas() {
  try {
    const catalogo = await listarCatalogoMarcasSap()
    if (!syncingBrands.value && !sapBrands.value) sapBrands.value = catalogo
  } catch {
    // El listado general de marcas queda disponible si falla el catálogo.
  }
}

async function refreshSapBrands() {
  if (cargandoMarcas.value || syncingBrands.value) return
  syncingBrands.value = true
  sapBrandError.value = ''
  try {
    sapBrands.value = await sincronizarMarcasSap()
    brandSelector.value?.showPopup()
  } catch (exception) {
    sapBrandError.value = exception.message
  } finally {
    syncingBrands.value = false
  }
}

function goToList() {
  const returnTo = String(route.query.returnTo || '')
  router.push(returnTo.startsWith('/produccion/proceso') ? returnTo : '/balanza')
}

function kg(value) {
  return formatKg(value)
}

function avg(value) {
  return formatAverageKg(value)
}

function birds(value) {
  return value == null ? '-' : `${formatBirds(value)} aves`
}
</script>

<style scoped lang="scss" src="./BalanzaForm1.scss"></style>
