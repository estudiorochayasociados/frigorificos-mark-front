<template>
  <q-page class="page-shell">
    <div class="page-content">
      <PageHeader
        class="balanza-form-header"
        :title="`Faena de ${form.comercial.marcaComercial?.nombre || ''}`"
        description="Carga rápida de horarios, novedades y resultados de línea."
      >
        <template v-if="dteEnviado" #title-aside>
          <span v-if="actualizacionSapPendiente" class="status-pill status-warning">
            Actualización SAP pendiente · {{ datosDte.codigo }}
          </span>
          <span v-else class="status-pill status-success"
            >Enviado a SAP · {{ datosDte.codigo }}</span
          >
          <span v-if="remito?.vinculadoEn" class="status-pill status-success">
            Remito SAP · {{ remito.docNum }}
          </span>
          <span v-else-if="remito?.recepcionConfirmadaEn" class="status-pill status-warning">
            {{ remito.docNum ? 'Vínculo del remito pendiente' : 'Remito SAP pendiente' }}
          </span>
        </template>
        <template #actions
          ><button class="secondary-action" type="button" @click="goToList">
            <X :size="18" /> Cerrar
          </button></template
        >
      </PageHeader>

      <q-form class="balanza-form" @submit.prevent="saveTruck">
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
            <div v-if="faltaProveedor" class="row items-center q-gutter-sm q-mt-sm">
              <span>Seleccioná el proveedor de pollo vivo en Ingreso antes de enviar el DTE.</span>
              <button type="button" class="secondary-action" @click="goToIngreso">
                Abrir Ingreso
              </button>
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
            {{
              guardando
                ? 'Guardando…'
                : actualizacionSapPendiente
                  ? 'Guardar y reintentar SAP'
                  : envioIniciado && !dteEnviado
                    ? 'Reintentar envío'
                    : 'Guardar faena'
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
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Save, X } from '@lucide/vue'
import NonNegativeInput from '@/components/NonNegativeInput.vue'
import { useCamiones } from '@/composables/useCamiones'
import { calculateTruckMetrics, formatKg, formatPercent } from '@/utils/truckCalculations'
import { emptyTruckForm, truckClassificationKey } from '@/utils/balanza'

const route = useRoute()
const router = useRouter()
const form = reactive(emptyTruckForm())
const { obtenerCamion, guardarFaena: guardarFaenaApi } = useCamiones()
const cargando = ref(true)
const guardando = ref(false)
const remito = ref(null)
const error = ref('')
const envioIniciado = ref(false)
const dteEnviado = ref(false)
const actualizacionSapPendiente = ref(false)
const datosDte = reactive({
  codigo: '',
  loteInterno: '',
  propiedadCarga: 'Y',
  fechaFaena: '',
})
const tieneDte = computed(() =>
  Boolean(form.comercial.documentos?.dte?.trim() || envioIniciado.value),
)
const esViaUno = computed(() => truckClassificationKey(form) === 'blanco')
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
    query: { returnTo: route.query.returnTo },
  })
}

async function saveTruck() {
  if (cargando.value || guardando.value) return
  if (faltaProveedor.value) {
    error.value = 'Seleccioná el proveedor de pollo vivo en Ingreso antes de enviar el DTE.'
    return
  }
  guardando.value = true
  error.value = ''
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
    if (camion.envioDte) {
      const operacion = dteEnviado.value ? 'La actualización en SAP' : 'El envío del DTE'
      error.value = `La faena se guardó. ${operacion} sigue pendiente. ${camion.envioDte.mensaje}`
      return
    }
    goToList()
  } catch (exception) {
    error.value = exception.message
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
</script>
