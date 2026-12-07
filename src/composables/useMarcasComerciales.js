import { ref } from 'vue'
import {
  listarMarcasComerciales as consultar,
  crearMarcaComercial,
  actualizarMarcaComercial,
  eliminarMarcaComercial,
} from '@/api/marcasComerciales'

export function useMarcasComerciales() {
  const marcas = ref([])
  const cargando = ref(false)

  async function listarMarcasComerciales() {
    cargando.value = true
    try {
      marcas.value = await consultar()
      return marcas.value
    } finally {
      cargando.value = false
    }
  }

  return {
    marcas,
    cargando,
    listarMarcasComerciales,
    crearMarcaComercial,
    actualizarMarcaComercial,
    eliminarMarcaComercial,
  }
}
