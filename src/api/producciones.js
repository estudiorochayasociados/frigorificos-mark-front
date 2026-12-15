import { apiRequest } from './client'
import { dateQuery } from '@/utils/date'

export function listarProducciones(date, signal) {
  return apiRequest(`/producciones${dateQuery(date)}`, { signal })
}

export function obtenerProduccion(id) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}`)
}

export function listarMateriaPrimaSap(range, signal) {
  const params = new URLSearchParams(dateQuery(range))
  return apiRequest(`/producciones/materia-prima-sap?${params}`, { signal })
}

export function obtenerSobrantes(date, signal) {
  return apiRequest(`/producciones/sobrantes?${new URLSearchParams({ date })}`, { signal })
}

export function crearProduccion(datos) {
  return apiRequest('/producciones', {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

export function listarClientesSap(signal) {
  return apiRequest('/producciones/clientes-sap', { signal })
}

export function confirmarIngreso(id, truckIds) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/ingreso`, {
    method: 'PATCH',
    body: JSON.stringify({ truckIds }),
  })
}

export function verificarIngresoSap(id, signal) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/ingreso-sap`, { signal })
}

export function agregarCamiones(id, { truckIds, sapCodes }) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/camiones`, {
    method: 'PATCH',
    body: JSON.stringify({ truckIds, sapCodes }),
  })
}

export function confirmarProduccion(id, datos) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/produccion`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  })
}

export function cerrarProduccion(id, datos) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/cierre`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  })
}

export function generarOrdenesSap(id) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/ordenes-sap`, { method: 'POST' })
}

export function emitirMateriaPrimaSap(id) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/emision-sap`, { method: 'POST' })
}

export function prepararReciboSap(id, docEntry) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/ordenes-sap/${docEntry}/recibo`)
}

export function registrarReciboSap(id, docEntry, lines) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/ordenes-sap/${docEntry}/recibo`, {
    method: 'POST',
    body: JSON.stringify({ lines }),
  })
}
