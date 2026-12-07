import { onScopeDispose, ref } from 'vue'
import {
  actualizarCamion,
  crearCamion,
  eliminarCamion,
  guardarFaena,
  listarCamiones as consultarCamiones,
  obtenerCamion,
  ordenarCamiones as guardarOrden,
} from '@/api/camiones'

export function useCamiones() {
  const camiones = ref([])
  const cargando = ref(false)
  const error = ref('')
  let currentLoad = null

  function cancelarListado() {
    currentLoad?.abort()
    currentLoad = null
    cargando.value = false
  }

  onScopeDispose(cancelarListado)

  async function listarCamiones(fecha) {
    currentLoad?.abort()
    const load = new AbortController()
    currentLoad = load
    cargando.value = true
    error.value = ''
    try {
      const result = await consultarCamiones(fecha, load.signal)
      if (load.signal.aborted) throw new DOMException('La consulta se canceló.', 'AbortError')
      camiones.value = result
      return result
    } catch (exception) {
      if (!load.signal.aborted) error.value = exception.message
      throw exception
    } finally {
      if (currentLoad === load) cargando.value = false
    }
  }

  async function ordenarCamiones(ids, fecha) {
    const load = currentLoad
    const resultado = await guardarOrden(ids, fecha)
    if (load === currentLoad) camiones.value = resultado
    return resultado
  }

  return {
    camiones,
    cargando,
    error,
    cancelarListado,
    listarCamiones,
    obtenerCamion,
    crearCamion,
    actualizarCamion,
    guardarFaena,
    eliminarCamion,
    ordenarCamiones,
  }
}
