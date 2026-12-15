<template>
  <q-btn
    v-if="details.length"
    flat
    round
    dense
    size="sm"
    aria-label="Ver origen de las aves sobrantes"
  >
    <Info :size="16" />
    <q-tooltip anchor="bottom middle" self="top middle" max-width="360px" tabindex="0">
      <div v-for="item in details" :key="item.lot" class="q-py-xs">
        <strong>{{ item.brand }} · {{ Number(item.birds).toLocaleString('es-AR') }} aves</strong>
        <div>DTE {{ item.dte }}</div>
      </div>
    </q-tooltip>
  </q-btn>
</template>

<script setup>
import { Info } from '@lucide/vue'
defineProps({ details: { type: Array, default: () => [] } })
</script>
