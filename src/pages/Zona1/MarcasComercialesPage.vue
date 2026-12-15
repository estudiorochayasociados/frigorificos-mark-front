<template>
  <q-page class="page-shell">
    <div class="page-content">
      <PageHeader
        title="Marcas comerciales"
        description="Consultá las marcas comerciales disponibles para registrar camiones."
      />

      <ResponsiveDataTable :rows="marcas" :columns="columns" :mobile-fields="mobileFields">
        <template #desktop-body="props">
          <q-tr :props="props">
            <q-td key="codigo" :props="props"
              ><strong>{{ props.row.codigo }}</strong></q-td
            >
            <q-td key="nombre" :props="props">{{ props.row.nombre }}</q-td>
          </q-tr>
        </template>
        <template #mobile-leading
          ><span class="brand-avatar"><Tag :size="19" /></span
        ></template>
        <template #mobile-title="{ row }">{{ row.nombre }}</template>
        <template #mobile-subtitle="{ row }">Código: {{ row.codigo }}</template>
        <template #empty
          ><div class="empty-state">No hay marcas comerciales registradas.</div></template
        >
      </ResponsiveDataTable>
    </div>

    <div v-if="errorMessage" class="feedback-toast feedback-toast--error" role="alert">
      <span>{{ errorMessage }}</span>
    </div>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { Tag } from '@lucide/vue'
import PageHeader from '@/components/PageHeader.vue'
import ResponsiveDataTable from '@/components/ResponsiveDataTable.vue'
import { useMarcasComerciales } from '@/composables/useMarcasComerciales'

const { marcas, listarMarcasComerciales } = useMarcasComerciales()
const errorMessage = ref('')

const columns = [
  { name: 'codigo', label: 'Código', field: 'codigo', align: 'left' },
  { name: 'nombre', label: 'Marca comercial', field: 'nombre', align: 'left' },
]
const mobileFields = [{ label: 'Código', value: (marca) => marca.codigo }]

onMounted(loadBrands)

async function loadBrands() {
  try {
    await listarMarcasComerciales()
  } catch (error) {
    errorMessage.value = error.message
  }
}
</script>

<style scoped lang="scss" src="./MarcasComercialesPage.scss"></style>
