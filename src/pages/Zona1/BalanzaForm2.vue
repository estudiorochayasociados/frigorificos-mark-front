<template>
  <q-page class="page-shell">
    <div class="page-content">
      <PageHeader
        class="balanza-form-header"
        :title="`Faena de ${form.comercial.marcaComercial?.nombre || 'camión'}`"
        description="Carga rápida de horarios, novedades y resultados de línea."
      >
        <template #title-aside>
          <span class="status-pill status-neutral">{{
            esViaUno ? 'Vía 1 · con DTE' : 'Vía 2 · sin DTE'
          }}</span>
          <template v-if="dteEnviado">
            <span v-if="actualizacionSapPendiente" class="status-pill status-warning">
              Actualización SAP pendiente · {{ datosDte.codigo }}
            </span>
            <span v-else class="status-pill status-success"
              >Enviado a SAP · {{ datosDte.codigo }}</span
            >
            <span v-if="remito?.vinculadoEn" class="status-pill status-success">
              {{ form.comercial.documentos?.remito ? 'Remito · ' + form.comercial.documentos.remito : 'Remito vinculado' }}
            </span>
            <span v-else-if="remito?.recepcionConfirmadaEn" class="status-pill status-warning">
              {{ remito.docNum ? 'Vínculo del remito pendiente' : 'Remito SAP pendiente' }}
            </span>
          </template>
          <span v-else-if="envioIniciado" class="status-pill status-warning"
            >Envío a SAP pendiente</span
          >
          <span v-else-if="tieneDte" class="status-pill status-neutral">DTE sin enviar</span>
        </template>
        <template #actions
          ><button aria-label="Cerrar" class="secondary-action" type="button" @click="goToList">
            <X :size="18" /> <span class="action-label">Cerrar</span>
          </button></template
        >
      </PageHeader>

      <TruckSteps
        current="faena"
        :id="String(route.params.id)"
        :via1="esViaUno"
        :faena-done="truckStatusKey(form) === 'faeneado'"
        :dte-sent="dteEnviado"
        :remito-done="Boolean(remito?.vinculadoEn)"
      />

      <div ref="alertAnchor">
        <TruckAlert
          v-if="faltaProveedor"
          tone="warning"
          title="Falta el proveedor de pollo vivo"
          message="Seleccionalo en Ingreso antes de enviar el DTE a SAP."
          :dismissible="false"
        >
          <button type="button" class="secondary-action" @click="goToIngreso">Abrir Ingreso</button>
        </TruckAlert>
        <TruckAlert
          v-if="sapAviso"
          tone="warning"
          :title="sapAviso.title"
          :message="sapAviso.message"
          :detail="sapAviso.detail"
          @dismiss="sapAviso = null"
        >
          <button type="button" class="secondary-action" @click="goToIngreso">
            Corregir en Ingreso
          </button>
          <button
            type="button"
            class="primary-action"
            :disabled="cargando || guardando"
            @click="saveTruck"
          >
            Reintentar envío a SAP
          </button>
        </TruckAlert>
        <TruckAlert
          v-if="error"
          title="No se pudo guardar la faena"
          :message="friendlySapMessage(error)"
          :detail="error"
          @dismiss="error = ''"
        />
      </div>

      <dl v-if="!cargando" class="truck-summary" aria-label="Datos del camión">
        <div>
          <dt>Patentes</dt>
          <dd>{{ form.vehiculo.chasis || '-' }} / {{ form.vehiculo.acoplado || '-' }}</dd>
        </div>
        <div>
          <dt>DTE</dt>
          <dd>{{ form.comercial.documentos?.dte || 'Sin DTE' }}</dd>
        </div>
        <div v-if="form.comercial.ordenCompra?.docEntry">
          <dt>Orden de compra</dt>
          <dd>
            {{ form.comercial.ordenCompra.docNum ? 'OC ' + form.comercial.ordenCompra.docNum : 'Vinculada' }}
          </dd>
        </div>
        <div>
          <dt>Aves granja</dt>
          <dd>{{ birds(form.aves.origen) }}</dd>
        </div>
        <div>
          <dt>Aves planta</dt>
          <dd>{{ birds(form.aves.planta) }}</dd>
        </div>
        <div>
          <dt>Neto planta</dt>
          <dd>{{ kg(formMetrics.netoPlanta) }}</dd>
        </div>
      </dl>

      <q-form class="balanza-form" @submit.prevent="saveTruck" @keydown.enter="preventEnterSubmit">
        <div class="balanza-form-body balanza-form-body--faena">
          <section class="form-section">
            <div class="form-section-heading">
              <span>1</span>
              <div>
                <h3>Horario de línea</h3>
                <p>Datos informados a balanza por producción.</p>
              </div>
            </div>
            <div class="form-grid form-grid--dialog">
              <q-input
                v-model="form.fechas.inicioFaena"
                type="time"
                label="Hora inicio"
                outlined
                dense
                class="field-control"
              />
              <q-input
                v-model="form.fechas.finFaena"
                type="time"
                label="Hora finalizó"
                outlined
                dense
                class="field-control"
              />
              <q-input
                v-if="tieneDte && !dteEnviado"
                v-model="datosDte.fechaFaena"
                type="date"
                label="Fecha de inicio de faena"
                stack-label
                outlined
                dense
                class="field-control field-span-2"
              />
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span>2</span>
              <div>
                <h3>Novedades de producción</h3>
                <p>Incidencias y observaciones recibidas.</p>
              </div>
            </div>
            <div class="form-grid form-grid--dialog">
              <NonNegativeInput
                v-model="form.faena.novedades.muertas"
                label="Muertos"
                outlined
                dense
                class="field-control"
              />
              <NonNegativeInput
                v-model="form.faena.novedades.decomisadas"
                label="Decomisos"
                outlined
                dense
                class="field-control"
              />
              <NonNegativeInput
                v-model="form.faena.novedades.decomisadasVisceras"
                label="Vísceras"
                outlined
                dense
                class="field-control"
              />
              <NonNegativeInput
                v-model="form.faena.novedades.plumas"
                label="Plumas"
                outlined
                dense
                class="field-control"
              />
              <NonNegativeInput
                v-model="form.faena.novedades.vacias"
                label="Vacías"
                outlined
                dense
                class="field-control"
              />
              <q-select
                v-if="tieneDte"
                v-model="datosDte.propiedadCarga"
                :label="dteEnviado ? 'Carga propia' : 'Carga propia *'"
                :options="opcionesPropiedad"
                emit-value
                map-options
                outlined
                dense
                class="field-control"
                :readonly="dteEnviado"
                :rules="dteEnviado ? [] : [obligatorio]"
                lazy-rules="ondemand"
                hide-bottom-space
              />
              <q-input
                v-if="tieneDte"
                :model-value="dteEnviado ? datosDte.loteInterno : ''"
                label="Lote interno"
                readonly
                outlined
                dense
                class="field-control field-span-2"
              />
              <q-input
                v-if="tieneDte"
                v-model.trim="form.faena.comentariosDte"
                label="Comentarios del DTE"
                type="textarea"
                autogrow
                outlined
                dense
                class="field-control field-span-2"
              />
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span>3</span>
              <div>
                <h3>Cálculos automáticos</h3>
                <p>Resultados de línea e incidencias.</p>
              </div>
            </div>
            <div class="calculation-panel calculation-panel--line">
              <div>
                <span>Kg muertos</span><strong>{{ kg(formMetrics.kgMuertos) }}</strong>
              </div>
              <div>
                <span>Kg decom. + vísc.</span><strong>{{ kg(formMetrics.kgDecomisados) }}</strong>
              </div>
              <div>
                <span>% merma</span><strong>{{ pct(formMetrics.porcentajeMerma) }}</strong>
              </div>
              <div>
                <span>% muertos</span><strong>{{ pct(formMetrics.porcentajeMuertos) }}</strong>
              </div>
              <div>
                <span>% decom. + vísc.</span
                ><strong>{{ pct(formMetrics.porcentajeDecomisados) }}</strong>
              </div>
            </div>
          </section>
        </div>

        <footer class="balanza-form-footer">
          <button class="secondary-action" type="button" @click="goToList">Cancelar</button>
          <button
            v-if="esViaUno && dteEnviado"
            class="secondary-action"
            type="button"
            :disabled="cargando || guardando"
            @click="goToRemito"
          >
            {{
              remito?.vinculadoEn
                ? 'Ver remito de compra'
                : remito?.recepcionConfirmadaEn
                  ? 'Reintentar remito'
                  : 'Generar remito de compra'
            }}
          </button>
          <button class="primary-action" type="submit" :disabled="cargando || guardando">
            <Save :size="19" />
            {{ saveLabel }}
          </button>
        </footer>
      </q-form>
    </div>
  </q-page>
