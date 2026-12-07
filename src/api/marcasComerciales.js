import { apiRequest } from './client'

export function listarMarcasComerciales() {
  return apiRequest('/marcas-comerciales')
}

export function listarCatalogoMarcasSap() {
  return apiRequest('/marcas-comerciales/catalogo-sap')
}

export function sincronizarMarcasSap() {
  return apiRequest('/marcas-comerciales/sincronizar-sap', { method: 'POST' })
}

export function crearMarcaComercial(datos) {
  return apiRequest('/marcas-comerciales', { method: 'POST', body: JSON.stringify(datos) })
}

export function actualizarMarcaComercial(id, datos) {
  return apiRequest(`/marcas-comerciales/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  })
}

export function eliminarMarcaComercial(id) {
  return apiRequest(`/marcas-comerciales/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
