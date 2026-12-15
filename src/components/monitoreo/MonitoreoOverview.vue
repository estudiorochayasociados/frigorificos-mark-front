<template>
  <section class="monitoring-overview">
    <div v-if="error" class="monitoring-state" role="alert">
      <AlertCircle :size="28" />
      <strong>No se pudo cargar el resumen</strong>
      <span>{{ error }}</span>
      <button class="secondary-action" type="button" @click="emit('retry')">Reintentar</button>
    </div>

    <div
      v-else-if="loading || !summary"
      class="monitoring-skeleton"
      role="status"
      aria-label="Cargando resumen"
    >
      <q-skeleton type="rect" class="monitoring-skeleton-tiles" />
      <q-skeleton type="rect" class="monitoring-skeleton-chart" />
    </div>

    <template v-else>
      <p class="monitoring-note">
        Muestra de <strong>{{ formatCount(summary.muestra) }}</strong> solicitudes entre
        {{ formatFullDateTime(summary.periodo.desde) }} y
        {{ formatFullDateTime(summary.periodo.hasta) }}. Actualizado
        {{ formatFullDateTime(summary.actualizadoEn) }}. Las métricas se calculan sobre los
        registros guardados; no incluyen health checks ni el propio monitoreo.
      </p>
      <p v-if="coverageWarning" class="monitoring-banner monitoring-banner--warn" role="status">
        <AlertCircle :size="16" /> {{ coverageWarning }}
      </p>
      <p v-if="queueWarning" class="monitoring-banner monitoring-banner--warn" role="status">
        <AlertCircle :size="16" /> {{ queueWarning }}
      </p>

      <div class="monitoring-tiles">
        <button
          v-for="tile in tiles"
          :key="tile.label"
          type="button"
          :class="['monitoring-tile', tile.tone && `monitoring-tile--${tile.tone}`]"
          :disabled="!tile.patch"
          @click="tile.patch && emit('drill', tile.patch)"
        >
          <span>{{ tile.label }}</span>
          <strong>{{ tile.value }}</strong>
          <small>{{ tile.hint }}</small>
        </button>
      </div>

      <section class="data-card monitoring-chart-card">
        <header>
          <h2>Tráfico en el período</h2>
          <ul class="monitoring-legend" aria-hidden="true">
            <li><i class="ok" /> Completadas</li>
            <li><i class="warn" /> Rechazos 4xx</li>
            <li><i class="danger" /> Errores 5xx</li>
            <li><i class="muted" /> Interrumpidas</li>
          </ul>
        </header>
        <svg
          v-if="bars.length"
          class="monitoring-chart"
          :viewBox="`0 0 ${chart.width} ${chart.height}`"
          preserveAspectRatio="none"
          role="img"
          :aria-label="`Solicitudes por intervalo: ${summary.muestra} en total, máximo ${chart.max} por intervalo.`"
        >
          <g v-for="bar in bars" :key="bar.inicio">
            <title>{{ bar.title }}</title>
            <rect
              v-if="bar.ok"
              class="ok"
              :x="bar.x"
              :y="bar.yOk"
              :width="bar.w"
              :height="bar.hOk"
            />
            <rect
              v-if="bar.r4"
              class="warn"
              :x="bar.x"
              :y="bar.yR4"
              :width="bar.w"
              :height="bar.hR4"
            />
            <rect
              v-if="bar.r5"
              class="danger"
              :x="bar.x"
              :y="bar.yR5"
              :width="bar.w"
              :height="bar.hR5"
            />
            <rect
              v-if="bar.ir"
              class="muted"
              :x="bar.x"
              :y="bar.yIr"
              :width="bar.w"
              :height="bar.hIr"
            />
          </g>
        </svg>
        <p v-else class="monitoring-empty-chart">Sin solicitudes en este período.</p>
        <footer v-if="bars.length">
          <span>{{ axis.first }}</span
          ><span>máx. {{ formatCount(chart.max) }} por intervalo</span><span>{{ axis.last }}</span>
        </footer>
      </section>

      <div class="monitoring-rankings">
        <section
          v-for="ranking in rankings"
          :key="ranking.title"
          class="data-card monitoring-ranking"
        >
          <h2>{{ ranking.title }}</h2>
          <ol v-if="ranking.rows.length">
            <li v-for="row in ranking.rows" :key="`${row.metodo}${row.ruta}`">
              <button type="button" @click="emit('drill', { ruta: row.ruta, metodo: row.metodo })">
                <span class="monitoring-method">{{ row.metodo }}</span>
                <code>{{ row.ruta }}</code>
                <span class="monitoring-ranking__value">{{ ranking.value(row) }}</span>
              </button>
            </li>
          </ol>
          <p v-else>Sin datos suficientes.</p>
        </section>
        <section class="data-card monitoring-ranking">
          <h2>Usuarios con más actividad</h2>
          <ol v-if="summary.usuarios.length">
            <li v-for="row in summary.usuarios" :key="row.id || 'anonimo'">
              <button
                type="button"
                :disabled="!row.id"
                @click="row.id && emit('drill', { usuarioId: row.id })"
              >
                <span>{{ row.nombre || 'Anónimo' }}</span>
                <span class="monitoring-ranking__value"
                  >{{ formatCount(row.total) }} solicitudes</span
                >
              </button>
            </li>
          </ol>
          <p v-else>Sin datos.</p>
        </section>
        <section class="data-card monitoring-ranking">
          <h2>Eventos internos</h2>
          <ol v-if="summary.eventos.length">
            <li v-for="row in summary.eventos" :key="`${row.evento}${row.nivel}`">
              <button
                type="button"
                @click="emit('drill', { evento: true, modulo: row.modulo, nivel: row.nivel })"
              >
                <span
                  :class="['status-pill', 'monitoring-pill', `monitoring-pill--${tone(row.nivel)}`]"
                  >{{ levelLabel(row.nivel) }}</span
                >
                <code>{{ row.evento }}</code>
                <span class="monitoring-ranking__value">{{ formatCount(row.total) }}</span>
              </button>
            </li>
          </ol>
          <p v-else>No hay eventos en este período.</p>
        </section>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { AlertCircle } from '@lucide/vue'
