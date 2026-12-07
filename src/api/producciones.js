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
  params.set('soloNuevas', 'true')
  return apiRequest(`/producciones/materia-prima-sap?${params}`, { signal })
}

export function crearProduccion(datos) {
  return apiRequest('/producciones', {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

export function confirmarIngreso(id) {
  return apiRequest(`/producciones/${encodeURIComponent(id)}/ingreso`, {
    method: 'PATCH',
    body: JSON.stringify({}),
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
