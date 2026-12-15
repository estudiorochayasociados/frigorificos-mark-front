import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  listarEventosMonitoreo,
  listarSolicitudesMonitoreo,
  obtenerResumenMonitoreo,
} from '@/api/monitoreo'
import { FILTER_KEYS, PERIODS, periodRange } from '@/utils/monitoreo'

const REFRESH_MS = 30000

export function useMonitoreo() {
  const route = useRoute()
  const router = useRouter()
  const basePath = route.path

  const view = computed(() => (route.query.vista === 'resumen' ? 'resumen' : 'registros'))
  const kind = computed(() => (route.query.tipo === 'eventos' ? 'eventos' : 'solicitudes'))
  const period = computed(() =>
    PERIODS.some((item) => item.value === route.query.p) ? route.query.p : '24h',
  )
  const filters = computed(() =>
    Object.fromEntries(
      FILTER_KEYS.filter((key) => typeof route.query[key] === 'string' && route.query[key]).map(
        (key) => [key, route.query[key]],
      ),
    ),
  )

  const records = ref([])
  const nextCursor = ref(null)
  const summary = ref(null)
  const loading = ref(false)
  const loadingMore = ref(false)
  const error = ref('')
  const range = ref(periodRange('24h'))
  const updatedAt = ref(null)
  const autoRefresh = ref(false)

  let controller
  let sequence = 0
  let timer

  function paramsForRequest() {
    return { ...filters.value, ...range.value }
  }

  function setQuery(patch) {
    const next = { ...route.query, ...patch }
    for (const key of Object.keys(next)) {
      if (next[key] === '' || next[key] === undefined || next[key] === null) delete next[key]
    }
    router.replace({ query: next })
  }

  function setFilters(patch) {
    setQuery(patch)
  }

  function removeFilter(key) {
    setQuery({ [key]: undefined })
  }

  function clearFilters() {
    const next = { ...route.query }
    for (const key of FILTER_KEYS) delete next[key]
    router.replace({ query: next })
  }

  async function load({ silent = false } = {}) {
    controller?.abort()
    const current = new AbortController()
    controller = current
    const id = ++sequence
    if (!silent) {
      loading.value = true
      records.value = []
      nextCursor.value = null
      summary.value = null
    }
    error.value = ''
    range.value = periodRange(period.value)
    try {
      const params = paramsForRequest()
      if (view.value === 'resumen') {
        const data = await obtenerResumenMonitoreo(params, current.signal)
        if (id !== sequence) return
        summary.value = data
      } else {
        const list = kind.value === 'eventos' ? listarEventosMonitoreo : listarSolicitudesMonitoreo
        const data = await list(params, current.signal)
        if (id !== sequence) return
        records.value = data.data
        nextCursor.value = data.nextCursor
      }
      updatedAt.value = new Date()
    } catch (failure) {
      if (failure.name === 'AbortError' || id !== sequence) return
      error.value = failure.message || 'No se pudo cargar el monitoreo.'
    } finally {
      if (id === sequence) loading.value = false
    }
  }

  async function loadMore() {
    if (!nextCursor.value || loadingMore.value) return
    const current = controller
    const id = sequence
    loadingMore.value = true
    try {
      const list = kind.value === 'eventos' ? listarEventosMonitoreo : listarSolicitudesMonitoreo
      const data = await list({ ...paramsForRequest(), cursor: nextCursor.value }, current?.signal)
      if (id !== sequence) return
      records.value = [...records.value, ...data.data]
      nextCursor.value = data.nextCursor
    } catch (failure) {
      if (failure.name !== 'AbortError' && id === sequence) error.value = failure.message
    } finally {
      loadingMore.value = false
    }
  }

  // La actualización automática solo reemplaza la primera página y se pausa si el usuario ya paginó.
  function tick() {
    if (document.visibilityState !== 'visible' || loading.value || loadingMore.value) return
    if (view.value === 'registros' && records.value.length > 50) return
    void load({ silent: true })
  }

  function stopTimer() {
    clearInterval(timer)
    timer = undefined
  }

  watch(autoRefresh, (enabled) => {
    stopTimer()
    if (enabled) timer = setInterval(tick, REFRESH_MS)
  })
  watch(
    () => route.query,
    () => {
      if (route.path === basePath) void load()
    },
  )
  onMounted(() => void load())
  onBeforeUnmount(() => {
    controller?.abort()
    stopTimer()
  })

  return {
    view,
    kind,
    period,
    filters,
    records,
    nextCursor,
    summary,
    loading,
    loadingMore,
    error,
    range,
    updatedAt,
    autoRefresh,
    setQuery,
    setFilters,
    removeFilter,
    clearFilters,
    load,
    loadMore,
  }
}
