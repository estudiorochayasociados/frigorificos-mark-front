<template>
  <button class="truck-menu-button" type="button" aria-label="Más acciones del camión">
    <Ellipsis :size="20" aria-hidden="true" />
    <q-menu auto-close anchor="bottom right" self="top right" :offset="[0, 6]">
      <q-list padding class="truck-menu-list">
        <q-item clickable @click="$emit('edit')">
          <q-item-section avatar><Pencil :size="18" /></q-item-section>
          <q-item-section>Modificar ingreso</q-item-section>
        </q-item>
        <q-item clickable @click="$emit('faena')">
          <q-item-section avatar><ClipboardCheck :size="18" /></q-item-section>
          <q-item-section>{{ faenaLabel }}</q-item-section>
        </q-item>
        <q-item v-if="canReorder !== null" clickable :disable="!canMoveUp" @click="$emit('up')">
          <q-item-section avatar><ArrowUp :size="18" /></q-item-section>
          <q-item-section>Subir en el orden de producción</q-item-section>
        </q-item>
        <q-item v-if="canReorder !== null" clickable :disable="!canMoveDown" @click="$emit('down')">
          <q-item-section avatar><ArrowDown :size="18" /></q-item-section>
          <q-item-section>Bajar en el orden de producción</q-item-section>
        </q-item>
        <q-separator spaced />
        <q-item clickable class="truck-menu-danger" @click="$emit('delete')">
          <q-item-section avatar><Trash2 :size="18" /></q-item-section>
          <q-item-section>Eliminar camión</q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </button>
</template>

<script setup>
import { ArrowDown, ArrowUp, ClipboardCheck, Ellipsis, Pencil, Trash2 } from '@lucide/vue'

defineProps({
  faenaLabel: { type: String, default: 'Cargar faena' },
  canReorder: { type: Boolean, default: null },
  canMoveUp: { type: Boolean, default: false },
  canMoveDown: { type: Boolean, default: false },
})
defineEmits(['edit', 'faena', 'up', 'down', 'delete'])
</script>
