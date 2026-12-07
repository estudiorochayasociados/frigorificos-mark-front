import { apiRequest } from './client'

export function iniciarSesion(correo, contrasena) {
  return apiRequest('/autenticacion/login', {
    method: 'POST',
    body: JSON.stringify({ correo, contrasena }),
  })
}
