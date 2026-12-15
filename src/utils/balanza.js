import { isValidIsoDate } from './date.js'

export function loteSenasaPorFecha(fecha) {
  const fechaIso = String(fecha || '').trim()
  if (!isValidIsoDate(fechaIso)) return ''
  const anio = fechaIso.slice(0, 4)
  const diaDelAnio = 1 + (Date.parse(fechaIso) - Date.parse(`${anio}-01-01`)) / 86_400_000
  return `${String(diaDelAnio).padStart(3, '0')}${anio.slice(2)}`
}

export function emptyTruckForm() {
  return {
    id: null,
    comercial: {
      marcaComercialId: '',
      proveedorPollo: null,
      loteSenasa: '',
      documentos: { dte: '', remito: '' },
    },
    vehiculo: { chasis: '', acoplado: '' },
    pesos: {
      origen: { brutoKg: 0, taraKg: 0 },
      planta: { brutoKg: 0, taraKg: 0 },
      faena: { brutoKg: 0, netoKg: 0 },
    },
    aves: { origen: 0, planta: 0 },
    faena: {
      novedades: { muertas: 0, decomisadas: 0, decomisadasVisceras: 0, vacias: 0, plumas: 0 },
      confirmadaEn: null,
    },
    fechas: {
      ingreso: { fecha: new Date().toISOString().slice(0, 10), hora: '' },
      egreso: { fecha: '', hora: '' },
      inicioFaena: '',
      finFaena: '',
    },
    operacion: { ordenProduccion: 0, estado: 'registrado' },
  }
}

export function productionOrderFor(trucks, truck) {
  const order = Number(truck?.operacion?.ordenProduccion || 0)
  if (Number.isInteger(order) && order > 0) return order
  return trucks.findIndex((item) => item.id === truck.id) + 1
}

export function compareProductionOrder(trucks) {
  return (left, right) => {
    const orderDifference = productionOrderFor(trucks, left) - productionOrderFor(trucks, right)
    if (orderDifference) return orderDifference
    return `${left?.fechas?.ingreso?.fecha || ''} ${left?.fechas?.ingreso?.hora || ''}`.localeCompare(
      `${right?.fechas?.ingreso?.fecha || ''} ${right?.fechas?.ingreso?.hora || ''}`,
    )
  }
}

export function truckStatusKey(truck) {
  return truck?.operacion?.estado === 'faeneado' || truck?.faena?.confirmadaEn
    ? 'faeneado'
    : 'registrado'
}

export function truckStatusLabel(truck) {
  return truckStatusKey(truck) === 'faeneado' ? 'Faeneado' : 'Registrado'
}

export function truckStatusClass(truck) {
  return truckStatusKey(truck) === 'faeneado' ? 'status-success' : 'status-warning'
}

export function truckSapAlert(truck) {
  if (truck.sapDte?.envioPendiente || (truck.sapDte?.codigo && !truck.sapDte.enviadoEn)) {
    return 'Envío del DTE a SAP pendiente'
  }
  if (truck.sapDte?.actualizacionPendiente) return 'Actualización del DTE en SAP pendiente'
  if (truck.sapRemito?.recepcionConfirmadaEn && !truck.sapRemito.vinculadoEn) {
    return 'Remito de compra en SAP pendiente'
  }
  return ''
}

export function truckDteSapPending(truck) {
  return Boolean(
    truck?.sapDte?.envioPendiente ||
    (truck?.sapDte?.codigo && !truck.sapDte.enviadoEn) ||
    truck?.sapDte?.actualizacionPendiente,
  )
}

export function truckClassificationKey(truck) {
  return truck?.comercial?.documentos?.dte?.trim() ? 'blanco' : 'negro'
}

export function truckClassificationLabel(truck) {
  return truckClassificationKey(truck) === 'blanco' ? 'Vía 1' : 'Vía 2'
}

export function truckClassificationClass(truck) {
  return truckClassificationKey(truck) === 'blanco' ? 'status-neutral' : 'status-active'
}

export function truckDate(truck) {
  return new Date(`${truck?.fechas?.ingreso?.fecha}T00:00:00`).toLocaleDateString('es-AR')
}

const sapFieldLabels = {
  U_C_DTE: 'número de DTE',
  U_C_REMITO: 'remito del proveedor',
  U_C_PAT_CHASIS: 'patente de chasis',
  U_C_PAT_ACOPLA: 'patente de acoplado',
  U_C_FECHA_ING: 'fecha de ingreso',
  U_C_HORA_ING: 'hora de llegada',
  U_C_FECHA_EGR: 'fecha de egreso',
  U_C_HORA_EGR: 'hora de egreso',
  U_C_FECHA_FAENA: 'fecha de inicio de faena',
  U_C_HORA_FAENA: 'hora de inicio de faena',
  U_C_SIGLAS_LOTE: 'lote SENASA',
  U_C_MARCA: 'marca comercial',
  U_C_BRUTO_ORI: 'peso bruto de granja',
  U_C_TARA_ORI: 'tara de granja',
  U_C_BRUTO_PLANTA: 'peso bruto de planta',
  U_C_TARA_PLANTA: 'tara de planta',
  U_C_NETO_PLANTA: 'neto de planta',
  U_C_CAN_AVES: 'aves de granja',
  U_C_CAN_AVES_CONT: 'aves de planta',
  U_C_COMENTARIOS: 'comentarios del DTE',
  U_C_POLLOS_MUERTO: 'muertos',
  U_C_POLLOS_DECOMISADOS: 'decomisos',
  U_C_CARDCODE: 'proveedor de pollo vivo',
  U_C_CARDNAME: 'proveedor de pollo vivo',
  U_C_Propiedad: 'carga propia',
}

// Reemplaza los códigos de campo de SAP (U_C_*) por nombres que entiende el operador.
export function friendlySapMessage(message) {
  return String(message || '').replace(/U_C_[A-Za-z_]+/g, (code) => sapFieldLabels[code] || code)
}

const positiveInteger = (value, max = 9_999_999) =>
  Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= max

// Datos que exige SAP para enviar el DTE de un camión Vía 1. Solo informa: no bloquea el guardado.
export function sapReadinessChecklist(truck) {
  const origen = truck?.pesos?.origen || {}
  const planta = truck?.pesos?.planta || {}
  const netoPlanta = Number(planta.brutoKg || 0) - Number(planta.taraKg || 0)
  return [
    { label: 'Marca comercial', ok: Boolean(truck?.comercial?.marcaComercialId) },
    {
      label: 'Proveedor de pollo vivo',
      ok: Boolean(truck?.comercial?.proveedorPollo?.codigo || truck?.sapDte?.proveedorCodigo),
    },
    { label: 'Patente de chasis', ok: Boolean(truck?.vehiculo?.chasis?.trim()) },
    {
      label: 'Bruto y tara de granja (tara menor al bruto)',
      ok:
        positiveInteger(origen.brutoKg) &&
        positiveInteger(origen.taraKg) &&
        Number(origen.taraKg) < Number(origen.brutoKg),
    },
    {
      label: 'Bruto y tara de planta (neto mayor a 0)',
      ok: positiveInteger(planta.brutoKg) && positiveInteger(planta.taraKg) && netoPlanta >= 1,
    },
    { label: 'Aves de granja (1 a 99.999)', ok: positiveInteger(truck?.aves?.origen, 99_999) },
    { label: 'Aves de planta', ok: positiveInteger(truck?.aves?.planta, 9_999_999_999) },
  ]
}
