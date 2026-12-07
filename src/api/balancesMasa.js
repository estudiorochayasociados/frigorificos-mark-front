import { apiRequest } from './client'
import { dateQuery } from '@/utils/date'

export function listarBalances(fecha, signal) {
  const query = dateQuery(fecha)
  return apiRequest(`/balances-masa${query}`, { signal })
}

export function crearBalance(datos) {
  return apiRequest('/balances-masa', {
    method: 'POST',
    body: JSON.stringify(datosBalance(datos)),
  })
}

export function actualizarBalance(id, datos) {
  return apiRequest(`/balances-masa/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(datosBalance(datos)),
  })
}

export function eliminarBalance(id) {
  return apiRequest(`/balances-masa/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

function datosBalance(datos) {
  if (datos?.general?.subproductsKg === undefined) return datos
  const { subproductsKg, ...general } = datos.general
  return { ...datos, general: { ...general, subproductosKg: subproductsKg } }
}
