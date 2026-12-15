<template>
  <q-page class="page-shell">
    <div class="page-content">
      <PageHeader
        class="balanza-form-header"
        title="Remito de compra"
        description="Recepción del camión y registro del remito en SAP."
      >
        <template #title-aside>
          <span v-if="remito?.vinculadoEn" class="status-pill status-success">
            {{ numeroRemitoIngreso ? 'Remito · ' + numeroRemitoIngreso : 'Remito vinculado' }}
          </span>
          <span v-else-if="remito?.recepcionConfirmadaEn" class="status-pill status-warning">
            {{ remito.docEntry ? 'Vínculo del remito pendiente' : 'Remito SAP pendiente' }}
          </span>
        </template>
        <template #actions>
          <button
            aria-label="Cerrar"
            class="secondary-action"
            type="button"
            :disabled="guardando"
            @click="volver"
          >
            <X :size="18" /> <span class="action-label">Cerrar</span>
          </button>
        </template>
      </PageHeader>

      <TruckSteps
        v-if="camion"
        current="remito"
        :id="String(route.params.id)"
        via1
        :faena-done="truckStatusKey(camion) === 'faeneado'"
        :dte-sent="Boolean(camion.sapDte?.enviadoEn)"
        :remito-done="Boolean(remito?.vinculadoEn)"
      />

      <p v-if="cargando" role="status">Cargando camión…</p>
      <div v-else-if="!camion && error" role="alert">
        <p>{{ error }}</p>
        <button type="button" class="secondary-action" @click="cargarCamion">Reintentar</button>
      </div>
      <q-form v-else-if="camion" class="balanza-form" @submit.prevent="guardarRemito">
        <div class="balanza-form-body balanza-form-body--two-cols">
          <section class="form-section">
            <div class="form-section-heading">
              <span>1</span>
              <div><h3>Camión y DTE</h3></div>
            </div>
            <div class="form-grid form-grid--dialog">
              <q-input
                :model-value="camion.vehiculo.chasis"
                label="Patente chasis"
                readonly
                outlined
                dense
              />
              <q-input
                :model-value="camion.comercial.documentos?.dte"
                label="Número de DTE"
                readonly
                outlined
                dense
              />
              <q-input
                v-if="camion.comercial.ordenCompra?.docEntry"
                :model-value="camion.comercial.ordenCompra.docNum ? 'OC ' + camion.comercial.ordenCompra.docNum : 'Vinculada'"
                label="Orden de compra"
                readonly
                outlined
                dense
              />
              <q-input
                v-for="campo in camposDocumento"
                :key="campo.label"
                :model-value="campo.valor"
                :label="campo.label"
                readonly
                outlined
                dense
              />
            </div>
            <p v-if="cargandoDatosSap" class="q-mt-sm" role="status">
              Consultando los datos del remito…
            </p>
            <div v-else-if="errorDatosSap" class="q-mt-sm" role="alert">
              <p class="text-negative">{{ errorDatosSap }}</p>
              <button class="secondary-action" type="button" @click="cargarDatosSap">
                Volver a consultar los datos
              </button>
            </div>
          </section>

          <section class="form-section">
            <div class="form-section-heading">
              <span>2</span>
              <div><h3>Recepción y envío a SAP</h3></div>
            </div>
            <div v-if="linea" class="form-grid form-grid--dialog q-mb-md">
              <q-select
                v-model="articulo"
                :options="opcionesProducto"
                emit-value
                map-options
                :readonly="Boolean(remito?.docEntry || remito?.altaIncierta)"
                :disable="guardando"
                label="Tipo de producto (ItemCode)"
                outlined
                dense
                @update:model-value="precio = ''"
              />
              <q-input
                v-for="campo in camposLinea"
                :key="campo.label"
                :model-value="campo.valor"
                :label="campo.label"
                readonly
                outlined
                dense
              />
              <q-input
                v-if="(remito?.docEntry || remito?.altaIncierta) && datosSap.PointOfIssueCode"
                :model-value="datosSap.PointOfIssueCode"
                label="Punto de venta"
                readonly
                outlined
                dense
              />
              <q-input
                v-if="remito?.docEntry || remito?.altaIncierta"
                :model-value="linea.UnitPrice ?? 'Último precio de compra'"
                label="Precio unitario neto (UnitPrice)"
                readonly
                outlined
                dense
              />
            </div>
            <p v-if="remito?.vinculadoEn">
              El remito está vinculado al DTE en SAP.
            </p>
            <p v-else-if="!habilitado">
              El remito requiere un camión de Vía 1 con el DTE enviado a SAP.
            </p>
            <p v-else-if="remito?.docEntry">
              El remito ya está creado en SAP. Falta vincularlo al DTE.
            </p>
            <p v-else-if="remito?.altaIncierta">
              El alta anterior quedó pendiente. Podés consultar SAP para recuperar el remito.
            </p>
            <template v-else>
              <q-input
                v-if="datosSap"
                v-model.trim="puntoVenta"
                label="Punto de venta"
                maxlength="5"
                :rules="[validarPuntoVenta]"
                :disable="guardando"
                outlined
                dense
              />
              <q-input
                v-model="precio"
                type="number"
                min="0"
                step="any"
                label="Precio unitario neto (UnitPrice)"
                :hint="
                  articulo !== linea?.ItemCode
                    ? 'Ingresá el precio del producto seleccionado.'
                    : datosSap?.priceWarning ||
                  (datosSap?.lastPurchasePrice
                    ? `Último precio de compra SAP · ${datosSap.lastPurchasePrice.currency} · ${datosSap.lastPurchasePrice.date}`
                    : 'Ingresá el precio unitario neto.')
                "
                :rules="articulo !== linea?.ItemCode ? [validarPrecioProducto] : []"
                :disable="guardando"
                outlined
                dense
              />
            </template>
            <p v-if="error" class="text-negative q-mt-md q-mb-none" role="alert">{{ error }}</p>
          </section>
        </div>
        <footer class="balanza-form-footer">
          <button class="secondary-action" type="button" :disabled="guardando" @click="volver">
            Volver
          </button>
          <button
            v-if="habilitado && !remito?.vinculadoEn"
            class="primary-action"
            type="submit"
            :disabled="guardando || !(datosSap || remito?.docEntry || remito?.altaIncierta)"
          >
            <Save :size="19" /> {{ guardando ? 'Procesando…' : accion }}
          </button>
        </footer>
      </q-form>
    </div>
  </q-page>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Save, X } from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import TruckSteps from '@/components/TruckSteps.vue'
