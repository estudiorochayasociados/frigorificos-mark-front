<template>
  <nav class="truck-steps" aria-label="Pasos del camión">
    <ol>
      <li v-for="(step, index) in steps" :key="step.key">
        <component
          :is="step.to ? 'router-link' : 'span'"
          class="truck-step"
          :class="{
            'truck-step--current': step.key === current,
            'truck-step--done': step.done,
            'truck-step--disabled': !step.to && step.key !== current,
          }"
          :to="step.to"
          :aria-current="step.key === current ? 'step' : undefined"
        >
          <span class="truck-step__index" aria-hidden="true">
            <Check v-if="step.done" :size="14" />
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span class="truck-step__copy">
            <strong>{{ step.label }}</strong>
            <small>{{ step.status }}</small>
          </span>
        </component>
      </li>
    </ol>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Check } from '@lucide/vue'

const props = defineProps({
  current: { type: String, required: true },
  id: { type: String, default: '' },
  via1: { type: Boolean, default: false },
  faenaDone: { type: Boolean, default: false },
  dteSent: { type: Boolean, default: false },
  remitoDone: { type: Boolean, default: false },
})

const route = useRoute()
const query = computed(() => (route.query.returnTo ? { returnTo: route.query.returnTo } : {}))

const steps = computed(() => {
  const params = { id: props.id }
  const saved = Boolean(props.id)
  const list = [
    {
      key: 'ingreso',
      label: 'Ingreso',
      done: saved,
      status: saved ? 'Registrado' : 'Por registrar',
      to: saved ? { name: 'balanza-form1', params, query: query.value } : null,
    },
    {
      key: 'faena',
      label: 'Faena',
      done: props.faenaDone,
      status: props.faenaDone ? 'Cargada' : 'Pendiente',
      to: saved ? { name: 'balanza-form2', params, query: query.value } : null,
    },
  ]
  if (props.via1) {
    list.push({
      key: 'remito',
      label: 'Remito de compra',
      done: props.remitoDone,
      status: props.remitoDone
        ? 'Vinculado en SAP'
        : props.dteSent
          ? 'Pendiente'
          : 'Requiere DTE enviado',
      to:
        saved && props.dteSent
          ? { name: 'balanza-remito', params, query: { volver: 'faena', ...query.value } }
          : null,
    })
  }
  return list
})
</script>
