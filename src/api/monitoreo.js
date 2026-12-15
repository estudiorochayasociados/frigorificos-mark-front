import { apiRequest } from './client'

function queryString(params) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}

export function obtenerResumenMonitoreo(params, signal) {
  return apiRequest(`/monitoreo/resumen${queryString(params)}`, { signal })
}

export function listarSolicitudesMonitoreo(params, signal) {
  return apiRequest(`/monitoreo/solicitudes${queryString(params)}`, { signal })
}

export function listarEventosMonitoreo(params, signal) {
  return apiRequest(`/monitoreo/eventos${queryString(params)}`, { signal })
}
