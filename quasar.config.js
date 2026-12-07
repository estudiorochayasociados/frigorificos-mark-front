import { defineConfig } from '#q-app'

export default defineConfig((ctx) => ({
  boot: [],
  css: ['app.scss'],
  extras: ['roboto-font', 'material-icons'],
  build: {
    env: {
      file: ctx.dev ? '.env.dev' : '.env.prod',
      clientPrefix: ['QCLI_', 'VITE_'],
      filter(values, type) {
        if (type === 'backend') return values
        return Object.fromEntries(
          Object.entries(values).filter(
            ([key]) =>
              key === 'import.meta.env.VITE_API_URL' || key.startsWith('import.meta.env.QCLI_'),
          ),
        )
      },
    },
    extendViteConf(viteConf) {
      const definedUrl = viteConf.define['import.meta.env.VITE_API_URL']
      const value = definedUrl && JSON.parse(definedUrl)
      const url = typeof value === 'string' && URL.canParse(value) ? new URL(value) : null

      if (
        !url ||
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash
      ) {
        const envFile = ctx.dev ? '.env.dev' : '.env.prod'
        throw new Error(
          `Configurá VITE_API_URL con una URL HTTP(S) válida en ${envFile} o en el entorno.`,
        )
      }
    },
    vueRouterMode: ctx.mode.capacitor ? 'hash' : 'history',
    publicPath: '/',
    versionName: Date.now().toString(),
    target: {
      browser: ['es2022', 'firefox115', 'chrome115', 'safari14'],
      node: 'node20',
    },
    distDir: process.env.QUASAR_DIST_DIR || undefined,
    allowOutsideProjectDistDir: Boolean(process.env.QUASAR_DIST_DIR),
    vitePlugins: [
      [
        'vite-plugin-checker',
        {
          eslint: {
            lintCommand: 'eslint -c ./eslint.config.js "./src*/**/*.{js,mjs,cjs,vue}"',
            useFlatConfig: true,
          },
        },
        { server: false },
      ],
    ],
  },
  devServer: { open: true },
  framework: {
    config: {},
    lang: 'es',
    plugins: ['Notify', 'Dialog', 'Loading'],
  },
  animations: [],
  capacitor: { hideSplashscreen: true },
  electron: {
    preloadScripts: ['electron-preload'],
    bundler: 'packager',
    builder: { appId: 'mark-front' },
  },
}))
