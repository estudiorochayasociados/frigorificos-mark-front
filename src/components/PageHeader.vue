<template>
  <header class="page-header">
    <div>
      <div v-if="$slots['title-aside']" class="page-header-title-row">
        <h1>{{ title }}</h1>
        <slot name="title-aside" />
      </div>
      <h1 v-else>{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="page-header-actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
})
</script>

<style scoped lang="scss" src="./PageHeader.scss"></style>