</template>

<script setup>
import PageHeader from '@/components/PageHeader.vue'
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Save, X } from '@lucide/vue'
import NonNegativeInput from '@/components/NonNegativeInput.vue'
import TruckAlert from '@/components/TruckAlert.vue'
import TruckSteps from '@/components/TruckSteps.vue'
import { useCamiones } from '@/composables/useCamiones'
import { useLeaveGuard } from '@/composables/useLeaveGuard'
import {
  calculateTruckMetrics,
  formatBirds,
  formatKg,
  formatPercent,
} from '@/utils/truckCalculations'
import {
  emptyTruckForm,
  friendlySapMessage,
  truckClassificationKey,
  truckStatusKey,
} from '@/utils/balanza'

const route = useRoute()
const router = useRouter()
const form = reactive(emptyTruckForm())
const { obtenerCamion, guardarFaena: guardarFaenaApi } = useCamiones()
const cargando = ref(true)
const guardando = ref(false)
const remito = ref(null)
const error = ref('')
const sapAviso = ref(null)
const alertAnchor = ref(null)
const envioIniciado = ref(false)
const dteEnviado = ref(false)
const actualizacionSapPendiente = ref(false)
const datosDte = reactive({
  codigo: '',
  loteInterno: '',
  propiedadCarga: 'Y',
  fechaFaena: '',
})
const { takeSnapshot } = useLeaveGuard(
  () => ({ form, datosDte }),
  () => guardando.value,
)
const tieneDte = computed(() =>
  Boolean(form.comercial.documentos?.dte?.trim() || envioIniciado.value),
)
const esViaUno = computed(() => truckClassificationKey(form) === 'blanco')
const saveLabel = computed(() => {
  if (guardando.value) return 'Guardando…'
  if (actualizacionSapPendiente.value) return 'Guardar y reintentar SAP'
  if (envioIniciado.value && !dteEnviado.value) return 'Reintentar envío a SAP'
  if (tieneDte.value && !dteEnviado.value) return 'Guardar y enviar DTE a SAP'
  return 'Guardar faena'
})
const faltaProveedor = computed(
  () => tieneDte.value && !dteEnviado.value && !form.comercial.proveedorPollo?.codigo,
)
const opcionesPropiedad = [
  { label: 'Sí', value: 'Y' },
  { label: 'No', value: 'N' },
]
const obligatorio = (value) => Boolean(value) || 'Campo obligatorio'