import {
  fillSeries,
  formatBucket,
  formatCount,
  formatDuration,
  formatFullDateTime,
  levelLabel,
} from '@/utils/monitoreo'

const props = defineProps({
  summary: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
const emit = defineEmits(['drill', 'retry'])

const tone = (level) =>
  ['error', 'fatal'].includes(level) ? 'danger' : level === 'warn' ? 'warn' : 'ok'

const tiles = computed(() => {
  const http = props.summary?.http
  if (!http) return []
  const percent = (value) =>
    http.total
      ? `${((value / http.total) * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 })} % del total`
      : 'Sin tráfico'
  return [
    { label: 'Solicitudes', value: formatCount(http.total), hint: 'Ver todas', patch: {} },
    {
      label: 'Errores 5xx',
      value: formatCount(http.errores5xx),
      hint: percent(http.errores5xx),
      tone: http.errores5xx ? 'danger' : '',
      patch: { estado: '5xx' },
    },
    {
      label: 'Rechazos 4xx',
      value: formatCount(http.rechazos4xx),
      hint: percent(http.rechazos4xx),
      tone: http.rechazos4xx ? 'warn' : '',
      patch: { estado: '4xx' },
    },
    {
      label: 'Interrumpidas',
      value: formatCount(http.interrumpidas),
      hint: percent(http.interrumpidas),
      tone: http.interrumpidas ? 'warn' : '',
      patch: { resultado: 'interrumpida' },
    },
    {
      label: 'Duración media',
      value: formatDuration(http.duracionMediaMs),
      hint: `Máxima ${formatDuration(http.duracionMaxMs)}`,
      patch: null,
    },
  ]
})

const chart = computed(() => {
  const points = props.summary
    ? fillSeries(
        props.summary.serie.puntos,
        props.summary.serie.intervaloMs,
        props.summary.periodo.desde,
        props.summary.periodo.hasta,
      )
    : []
  const max = Math.max(1, ...points.map((point) => point.total))
  return { width: 800, height: 160, points, max }
})

const bars = computed(() => {
  const { width, height, points, max } = chart.value
  if (!props.summary || !props.summary.muestra) return []
  const slot = width / Math.max(points.length, 1)
  const w = Math.max(slot - 1.5, 1)
  const unit = props.summary.serie.unidad
  return points.map((point, index) => {
    const scale = (height - 4) / max
    const r4 = point.rechazos4xx
    const r5 = point.errores5xx
    const ir = point.interrumpidas
    const ok = Math.max(point.total - r4 - r5 - ir, 0)
    let y = height
    const segment = (count) => {
      const h = count * scale
      y -= h
      return { y, h }
    }
    const sOk = segment(ok)
    const s4 = segment(r4)
    const s5 = segment(r5)
    const sIr = segment(ir)
    return {
      inicio: point.inicio,
      x: index * slot + 0.75,
      w,
      ok,
      r4,
      r5,
      ir,
      yOk: sOk.y,
      hOk: sOk.h,
      yR4: s4.y,
      hR4: s4.h,
      yR5: s5.y,
      hR5: s5.h,
      yIr: sIr.y,
      hIr: sIr.h,
      title: `${formatBucket(point.inicio, unit)} · ${point.total} solicitudes (${r5} con error 5xx, ${r4} rechazadas 4xx, ${ir} interrumpidas)`,
    }
  })
})

const axis = computed(() => {
  const points = chart.value.points
  const unit = props.summary?.serie.unidad
  return {
    first: formatBucket(points[0]?.inicio, unit),
    last: formatBucket(points[points.length - 1]?.inicio, unit),
  }
})

const rankings = computed(() => [
  {
    title: 'Rutas más usadas',
    rows: props.summary.rutas.masUsadas,
    value: (row) => `${formatCount(row.total)} solicitudes`,
  },
  {
    title: 'Rutas más lentas',
    rows: props.summary.rutas.masLentas,
    value: (row) => `${formatDuration(row.duracionMediaMs)} de media`,
  },
  {
    title: 'Rutas con más fallas',
    rows: props.summary.rutas.masFallidas,
    value: (row) =>
      `${row.errores5xx} 5xx · ${row.rechazos4xx} 4xx${row.interrumpidas ? ` · ${row.interrumpidas} int.` : ''}`,
  },
])

const coverageWarning = computed(() => {
  const first = props.summary?.cobertura.primerRegistro
  if (first && new Date(first) > new Date(props.summary.periodo.desde)) {
    return `El historial disponible comienza el ${formatFullDateTime(first)}. El detalle se conserva ${props.summary.cobertura.retencionDias} días.`
  }
  return ''
})

const queueWarning = computed(() => {
  const queue = props.summary?.cola
  if (!queue) return ''
  if (queue.descartados)
    return `Se descartaron ${queue.descartados} registros por saturación desde el arranque de esta instancia: las cifras pueden estar incompletas.`
  if (queue.fallos)
    return 'Hubo fallos al guardar registros desde el arranque de esta instancia. Revisá la conexión a la base.'
  return ''
})
</script>
