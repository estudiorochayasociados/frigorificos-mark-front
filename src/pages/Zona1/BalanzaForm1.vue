<template>
  <q-page class="page-shell">
    <div class="page-content">
      <PageHeader
        class="balanza-form-header"
        :title="form.id ? `Registro de ${clientName}` : 'Registrar camión'"
        description="Alta rápida de ingreso, documentos, pesajes y aves."
      >
        <template #title-aside>
          <span class="status-pill status-neutral" :title="viaLabel">
            <span class="chip-long">{{ viaLabel }}</span>
            <span class="chip-short">{{ esViaUno ? 'Vía 1 · con DTE' : 'Vía 2 · sin DTE' }}</span>
          </span>
          <span v-if="actualizacionSapPendiente" class="status-pill status-warning">
            Actualización SAP pendiente
            <template v-if="form.sapDte?.codigo"> · {{ form.sapDte.codigo }}</template>
          </span>
          <span v-else-if="form.sapDte?.enviadoEn" class="status-pill status-success"
            >Enviado a SAP · {{ form.sapDte.codigo }}</span
          >
        </template>
        <template #actions
          ><button aria-label="Cerrar" class="secondary-action" type="button" @click="goToList">
            <X :size="18" /> <span class="action-label">Cerrar</span>
          </button></template
        >
      </PageHeader>

      <TruckSteps
        current="ingreso"
        :id="form.id ? String(form.id) : ''"
        :via1="esViaUno"
        :faena-done="truckStatusKey(form) === 'faeneado'"
        :dte-sent="Boolean(form.sapDte?.enviadoEn)"
        :remito-done="Boolean(form.sapRemito?.vinculadoEn)"
      />

      <div ref="alertAnchor">
        <TruckAlert
          v-if="sapAviso"
          tone="warning"
          :title="sapAviso.title"
          :message="sapAviso.message"
          :detail="sapAviso.detail"
          @dismiss="sapAviso = null"
        />
        <TruckAlert
          v-if="error"
          title="No se pudo guardar el camión"
          :message="friendlySapMessage(error)"
          :detail="error"
          @dismiss="error = ''"
        />
      </div>

      <p v-if="esViaUno && sapListo" class="sap-readiness sap-readiness--ok" role="status">
        <Check :size="16" aria-hidden="true" /> Datos completos para enviar el DTE a SAP
      </p>
      <section v-else-if="esViaUno" class="sap-readiness" aria-label="Datos para enviar a SAP">
        <p class="sap-readiness__title">Para enviar el DTE a SAP se necesita</p>
        <ul>
          <li v-for="item in sapChecklist" :key="item.label" :class="{ 'is-ok': item.ok }">
            <Check v-if="item.ok" :size="14" aria-hidden="true" />
            <CircleAlert v-else :size="14" aria-hidden="true" />
            {{ item.label }}
          </li>
        </ul>
      </section>

      <q-form class="balanza-form" @submit.prevent="saveTruck" @keydown.enter="preventEnterSubmit">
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
                    <RefreshCw :size="18" />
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
              <q-select
                v-if="form.comercial.proveedorPollo?.codigo"
                v-model="ordenCompraSeleccionada"
                :options="ordenesCompra"
                :loading="cargandoOrdenes"
                :readonly="Boolean(form.sapRemito?.docEntry || form.sapRemito?.altaIncierta)"
                :hint="avisoOrdenes"
                label="Orden de compra"
                outlined
                dense
                clearable
                class="field-control field-span-2"
              />
            </div>
            <div class="form-grid form-grid-spaced">
              <q-input
                v-model="form.comercial.loteSenasa"
                label="Lote SENASA"
                maxlength="10"
                counter
                outlined
                dense
                class="field-control"
              />
              <q-input
                v-model="form.comercial.documentos.dte"
                label="Número DTE"
                maxlength="15"
                counter
                :readonly="dteBloqueado"
                outlined
                dense
                class="field-control"
              />
              <q-input
                v-model="form.comercial.documentos.remito"
                label="Remito"
                maxlength="10"
                counter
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
                maxlength="10"
                outlined
                dense
                class="field-control uppercase-field"
                hide-bottom-space
                :rules="[(value) => !!value || 'Campo obligatorio']"
              />
              <q-input
                v-model="form.vehiculo.acoplado"
                label="Patente acoplado"
                maxlength="10"
                outlined
                dense
                class="field-control uppercase-field"
              />
              <DateInput
                :model-value="form.fechas.ingreso.fecha"
                label="Fecha de ingreso"
                readonly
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
                <p>Ingresá los valores en kilogramos enteros, sin puntos.</p>
              </div>
            </div>
            <div class="weight-block">
              <h4 class="weight-block__title">
                Origen (granja)<small>Datos del remito de la granja</small>
              </h4>
              <div class="form-grid">
                <NonNegativeInput
                  v-model="form.pesos.origen.brutoKg"
                  :label="requierePesosOrigen ? 'Bruto origen *' : 'Bruto origen'"
                  :error="Boolean(errorBrutoGranja)"
                  :error-message="errorBrutoGranja"
                  :maximum="9999999"
                  hide-bottom-space
                  suffix="kg"
                  outlined
                  dense
                  class="field-control"
                />
                <NonNegativeInput
                  v-model="form.pesos.origen.taraKg"
                  :label="requierePesosOrigen ? 'Tara origen *' : 'Tara origen'"
                  :error="Boolean(errorTaraGranja)"
                  :error-message="errorTaraGranja"
                  :maximum="9999999"
                  hide-bottom-space
                  suffix="kg"
                  outlined
                  dense
                  class="field-control"
                />
                <NonNegativeInput
                  v-model="form.aves.origen"
                  label="Aves origen"
                  :maximum="99999"
                  outlined
                  dense
                  class="field-control"
                />
              </div>
            </div>

            <div class="weight-block">
              <h4 class="weight-block__title">
                Planta<small>Pesaje y conteo al ingresar a la planta</small>
              </h4>
              <div class="form-grid">
                <NonNegativeInput
                  v-model="form.pesos.planta.brutoKg"
                  label="Bruto planta"
                  :maximum="9999999"
                  suffix="kg"
                  outlined
                  dense
                  class="field-control"
                />
                <NonNegativeInput
                  v-model="form.pesos.planta.taraKg"
                  label="Tara planta"
                  :maximum="9999999"
                  suffix="kg"
                  outlined
                  dense
                  class="field-control"
                />
                <NonNegativeInput
                  v-model="form.aves.planta"
                  label="Aves contadas en planta"
                  outlined
                  dense
                  class="field-control"
                />
              </div>
            </div>

            <div class="weight-block">
              <h4 class="weight-block__title">
                Faena<small>El neto de faena se calcula con la tara de planta</small>
              </h4>
              <div class="form-grid">
                <NonNegativeInput
                  v-model="form.pesos.faena.brutoKg"
                  label="Bruto faena"
                  :maximum="9999999"
                  suffix="kg"
                  outlined
                  dense
                  class="field-control"
                />
              </div>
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
                <span>Neto origen</span><strong>{{ kg(formMetrics.netoGranja) }}</strong>
              </div>
              <div>
                <span>Neto faena</span><strong>{{ kg(formMetrics.netoReal) }}</strong>
              </div>
              <div>
                <span>Neto planta</span><strong>{{ kg(formMetrics.netoPlanta) }}</strong>
              </div>
              <div>
                <span>Dif. origen - planta</span
                ><strong>{{ kg(formMetrics.diferenciaNetaGranjaPlanta) }}</strong>
              </div>
              <div>
                <span>Dif. planta - faena</span
                ><strong>{{ kg(formMetrics.diferenciaNetaRealPlanta) }}</strong>
              </div>
              <div>
                <span>Promedio origen</span><strong>{{ avg(formMetrics.promedioGranja) }}</strong>
              </div>
              <div>
                <span>Promedio faena</span><strong>{{ avg(formMetrics.promedioReal) }}</strong>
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
          <p class="balanza-form-hint" role="status">{{ formValidationMessage }}</p>
          <button class="secondary-action" type="button" @click="goToList">Cancelar</button>
          <button class="primary-action" type="submit" :disabled="cargando || guardando">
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
    </div>
  </q-page>
