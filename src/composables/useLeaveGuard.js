import { onBeforeRouteLeave } from 'vue-router'
import { Dialog } from 'quasar'

function confirmLeave() {
  return new Promise((resolve) => {
    Dialog.create({
      title: 'Salir sin guardar',
      message: 'Tenés cambios sin guardar. Si salís ahora, se pierden.',
      cancel: { label: 'Seguir editando', flat: true },
      ok: { label: 'Salir sin guardar', color: 'negative' },
      persistent: true,
      focus: 'cancel',
    })
      .onOk(() => resolve(true))
      .onCancel(() => resolve(false))
      .onDismiss(() => resolve(false))
  })
}

// Pide confirmación al abandonar un formulario con cambios sin guardar.
// `getState` devuelve los datos que se comparan; `isBusy` evita avisar mientras se guarda.
export function useLeaveGuard(getState, isBusy = () => false) {
  let snapshot = ''

  function takeSnapshot() {
    snapshot = JSON.stringify(getState())
  }

  onBeforeRouteLeave(() => {
    if (isBusy() || !snapshot || JSON.stringify(getState()) === snapshot) return true
    return confirmLeave()
  })

  return { takeSnapshot }
}
