import { apiRequest } from './client'

export function listarCuentas() {
  return apiRequest('/cuentas')
}

export function crearCuenta(datos) {
  return apiRequest('/cuentas', { method: 'POST', body: JSON.stringify(datos) })
}

export function actualizarCuenta(id, datos) {
  return apiRequest(`/cuentas/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  })
}

export function eliminarCuenta(id) {
  return apiRequest(`/cuentas/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
