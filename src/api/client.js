import { clearSession, currentSession, isCurrentSession } from '@/utils/session'

const apiBaseUrl = import.meta.env.VITE_API_URL.trim().replace(/\/+$/, '')

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  const session = currentSession()
  if (session.token) headers.set('Authorization', `Bearer ${session.token}`)

  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers })
  const contentType = response.headers.get('content-type') || ''
  let data = null
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch (error) {
      if (response.ok) throw error
    }
  }

  if (!isCurrentSession(session)) {
    throw new DOMException('La sesión cambió durante la solicitud.', 'AbortError')
  }

  if (!response.ok) {
    const error = new Error(data?.mensaje || 'No se pudo completar la operación.')
    error.status = response.status
    error.code = data?.codigo

    if (response.status === 401 && session.token && path !== '/autenticacion/login') {
      clearSession()
      window.dispatchEvent(new Event('mark:session-invalid'))
    }

    throw error
  }

  return data
}
