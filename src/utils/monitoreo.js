const TIME_ZONE = 'America/Argentina/Buenos_Aires'

export const PERIODS = [
  { value: '1h', label: 'Última hora', ms: 3600000 },
  { value: '24h', label: 'Últimas 24 horas', ms: 86400000 },
  { value: '7d', label: 'Últimos 7 días', ms: 7 * 86400000 },
  { value: '14d', label: 'Últimos 14 días', ms: 14 * 86400000 },
]

export const LEVELS = [
  { value: 'info', label: 'Info' },
  { value: 'warn', label: 'Advertencia' },
  { value: 'error', label: 'Error' },
  { value: 'fatal', label: 'Fatal' },
]

export const FILTER_KEYS = [
  'q',
  'nivel',
  'estado',
  'resultado',
  'metodo',
  'ruta',
  'modulo',
  'usuarioId',
  'requestId',
  'executionId',
  'incluirMonitoreo',
]

export const FILTER_LABELS = {
  q: 'Búsqueda',
  nivel: 'Nivel',
  estado: 'Estado',
  resultado: 'Resultado',
  metodo: 'Método',
  ruta: 'Ruta',
  modulo: 'Módulo',
  usuarioId: 'Usuario',
  requestId: 'Solicitud',
  executionId: 'Ejecución',
  incluirMonitoreo: 'Incluye monitoreo',
}

const dateTimeFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})
const fullFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: TIME_ZONE,
  dateStyle: 'medium',
  timeStyle: 'medium',
  hour12: false,
})
const hourFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
const dayFormat = new Intl.DateTimeFormat('es-AR', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
})

export function formatDateTime(value) {
  return value ? dateTimeFormat.format(new Date(value)) : '-'
}

export function formatFullDateTime(value) {
  return value ? fullFormat.format(new Date(value)) : '-'
}

export function formatBucket(value, unit) {
  if (!value) return ''
  const date = new Date(value)
  return unit === 'day'
    ? dayFormat.format(date)
    : `${dayFormat.format(date)} ${hourFormat.format(date)}`
}

export function formatDuration(ms) {
  if (!Number.isFinite(ms)) return '-'
  if (ms < 1000) return `${Math.round(ms)} ms`
  return `${(ms / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} s`
}

export function formatCount(value) {
  return Number(value || 0).toLocaleString('es-AR')
}

export function userLabel(record) {
  if (record.usuario?.nombre) return record.usuario.nombre
  return record.tipo === 'solicitud' ? 'Anónimo' : 'Sistema'
}

// Tono visual de un registro: la solicitud completada no implica éxito de negocio.
export function recordTone(record) {
  if (record.estadoHttp >= 500 || ['error', 'fatal'].includes(record.nivel)) return 'danger'
  if (record.estadoHttp >= 400 || record.resultado === 'interrumpida' || record.nivel === 'warn') {
    return 'warn'
  }
  return 'ok'
}

export function statusLabel(record) {
  if (record.resultado === 'interrumpida') return 'Interrumpida'
  return record.estadoHttp ? String(record.estadoHttp) : '-'
}

export function levelLabel(level) {
  return LEVELS.find((item) => item.value === level)?.label || level
}

export function periodRange(period, now = Date.now()) {
  const ms = (PERIODS.find((item) => item.value === period) || PERIODS[1]).ms
  return { desde: new Date(now - ms).toISOString(), hasta: new Date(now).toISOString() }
}

// Completa los intervalos sin tráfico para que el gráfico muestre huecos reales.
export function fillSeries(points, intervalMs, desde, hasta) {
  if (!intervalMs) return []
  const byStart = new Map(points.map((point) => [new Date(point.inicio).getTime(), point]))
  const first = Math.floor(new Date(desde).getTime() / intervalMs) * intervalMs
  const last = new Date(hasta).getTime()
  const filled = []
  for (let start = first; start <= last && filled.length < 400; start += intervalMs) {
    const point = byStart.get(start)
    filled.push({
      inicio: new Date(start).toISOString(),
      total: point?.total || 0,
      rechazos4xx: point?.rechazos4xx || 0,
      errores5xx: point?.errores5xx || 0,
      interrumpidas: point?.interrumpidas || 0,
    })
  }
  return filled
}
