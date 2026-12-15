<template>
  <main class="login-page">
    <aside class="login-aside">
      <div class="login-aside-logo">
        <img src="/images/logo.png" alt="Mark" />
      </div>
      <div>
        <h2>Control de planta,<br />de la balanza al despacho.</h2>
        <p>Registrá pesadas, producciones y movimientos de stock en un solo lugar.</p>
      </div>
      <div class="login-aside-foot">
        <p>Frigorífico Mark · Sistema de proceso</p>
        <p>
          Realizado por
          <a href="https://estudiorochayasoc.com.ar" target="_blank" rel="noopener noreferrer"
            >Estudio Rocha &amp; Asociados</a
          >
        </p>
      </div>
    </aside>

    <section class="login-main" aria-label="Ingreso al sistema">
      <div class="login-card">
        <div class="login-head">
          <img class="login-head-logo" src="/images/logo.png" alt="Mark" />
          <div class="login-copy">
            <h1>Ingresar al sistema</h1>
            <p>Ingresá con tu correo y contraseña para acceder a tu zona de trabajo.</p>
          </div>
        </div>

        <q-form class="login-form" @submit.prevent="login">
          <div class="login-field">
            <label for="loginCorreo">Correo</label>
            <q-input
              id="loginCorreo"
              v-model="correo"
              outlined
              type="email"
              placeholder="correo@empresa.com"
              autocomplete="email"
              :rules="[(value) => !!value.trim() || 'Ingresá tu correo']"
              lazy-rules
              hide-bottom-space
            >
              <template #prepend><Mail :size="18" /></template>
            </q-input>
          </div>
          <div class="login-field">
            <label for="loginPassword">Contraseña</label>
            <q-input
              id="loginPassword"
              v-model="password"
              outlined
              :type="showPassword ? 'text' : 'password'"
              placeholder="••••••••"
              autocomplete="current-password"
              :rules="[(value) => !!value || 'Ingresá tu contraseña']"
              lazy-rules
              hide-bottom-space
            >
              <template #prepend><Lock :size="18" /></template>
              <template #append>
                <button
                  type="button"
                  class="login-eye"
                  :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  @click="showPassword = !showPassword"
                >
                  <component :is="showPassword ? EyeOff : Eye" :size="18" />
                </button>
              </template>
            </q-input>
          </div>
          <p v-if="error" class="login-error" role="alert">
            <TriangleAlert :size="16" />{{ error }}
          </p>
          <button class="primary-action full-width login-submit" type="submit" :disabled="loading">
            {{ loading ? 'Ingresando…' : 'Ingresar' }}
          </button>
        </q-form>
        <div class="login-spacer"></div>
        <p class="login-credit">
          Realizado por
          <a href="https://estudiorochayasoc.com.ar" target="_blank" rel="noopener noreferrer"
            >Estudio Rocha &amp; Asociados</a
          >
        </p>
      </div>
    </section>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Eye, EyeOff, Lock, Mail, TriangleAlert } from '@lucide/vue'
import { iniciarSesion } from '@/api/session'
import { areaHome, currentAccount, saveSession } from '@/utils/session'

const router = useRouter()
const correo = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')

async function login() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    const session = await iniciarSesion(correo.value.trim(), password.value)
    saveSession(session)
    router.replace(areaHome(currentAccount()))
  } catch (exception) {
    error.value = exception.message
  } finally {
    loading.value = false
  }
}
</script>
