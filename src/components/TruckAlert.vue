<template>
  <div
    :class="['truck-alert', `truck-alert--${tone}`]"
    :role="tone === 'error' ? 'alert' : 'status'"
  >
    <TriangleAlert class="truck-alert__icon" :size="20" aria-hidden="true" />
    <div class="truck-alert__body">
      <strong>{{ title }}</strong>
      <p v-if="message">{{ message }}</p>
      <details v-if="detail && detail !== message">
        <summary>Ver detalle técnico</summary>
        <code>{{ detail }}</code>
      </details>
      <div v-if="$slots.default" class="truck-alert__actions"><slot /></div>
    </div>
    <button
      v-if="dismissible"
      type="button"
      class="truck-alert__close"
      aria-label="Cerrar aviso"
      @click="$emit('dismiss')"
    >
      <X :size="16" />
    </button>
  </div>
</template>

<script setup>
import { TriangleAlert, X } from '@lucide/vue'

defineProps({
  title: { type: String, required: true },
  message: { type: String, default: '' },
  detail: { type: String, default: '' },
  tone: { type: String, default: 'error' },
  dismissible: { type: Boolean, default: true },
})
defineEmits(['dismiss'])
</script>