import { generarRemito, obtenerCamion, previsualizarRemito } from '@/api/camiones'
import { truckClassificationKey, truckStatusKey } from '@/utils/balanza'

const route = useRoute()
const router = useRouter()
const camion = ref(null)
const error = ref('')
const cargando = ref(true)
const guardando = ref(false)
const precio = ref('')
const articulo = ref('')
const puntoVenta = ref('')
const datosSap = ref(null)
const cargandoDatosSap = ref(false)
const errorDatosSap = ref('')
const remito = computed(() => camion.value?.sapRemito)
const numeroRemitoIngreso = computed(() => camion.value?.comercial?.documentos?.remito?.trim())
const linea = computed(() => datosSap.value?.DocumentLines[0])
const opcionesProducto = [
  { value: '10000', label: 'Pollo vivo propio (10000)' },
  { value: '10001', label: 'Pollo vivo de terceros (10001)' },
]
const camposDocumento = computed(() => {
  if (!datosSap.value) return []
  const { CardCode, DocDate, TaxDate, NumAtCard, Comments } = datosSap.value
  const { proveedorCodigo, proveedorNombre } = camion.value?.sapDte || {}
  return [
    {
      label: 'Proveedor (CardCode)',
      valor:
        proveedorCodigo === CardCode && proveedorNombre
          ? `${proveedorNombre} (${CardCode})`
          : CardCode,
    },
    { label: 'Referencia del proveedor (NumAtCard)', valor: NumAtCard },
    { label: 'Fecha de contabilización (DocDate)', valor: DocDate },
    { label: 'Fecha fiscal (TaxDate)', valor: TaxDate },
    { label: 'Comentarios (Comments)', valor: Comments },
  ]
})
const camposLinea = computed(() => {
  const { WarehouseCode, Quantity, U_C_KG, BatchNumbers } = linea.value
  const [lote] = BatchNumbers
  return [
    { label: 'Almacén (WarehouseCode)', valor: WarehouseCode },
    { label: 'Aves de origen (Quantity)', valor: Quantity },
    { label: 'Kilos netos de planta (U_C_KG)', valor: U_C_KG },
    { label: 'Lote interno (BatchNumber)', valor: lote.BatchNumber },
    { label: 'Aves asignadas al lote', valor: lote.Quantity },
  ]
})
const habilitado = computed(
  () =>
    truckClassificationKey(camion.value) === 'blanco' && Boolean(camion.value.sapDte?.enviadoEn),
)
const accion = computed(() => {
  if (remito.value?.docEntry) return 'Reintentar vínculo'
  if (remito.value?.altaIncierta) return 'Consultar remito en SAP'
  return 'Confirmar y generar'
})

