import { ref } from 'vue'
import {
  listarCuentas as consultar,
  crearCuenta,
  actualizarCuenta,
  eliminarCuenta,
} from '@/api/cuentas'

export function useCuentas() {
  const cuentas = ref([])

  async function listarCuentas() {
    cuentas.value = await consultar()
    return cuentas.value
  }

  return { cuentas, listarCuentas, crearCuenta, actualizarCuenta, eliminarCuenta }
}
