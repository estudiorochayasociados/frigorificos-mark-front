const authTokenKey = 'mark-auth-token'
const accountKey = 'mark-auth-account'

let revision = 0

export function currentSession() {
  return { token: localStorage.getItem(authTokenKey), revision }
}

export function isCurrentSession(session) {
  return session.revision === revision && session.token === localStorage.getItem(authTokenKey)
}

export function saveSession({ token, cuenta }) {
  revision += 1
  localStorage.setItem(accountKey, JSON.stringify(cuenta))
  localStorage.setItem(authTokenKey, token)
}

export function clearSession() {
  revision += 1
  localStorage.removeItem(authTokenKey)
  localStorage.removeItem(accountKey)
}

export function currentAccount() {
  try {
    return JSON.parse(localStorage.getItem(accountKey) || 'null')
  } catch {
    return null
  }
}

export function tokenIsValid() {
  const { token } = currentSession()
  if (!token) return false

  try {
    const payload = token.split('.')[1]
    const normalizedPayload = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decodedPayload = atob(
      normalizedPayload.padEnd(Math.ceil(normalizedPayload.length / 4) * 4, '='),
    )
    const { exp } = JSON.parse(decodedPayload)
    return Number.isFinite(exp) && exp * 1000 > Date.now()
  } catch {
    return false
  }
}

const etiquetasRol = { admin: 'Administrador', operador: 'Operador', balanza: 'Balanza', empaque: 'Empaque' }

export function roleLabel(rol) {
  return etiquetasRol[rol] || 'Usuario'
}

export function areaHome(account) {
  return account?.rol === 'empaque' ? '/produccion' : '/balanza'
}

export function canAccessExpedition(account) {
  return account?.nombre?.trim().toLocaleLowerCase('es-AR') === 'facundo rocha'
}
