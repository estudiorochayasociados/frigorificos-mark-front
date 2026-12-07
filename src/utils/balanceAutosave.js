import { currentSession, isCurrentSession } from './session.js'

export function createBalanceAutosave(saveBalance, onError) {
  const pending = new Map()
  let timer
  let writing = Promise.resolve()

  function flush() {
    clearTimeout(timer)
    if (pending.size === 0) return writing

    writing = writing.then(async () => {
      for (const [id, draft] of [...pending]) {
        if (pending.get(id) !== draft) continue
        if (!isCurrentSession(draft.session)) {
          pending.delete(id)
          continue
        }

        try {
          await saveBalance(id, draft.values)
          if (pending.get(id) === draft) pending.delete(id)
        } catch (error) {
          if (isCurrentSession(draft.session) && pending.get(id) === draft) onError(error)
        }
      }
    })
    return writing
  }

  function schedule({ id, general, lines }) {
    const values = JSON.parse(JSON.stringify({ general, lines }))
    pending.set(id, { session: currentSession(), values })
    clearTimeout(timer)
    timer = setTimeout(flush, 350)
  }

  function draftFor(id) {
    const draft = pending.get(id)
    return draft && isCurrentSession(draft.session)
      ? JSON.parse(JSON.stringify(draft.values))
      : null
  }

  function discard(id) {
    pending.delete(id)
  }

  return { schedule, flush, draftFor, discard }
}
