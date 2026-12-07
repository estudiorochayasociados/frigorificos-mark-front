<template>
  <section class="data-card responsive-data-table">
    <template v-if="rows.length">
      <q-table
        flat
        :row-key="rowKey"
        :rows="rows"
        :columns="columns"
        :pagination="pagination"
        hide-pagination
        class="operation-table gt-sm"
      >
        <template v-if="$slots['desktop-body']" #body="props">
          <slot name="desktop-body" v-bind="props" />
        </template>
      </q-table>

      <slot v-if="$slots.mobile" name="mobile" :rows="rows" />
      <div v-else class="responsive-card-list lt-md">
        <article
          v-for="(row, index) in rows"
          :key="rowKeyValue(row, index)"
          :class="['responsive-data-card', { 'responsive-data-card--clickable': clickable }]"
          :role="clickable ? 'button' : undefined"
          :tabindex="clickable ? 0 : undefined"
          @click="selectRow(row)"
          @keydown.enter.prevent="selectRow(row)"
          @keydown.space.prevent="selectRow(row)"
        >
          <header class="responsive-data-card__header">
            <div class="responsive-data-card__identity">
              <slot v-if="$slots['mobile-leading']" name="mobile-leading" :row="row" />
              <div>
                <strong><slot name="mobile-title" :row="row" /></strong>
                <small v-if="$slots['mobile-subtitle']">
                  <slot name="mobile-subtitle" :row="row" />
                </small>
              </div>
            </div>
            <slot v-if="$slots['mobile-status']" name="mobile-status" :row="row" />
          </header>

          <dl v-if="mobileFields.length" class="responsive-data-card__fields">
            <div v-for="field in mobileFields" :key="field.label">
              <dt>{{ field.label }}</dt>
              <dd>{{ field.value(row) }}</dd>
            </div>
          </dl>

          <footer v-if="$slots['mobile-actions']" class="responsive-data-card__actions" @click.stop>
            <slot name="mobile-actions" :row="row" />
          </footer>
        </article>
      </div>
    </template>
    <slot v-else name="empty"
      ><div class="responsive-data-table__empty">No hay datos para mostrar.</div></slot
    >
  </section>
</template>

<script setup>
const emit = defineEmits(['select'])
const props = defineProps({
  rows: { type: Array, required: true },
  columns: { type: Array, required: true },
  rowKey: { type: [String, Function], default: 'id' },
  mobileFields: { type: Array, default: () => [] },
  clickable: { type: Boolean, default: false },
})

const pagination = { rowsPerPage: 0 }

function rowKeyValue(row, index) {
  return typeof props.rowKey === 'function' ? props.rowKey(row) : (row[props.rowKey] ?? index)
}

function selectRow(row) {
  if (props.clickable) emit('select', row)
}
</script>

<style scoped lang="scss" src="./ResponsiveDataTable.scss"></style>