function cargarDatosDte(dte) {
  if (!dte?.codigo && !dte?.envioPendiente) return
  for (const campo of Object.keys(datosDte)) datosDte[campo] = dte[campo] || ''
  envioIniciado.value = true
  dteEnviado.value = Boolean(dte.enviadoEn)
  actualizacionSapPendiente.value = Boolean(dte.actualizacionPendiente)
  if (dte.proveedorCodigo) {
    form.comercial.proveedorPollo = { codigo: dte.proveedorCodigo, nombre: dte.proveedorNombre }
  }
}

onMounted(async () => {
  try {
    const camion = await obtenerCamion(route.params.id)
    Object.assign(form, camion)
    remito.value = camion.sapRemito
    cargarDatosDte(camion.sapDte)
    datosDte.fechaFaena ||= form.fechas.ingreso.fecha
  } catch (exception) {
    error.value = exception.message
    goToList()
  } finally {
    cargando.value = false
    await nextTick()
    takeSnapshot()
  }
})

const formMetrics = computed(() => calculateTruckMetrics(form))

function goToRemito() {
  router.push({
    name: 'balanza-remito',
    params: { id: route.params.id },
    query: { volver: 'faena', returnTo: route.query.returnTo },
  })
}

function goToIngreso() {
  router.push({
    name: 'balanza-form1',
    params: { id: route.params.id },
    query: { returnTo: route.query.returnTo, volver: 'faena' },
  })
}

function preventEnterSubmit(event) {
  if (event.target.tagName === 'INPUT') event.preventDefault()
}

async function saveTruck() {
  if (cargando.value || guardando.value) return
  if (faltaProveedor.value) {
    alertAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return
  }
  guardando.value = true
  error.value = ''
  sapAviso.value = null
  try {
    const camion = await guardarFaenaApi(route.params.id, {
      ...form,
      sapDte:
        tieneDte.value && !dteEnviado.value
          ? {
              propiedadCarga: datosDte.propiedadCarga,
              proveedorCodigo: form.comercial.proveedorPollo?.codigo,
              fechaFaena: datosDte.fechaFaena || undefined,
            }
          : undefined,
    })
    cargarDatosDte(camion.sapDte)
    takeSnapshot()
    if (camion.envioDte) {
      const operacion = dteEnviado.value ? 'la actualización en SAP' : 'el envío del DTE a SAP'
      sapAviso.value = {
        title: `La faena se guardó, pero ${operacion} sigue pendiente`,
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

function goToList() {
  const returnTo = String(route.query.returnTo || '')
  router.push(returnTo.startsWith('/produccion/proceso') ? returnTo : '/balanza')
}

function kg(value) {
  return formatKg(value)
}

function pct(value) {
  return formatPercent(value)
}

function birds(value) {
  return formatBirds(value)
}
</script>
