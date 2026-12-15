<template>
  <q-dialog
    :model-value="Boolean(record)"
    position="right"
    :maximized="$q.screen.lt.sm"
    @update:model-value="!$event && emit('close')"
  >
    <q-card v-if="record" class="monitoring-detail" role="dialog" aria-label="Detalle del registro">
      <header class="monitoring-detail__head">
        <div>
          <span
            :class="['status-pill', 'monitoring-pill', `monitoring-pill--${recordTone(record)}`]"
          >
            {{ record.tipo === 'solicitud' ? statusLabel(record) : levelLabel(record.nivel) }}
          </span>
          <h2>
            {{ record.tipo === 'solicitud' ? `${record.metodo} ${record.ruta}` : record.evento }}
          </h2>
          <small>{{ formatFullDateTime(record.fecha) }}</small>
        </div>
        <button
          type="button"
          class="monitoring-detail__close"
          aria-label="Cerrar detalle"
          @click="emit('close')"
        >
          <X :size="20" />
        </button>
      </header>

      <div class="monitoring-detail__body">
        <p v-if="record.mensaje" class="monitoring-detail__message">{{ record.mensaje }}</p>

        <dl class="monitoring-detail__fields">
          <div>
            <dt>Tipo</dt>
            <dd>{{ record.tipo === 'solicitud' ? 'Solicitud HTTP' : 'Evento interno' }}</dd>
          </div>
          <div>
            <dt>Nivel</dt>
            <dd>{{ levelLabel(record.nivel) }}</dd>
          </div>
          <div v-if="record.evento">
            <dt>Evento</dt>
            <dd>
              <code>{{ record.evento }}</code>
            </dd>
          </div>
          <div v-if="record.modulo">
            <dt>Módulo</dt>
            <dd>{{ record.modulo }}</dd>
          </div>
          <div v-if="record.resultado">
            <dt>Resultado</dt>
            <dd>{{ record.resultado === 'completada' ? 'Completada' : 'Interrumpida' }}</dd>
          </div>
          <div v-if="record.duracionMs !== undefined">
            <dt>Duración</dt>
            <dd>{{ formatDuration(record.duracionMs) }}</dd>
          </div>
          <div>
            <dt>Usuario</dt>
            <dd>
              {{ userLabel(record)
              }}<small v-if="record.usuario?.rol"> · {{ record.usuario.rol }}</small>
            </dd>
          </div>
          <div v-if="record.erp">
            <dt>Integración</dt>
            <dd>{{ record.erp.proveedor }} · {{ record.erp.producto }}</dd>
          </div>
          <div v-if="record.requestId">
            <dt>ID de solicitud</dt>
            <dd>
              <code>{{ record.requestId }}</code>
            </dd>
          </div>
          <div v-if="record.executionId">
            <dt>ID de ejecución</dt>
            <dd>
              <code>{{ record.executionId }}</code>
            </dd>
          </div>
          <div v-if="record.resumen">
            <dt>Resumen</dt>
            <dd>
              {{
                Object.entries(record.resumen)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(' · ')
              }}
            </dd>
          </div>
          <div>
            <dt>Instancia</dt>
            <dd>{{ record.instancia }} · {{ record.entorno }}</dd>
          </div>
        </dl>

        <section v-if="record.error" class="monitoring-detail__error">
          <h3>Error</h3>
          <p>
            <strong>{{ record.error.nombre }}</strong> {{ record.error.mensaje }}
          </p>
          <details v-if="record.error.stack">
            <summary>Traza técnica</summary>
            <pre>{{ record.error.stack }}</pre>
          </details>
        </section>

        <div class="monitoring-detail__actions">
          <button
            v-if="record.requestId"
            class="secondary-action"
            type="button"
            @click="emit('filter', { requestId: record.requestId })"
          >
            Ver registros de esta solicitud
          </button>
          <button
            v-if="record.executionId"
            class="secondary-action"
            type="button"
            @click="emit('filter', { executionId: record.executionId })"
          >
            Ver registros de esta ejecución
          </button>
          <button
            v-if="record.usuario?.id"
            class="secondary-action"
            type="button"
            @click="emit('filter', { usuarioId: record.usuario.id })"
          >
            Ver actividad de este usuario
          </button>
        </div>

        <section v-if="record.requestId || record.executionId" class="monitoring-detail__related">
          <h3>Registros relacionados</h3>
          <p v-if="relatedLoading" role="status">Buscando…</p>
          <p v-else-if="relatedError" role="alert">{{ relatedError }}</p>
          <p v-else-if="!related.length">No hay otros registros vinculados.</p>
          <ul v-else>
            <li
              v-for="item in related"
              :key="item._id"
              :class="{ current: item._id === record._id }"
            >
              <button type="button" @click="emit('open', item)">
                <span
                  :class="[
                    'status-pill',
                    'monitoring-pill',
                    `monitoring-pill--${recordTone(item)}`,
                  ]"
                  >{{
                    item.tipo === 'solicitud' ? statusLabel(item) : levelLabel(item.nivel)
                  }}</span
                >
                <span>{{
                  item.tipo === 'solicitud' ? `${item.metodo} ${item.ruta}` : item.evento
                }}</span>
                <small>{{ formatDateTime(item.fecha) }}</small>
              </button>
            </li>
          </ul>
        </section>

        <details class="monitoring-detail__json">
          <summary>Registro completo (sanitizado)</summary>
          <pre>{{ json }}</pre>
        </details>
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { listarEventosMonitoreo, listarSolicitudesMonitoreo } from '@/api/monitoreo'
import {
  formatDateTime,
  formatDuration,
  formatFullDateTime,
  levelLabel,
  recordTone,
  statusLabel,
  userLabel,
} from '@/utils/monitoreo'

const props = defineProps({ record: { type: Object, default: null } })
const emit = defineEmits(['close', 'filter', 'open'])

const related = ref([])
const relatedLoading = ref(false)
const relatedError = ref('')
const json = computed(() => JSON.stringify(props.record, null, 2))
let controller

watch(
  () => props.record?._id,
  async () => {
    controller?.abort()
    related.value = []
    relatedError.value = ''
    const record = props.record
    if (!record || !(record.requestId || record.executionId)) return
    const current = new AbortController()
    controller = current
    relatedLoading.value = true
    const center = new Date(record.fecha).getTime()
    const params = {
      incluirMonitoreo: 'true',
      desde: new Date(center - 6 * 3600000).toISOString(),
      hasta: new Date(center + 3600000).toISOString(),
      ...(record.requestId ? { requestId: record.requestId } : { executionId: record.executionId }),
    }
    try {
      const [events, requests] = await Promise.all([
        listarEventosMonitoreo(params, current.signal),
        record.requestId ? listarSolicitudesMonitoreo(params, current.signal) : { data: [] },
      ])
      if (current.signal.aborted) return
      related.value = [...requests.data, ...events.data].sort(
        (left, right) => new Date(left.fecha) - new Date(right.fecha),
      )
    } catch (failure) {
      if (failure.name !== 'AbortError') relatedError.value = failure.message
    } finally {
      if (!current.signal.aborted) relatedLoading.value = false
    }
  },
  { immediate: true },
)
</script>