</template>

<script setup>
import PageHeader from '@/components/PageHeader.vue'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Check, CircleAlert, RefreshCw, Save, X } from '@lucide/vue'
import DateInput from '@/components/DateInput.vue'
import TruckAlert from '@/components/TruckAlert.vue'
import TruckSteps from '@/components/TruckSteps.vue'
import NonNegativeInput from '@/components/NonNegativeInput.vue'
import ProveedorPolloSelect from '@/components/ProveedorPolloSelect.vue'
import { listarOrdenesCompra } from '@/api/camiones'
import { useCamiones } from '@/composables/useCamiones'
import { useLeaveGuard } from '@/composables/useLeaveGuard'
import { useMarcasComerciales } from '@/composables/useMarcasComerciales'
import { listarCatalogoMarcasSap, sincronizarMarcasSap } from '@/api/marcasComerciales'
import {
  calculateNet,
  calculateTruckMetrics,
  formatAverageKg,
  formatBirds,
  formatKg,
} from '@/utils/truckCalculations'
import {
  emptyTruckForm,
  friendlySapMessage,
  loteSenasaPorFecha,
  sapReadinessChecklist,
  truckClassificationKey,
  truckStatusKey,
} from '@/utils/balanza'

const route = useRoute()
const router = useRouter()
const form = reactive(emptyTruckForm())
form.comercial.loteSenasa = loteSenasaPorFecha(form.fechas.ingreso.fecha)
const { obtenerCamion, crearCamion, actualizarCamion } = useCamiones()
const { marcas, cargando: cargandoMarcas, listarMarcasComerciales } = useMarcasComerciales()
const cargando = ref(Boolean(route.params.id))
const guardando = ref(false)
const error = ref('')
const sapAviso = ref(null)
const alertAnchor = ref(null)
const actualizacionSapPendiente = computed(() => Boolean(form.sapDte?.actualizacionPendiente))
const proveedorBloqueado = ref(false)
const dteBloqueado = ref(false)
const brandSelector = ref(null)
const syncingBrands = ref(false)
const sapBrandError = ref('')
const sapBrands = ref(null)
const ordenesCompra = ref([])
const cargandoOrdenes = ref(false)
const avisoOrdenes = ref('')
const ordenCompraSeleccionada = computed({
  get() {
    const orden = form.comercial.ordenCompra
    if (!orden?.docEntry) return null
    return ordenesCompra.value.find(
      (opcion) => opcion.docEntry === orden.docEntry && opcion.linea === orden.linea,
    ) || { ...orden, label: orden.docNum ? 'OC ' + orden.docNum : 'Orden vinculada' }
  },
  set(opcion) {
    form.comercial.ordenCompra = opcion ? { docEntry: opcion.docEntry, linea: opcion.linea } : null
  },
})