function validarPrecioProducto(valor) {
  return (valor !== null && valor !== '' && Number.isFinite(Number(valor)) && Number(valor) >= 0) ||
    'Ingresá el precio del producto seleccionado.'
}

function validarPuntoVenta(valor) {
  return (valor && valor.length <= 5) || 'El punto de venta debe tener entre 1 y 5 caracteres.'
}

async function cargarCamion() {
  const id = route.params.id
  camion.value = null
  articulo.value = ''
  precio.value = ''
  puntoVenta.value = ''
  datosSap.value = null
  errorDatosSap.value = ''
  cargandoDatosSap.value = false
  error.value = ''
  cargando.value = true
  try {
    const registro = await obtenerCamion(id)
    if (route.params.id === id) {
      camion.value = registro
      if (habilitado.value) void cargarDatosSap()
    }
  } catch (exception) {
    if (route.params.id === id) error.value = exception.message
  } finally {
    if (route.params.id === id) cargando.value = false
  }
}

async function cargarDatosSap() {
  const id = camion.value.id
  cargandoDatosSap.value = true
  errorDatosSap.value = ''
  try {
    const registro = await previsualizarRemito(id)
    if (camion.value?.id === id) {
      if (!datosSap.value) {
        puntoVenta.value = registro.PointOfIssueCode ?? ''
        precio.value = registro.DocumentLines?.[0]?.UnitPrice ?? ''
      }
      if (!datosSap.value || remito.value?.docEntry || remito.value?.altaIncierta) {
        articulo.value = registro.DocumentLines?.[0]?.ItemCode ?? ''
      }
      datosSap.value = registro
    }
  } catch (exception) {
    if (camion.value?.id === id) errorDatosSap.value = exception.message
  } finally {
    if (camion.value?.id === id) cargandoDatosSap.value = false
  }
}

watch(() => route.params.id, cargarCamion, { immediate: true })

async function guardarRemito() {
  if (!habilitado.value || remito.value?.vinculadoEn || guardando.value) return
  const id = camion.value.id
  const reintento = remito.value?.docEntry || remito.value?.altaIncierta
  if (!reintento && !datosSap.value) return
  const datos = reintento
    ? {}
    : {
        recepcionConfirmada: true,
        puntoVenta: puntoVenta.value,
        articulo: articulo.value,
        precioUnitarioNeto:
          precio.value == null || precio.value === '' ? null : Number(precio.value),
      }
  guardando.value = true
  error.value = ''
  try {
    const registro = await generarRemito(id, datos)
    if (camion.value?.id === id) {
      camion.value = registro
      error.value = registro.envioRemito?.mensaje || ''
      if (registro.sapRemito?.docEntry || registro.sapRemito?.altaIncierta) void cargarDatosSap()
    }
  } catch (exception) {
    if (camion.value?.id === id) error.value = exception.message
  } finally {
    guardando.value = false
  }
}

function volver() {
  const returnTo = route.query.returnTo
  if (
    route.query.volver === 'produccion' &&
    typeof returnTo === 'string' &&
    returnTo.startsWith('/produccion/proceso?')
  ) {
    router.push(returnTo)
    return
  }
  if (route.query.volver === 'faena') {
    router.push({
      name: 'balanza-form2',
      params: { id: route.params.id },
      query: { returnTo: route.query.returnTo },
    })
    return
  }
  router.push({ path: '/balanza', query: { desde: route.query.desde, hasta: route.query.hasta } })
}
</script>
