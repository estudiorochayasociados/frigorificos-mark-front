import { apiRequest } from './client'
import { dateQuery } from '@/utils/date'

export function listarCamiones(fecha, signal) {
  return apiRequest(`/camiones${dateQuery(fecha)}`, { signal })
}

export function obtenerCamion(id) {
  return apiRequest(`/camiones/${encodeURIComponent(id)}`)
}

export function listarOrdenesCompra(proveedor, signal) {
  return apiRequest('/camiones/ordenes-compra?' + new URLSearchParams({ proveedor }), { signal })
}

export function listarProveedoresPollo() {
  return apiRequest('/camiones/proveedores-pollo')
}

export function sincronizarProveedoresPollo() {
  return apiRequest('/camiones/proveedores-pollo/sincronizar-sap', { method: 'POST' })
}

export function crearCamion(datos) {
  return apiRequest('/camiones', { method: 'POST', body: JSON.stringify(truckPayload(datos)) })
}

export function actualizarCamion(id, datos) {
  return apiRequest(`/camiones/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(truckPayload(datos)),
  })
}

export function guardarFaena(id, datos) {
  return apiRequest(`/camiones/${encodeURIComponent(id)}/faena`, {
    method: 'PATCH',
    body: JSON.stringify({
      faena: {
        novedades: datos.faena?.novedades,
        comentariosDte: datos.faena?.comentariosDte,
      },
      sapDte: datos.sapDte,
      fechas: {
        inicioFaena: datos.fechas?.inicioFaena,
        finFaena: datos.fechas?.finFaena,
      },
    }),
  })
}

export function eliminarCamion(id) {
  return apiRequest(`/camiones/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function previsualizarRemito(id) {
  return apiRequest(`/camiones/${encodeURIComponent(id)}/remito-compra`)
}

export function generarRemito(id, datos) {
  return apiRequest(`/camiones/${encodeURIComponent(id)}/remito-compra`, {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

function truckPayload(datos) {
  return {
    comercial: {
      loteSenasa: datos.comercial?.loteSenasa,
      documentos: { ...datos.comercial?.documentos },
      ordenCompra: datos.comercial?.ordenCompra,
      marcaComercial: datos.comercial?.marcaComercialId,
      proveedorPollo: datos.comercial?.proveedorPollo
        ? { codigo: datos.comercial.proveedorPollo.codigo }
        : datos.comercial?.proveedorPollo,
    },
    vehiculo: { ...datos.vehiculo },
    pesos: {
      origen: { ...datos.pesos?.origen },
      planta: { ...datos.pesos?.planta },
      faena: { ...datos.pesos?.faena },
    },
    aves: { ...datos.aves },
    fechas: {
      ingreso: { ...datos.fechas?.ingreso },
      egreso: datos.fechas?.egreso ? { ...datos.fechas.egreso } : undefined,
    },
    operacion:
      Number(datos.operacion?.ordenProduccion || 0) > 0
        ? { ordenProduccion: Number(datos.operacion.ordenProduccion) }
        : {},
  }
}

export function ordenarCamiones(ids, fecha) {
  return apiRequest('/camiones/orden', {
    method: 'PATCH',
    body: JSON.stringify({ camionIds: ids, ...(fecha ? { date: fecha } : {}) }),
  })
}