watch(() => form.comercial.proveedorPollo?.codigo, async (codigo, anterior, onCleanup) => {
  if (anterior && codigo !== anterior) form.comercial.ordenCompra = null
  ordenesCompra.value = []
  avisoOrdenes.value = ''
  cargandoOrdenes.value = Boolean(codigo)
  if (!codigo) return

  const solicitud = new AbortController()
  onCleanup(() => solicitud.abort())
  try {
    const ordenes = await listarOrdenesCompra(codigo, solicitud.signal)
    if (solicitud.signal.aborted) return
    ordenesCompra.value = ordenes.map((orden) => ({
      ...orden,
      label: 'OC ' + orden.docNum + ' · Artículo ' + orden.articulo + ' · ' + orden.pendiente + ' pendientes',
    }))
    if (!ordenes.length) avisoOrdenes.value = 'El proveedor no tiene órdenes abiertas de pollo vivo.'
  } catch {
    if (!solicitud.signal.aborted) avisoOrdenes.value = 'No se pudieron consultar las órdenes en SAP.'
  } finally {
    if (!solicitud.signal.aborted) cargandoOrdenes.value = false
  }
})

const { takeSnapshot } = useLeaveGuard(
  () => form,
  () => guardando.value,
)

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
    await nextTick()
    takeSnapshot()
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
const esViaUno = computed(() => truckClassificationKey(form) === 'blanco')
const viaLabel = computed(() =>
  esViaUno.value
    ? 'Vía 1 · se envía a SAP al guardar la faena'
    : 'Vía 2 · sin DTE, no se envía a SAP',
)
const sapChecklist = computed(() => sapReadinessChecklist(form))
const sapListo = computed(() => sapChecklist.value.every((item) => item.ok))

function preventEnterSubmit(event) {
  if (event.target.tagName === 'INPUT') event.preventDefault()
}

async function saveTruck() {
  if (cargando.value || guardando.value) return
  if (!isStep1Complete.value) {
    await nextTick()
    document
      .querySelector('.balanza-form .q-field--error')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }

  guardando.value = true
  error.value = ''
  sapAviso.value = null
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
    takeSnapshot()
    if (camion.envioDte) {
      sapAviso.value = {
        title: 'El ingreso se guardó, pero la actualización en SAP sigue pendiente',
        message: friendlySapMessage(camion.envioDte.mensaje),
        detail: camion.envioDte.mensaje,
      }
      await nextTick()
      alertAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    goToList()
  } catch (exception) {
    error.value = exception.message
    await nextTick()
    alertAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
  if (route.query.volver === 'faena' && route.params.id) {
    router.push({
      name: 'balanza-form2',
      params: { id: route.params.id },
      query: returnTo ? { returnTo } : {},
    })
    return
  }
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
