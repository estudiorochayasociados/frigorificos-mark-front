# AGENTS.md — Estudio Rocha · Frontend Quasar + Vue 3

## Base del proyecto

- Usá Quasar CLI con Vite, Vue 3, Vue Router, JavaScript con `<script setup>`, Axios y SCSS.
- Fijá una versión compatible de Node LTS y usá npm con lockfile. Usá SPA para admin y portales privados; si hay páginas públicas que necesitan posicionarse, evaluá SSR o prerenderizado compatible con el proyecto antes de elegir el modo de renderizado. Agregá Pinia si hace falta estado compartido y PWA o Capacitor si el producto lo requiere.
- Antes de implementar, revisá el alcance, el contrato OpenAPI, los roles, los flujos críticos y las convenciones existentes. Extendé la estructura del proyecto. Conservá los nombres de carpetas y archivos; reorganizalos sólo si la tarea lo justifica.
- Priorizá los componentes y utilidades de Quasar y las dependencias instaladas. Incorporá Tailwind u otra librería sólo si ya se utiliza o resuelve una necesidad concreta que las herramientas actuales no cubren adecuadamente.
- Limitá los cambios al alcance solicitado. Evitá reformatear archivos completos, modificar módulos ajenos al pedido o introducir abstracciones para necesidades futuras.

## Seguimiento con STATUS.md y uso de contexto

- Mantené un `STATUS.md` versionado en la raíz del frontend. Si no existe, crealo al iniciar el primer trabajo con información comprobada. Al retomar, leé `AGENTS.md` y `STATUS.md` y usá sus referencias para localizar sólo los archivos relevantes. Verificá el código y los cambios actuales antes de editar: el resumen puede estar desactualizado.
- Registrá brevemente objetivo y alcance, avances, trabajo en curso, pendientes y bloqueos, decisiones vigentes, verificaciones y próximo paso. Incluí fecha de actualización, rutas y referencias de commit/PR cuando ayuden a continuar.
- Actualizalo ante avances significativos, decisiones o bloqueos y antes de cerrar o transferir una tarea. Distinguí cambios locales, merge, despliegue y verificación en producción; indicá pruebas aprobadas, fallidas o no ejecutadas.
- Reemplazá información obsoleta y enlazá documentación o resultados extensos. Evitá copiar conversaciones, código, logs o listas interminables de tareas terminadas. No guardes secretos ni datos sensibles y conservá el estado de otras tareas si hay trabajo simultáneo.
- Mantené `STATUS.md` con un objetivo de hasta 100 líneas, contando títulos y líneas en blanco. Si lo supera, condensalo al actualizarlo: resumí avances cerrados y trasladá detalles extensos a documentación enlazada. Conservá pendientes, bloqueos, decisiones vigentes y referencias necesarias para continuar; no trunques información activa sólo para alcanzar el objetivo.

## Estructura

| Ruta                                            | Responsabilidad                                                                                                                  |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/`, `src/components/`, `src/layouts/` | Las páginas coordinan la vista. Los componentes reciben props y emiten eventos. Los layouts contienen la estructura de pantalla. |
| `src/boot/`, `src/router/`, `src/css/`          | Inicialización, rutas y guards, estilos y variables de marca.                                                                    |
| `src/api/`                                      | Cliente HTTP y funciones de acceso al backend, agrupadas por dominio.                                                            |
| `src/composables/`, `src/utils/`                | Lógica reactiva reutilizable y funciones puras, respectivamente.                                                                 |
| `src/stores/`                                   | Estado compartido con Pinia, cuando se necesite.                                                                                 |

Admin y cliente conviven en el mismo proyecto Quasar. Para proyectos nuevos, tomá esta estructura como referencia; en proyectos existentes, respetá la organización y los nombres vigentes:

```text
src/
├── layouts/
│   ├── AdminLayout.vue
│   ├── MainLayout.vue
│   └── AuthLayout.vue
├── pages/
│   ├── admin/
│   │   ├── Productos/
│   │   ├── Ordenes/
│   │   ├── Cuentas/
│   │   └── Configuraciones/
│   └── … páginas del cliente
├── components/
│   ├── admin/
│   └── portal/
├── composables/
│   ├── admin/
│   └── portal/
├── router/
│   ├── index.js
│   ├── routes.js
│   └── adminRoutes.js
├── api/
├── stores/
├── utils/
├── boot/
└── css/
```

- Agrupá por dominio cuando aporte claridad y creá carpetas a medida que hagan falta. Usá PascalCase para componentes y `useNombre` para composables. Ubicá los componentes y utilidades comunes fuera de las carpetas exclusivas de cada área.
- Antes de crear una función o componente, buscá uno equivalente. Reutilizalo o amplialo si conserva su responsabilidad y contrato. Compartí funciones de API, validaciones y formatos cuando tengan el mismo contrato; mantené separadas las interfaces de admin y cliente si sus interacciones son diferentes.
- Extraé un componente cuando represente una unidad de interfaz con responsabilidad propia o se reutilice. Extraé un composable cuando encapsule lógica reactiva coherente, y un servicio cuando coordine operaciones que lo justifiquen. Mantené las operaciones simples cerca de donde se usan.
- Al modificar una pantalla, conservá filtros, paginación, permisos, estados y comportamiento responsive. Revisá los consumidores de una función o componente antes de cambiar su contrato.

## Layouts y rutas

- `AdminLayout.vue` contiene cabecera administrativa, menú lateral, usuario y contenido de administración. `MainLayout.vue` contiene cabecera, navegación, pie y contenido del portal cliente. `AuthLayout.vue` contiene las pantallas de ingreso y recuperación de acceso.
- Montá las páginas como rutas hijas del layout correspondiente mediante `router-view`. No dupliques la cabecera, el menú ni el pie en cada página y evitá resolver ambas áreas con un único layout lleno de condiciones.
- Los layouts pueden cargar datos compartidos de su estructura, como sesión, menú o categorías del pie. Cada página o composable carga los datos de su pantalla. La lógica de pedidos, pagos y gestión de productos pertenece a sus módulos.
- Agrupá las rutas de `/admin` en `adminRoutes.js` y componelas desde `routes.js`. Centralizá los guards en el router y declarales los permisos necesarios mediante metadatos. Cargá layouts y páginas por demanda. Conservá las URLs existentes salvo cambio de alcance acordado.

## Convenciones de Quasar

- **Formularios.** Usá `QForm` con `QInput` y `QSelect` según corresponda. Definí las validaciones de campo con `rules`, coordiná el envío en el formulario y mostrales a los usuarios los errores de backend junto al campo correspondiente. Deshabilitá el envío mientras esté en curso.
- **Tablas.** Usá `QTable` con `row-key` estable. Si la API pagina, manejá `@request` y `pagination.rowsNumber` desde la página o el composable. La vista recibe filas, total y estado de carga. Preservá la búsqueda al cambiar de página y volvé a la primera página cuando cambien los filtros.
- **Responsive.** Usá clases responsive de Quasar o media queries en el SCSS para cambios visuales. Reservá `$q.screen` para cambios de comportamiento en JavaScript.
- **Arranque.** Reservá `src/boot/` para inicializar integraciones globales. Cargá los datos de cada pantalla desde su página o composable, mediante funciones de `src/api/`.

## Entornos

- Usá `.env.dev` para desarrollo y `.env.prod` para producción. En `quasar.config.js`, asegurá que `npm run dev` use `.env.dev` y `npm run build` use `.env.prod`. Verificá ambos comandos con la versión de Quasar CLI del proyecto.
- Definí la URL base del backend por entorno y consumila desde el cliente de `src/api/`. Si falta o es inválida en producción, hacé fallar el build. Evitá un fallback a localhost.
- Versioná `.env.example` con las claves y valores de ejemplo. Las variables que llegan al frontend son públicas. Guardá los secretos en el backend o en el entorno de CI para uso exclusivo del servidor.

## Reglas obligatorias

- **Tamaño y responsabilidad.** Las 500 líneas son una referencia para revisar archivos Vue/JavaScript, no un límite obligatorio. Dividí cuando se mezclen responsabilidades o haya partes reutilizables. No fragmentes componentes ni hojas de estilos únicamente por cantidad de líneas. CSS/SCSS no tiene un máximo de líneas.
- **CSS en archivos separados.** Usá `.css` o `.scss`. En el template usá clases, `:class` y props de Quasar. Evitá `style=""` y bloques de CSS embebidos. Si un valor dinámico no se puede expresar con props ni clases, podés usar `:style` sólo para asignar una variable CSS; la regla visual vive en la hoja de estilos.
- **Estilos agrupados con sentido.** Usá `src/css/app.scss` como entrada, `quasar.variables.scss` para variables de Quasar, `tokens.scss` para marca, `base.scss` para reglas comunes y una hoja completa por área (`admin.scss` y `portal.scss`) como punto de partida. Creá hojas específicas sólo cuando la cantidad y responsabilidad del estilo lo justifiquen. No exijas un SCSS por componente ni dividas en archivos numerados o fragmentos artificiales. Mantené las reglas responsive junto a los estilos que modifican. Para estilos locales específicos podés usar `<style scoped lang="scss" src="./NombreComponente.scss">`.
- **Aislamiento visual.** Limitá los estilos y tokens propios de cada área a su raíz, por ejemplo `.admin-shell` y `.portal-app`. Evitá reglas globales de admin que alteren el cliente. Asigná clases de área también a menús y diálogos que Quasar renderiza fuera del layout. Conservá el orden de carga de estilos al reorganizarlos y verificá ambas áreas.
- **Toda llamada al backend pasa por `src/api/`.** Sólo esa carpeta llama endpoints con Axios, Fetch u otro transporte. Páginas, componentes, composables, stores y guards llaman a funciones de dominio como `listarProductos()` o `crearPedido()`. `boot/` puede inicializar el cliente.
- **UI y datos.** Reutilizá componentes Quasar, usá tokens CSS de marca y cargá las rutas por demanda. En listados, manejá paginación, cancelación y respuestas tardías. Mostrá carga, vacío y error. En formularios, validá campos y bloqueá el doble envío.
- **Sesión y permisos.** Compartí una única implementación de sesión y coordiná su restauración para evitar solicitudes simultáneas duplicadas. Vinculá cada `401` con la sesión que hizo la solicitud; una respuesta antigua no debe cerrar una sesión nueva. Un `403` conserva la sesión y muestra acceso denegado. Separá los permisos de admin y cliente en rutas y acciones. Ocultar botones o bloquear rutas no reemplaza la validación de permisos, acceso a recursos y totales en backend. Al cambiar de cuenta o tenant, limpiá datos privados y cancelá solicitudes anteriores. Evitá guardar credenciales y datos sensibles en el almacenamiento web.
- **Compras y pagos.** Si aplican, coordiná idempotencia con backend. Un reintento tras una interrupción debe recuperar el pedido original.

- **Una fuente de estado por dato.** Usá el router para filtros y paginación que deban sobrevivir a una recarga o compartirse por URL. Usá estado local para formularios y diálogos, y Pinia para estado compartido entre pantallas. Derivá los valores secundarios del estado principal.

## SEO, GEO y datos estructurados

### Alcance y renderizado

- Definí qué rutas son públicas e indexables y cuáles son privadas. Admin, cuenta, pedidos, carrito y checkout quedan fuera del sitemap y llevan `noindex` cuando corresponda. Protegé los recursos privados con autenticación: `robots.txt` y `noindex` no son controles de acceso. No publiques precios negociados ni datos de clientes en HTML, metadatos o JSON-LD.
- Para páginas públicas, evaluá contenido, metadatos y JSON-LD disponibles en el HTML inicial mediante SSR o prerenderizado, según actualización y volumen del catálogo. En SPA los metadatos se generan en ejecución y cada consumidor puede procesarlos de forma diferente. Documentá la estrategia y sus límites; no migres un proyecto existente sin justificar el alcance. En SSR, aislá el estado por solicitud y evitá compartir o cachear respuestas personalizadas entre usuarios.
- Coordiná con backend y hosting los códigos HTTP y las redirecciones: páginas inexistentes deben responder 404/410 según el caso; cambios permanentes de URL usan 301/308. El fallback de SPA no debe convertir toda URL inexistente en una página 200. Un producto sin stock puede conservar su página y su disponibilidad real.

### Metadatos, navegación e indexación

- Usá Quasar Meta (`useMeta`) o la solución existente para administrar título, descripción, canonical absoluto, robots, Open Graph y metadatos sociales. Actualizalos por página y limpiá datos anteriores al navegar, incluso ante errores. Centralizá la lógica común sin duplicar etiquetas. Configurá el dominio público por entorno; no derives canonicals de parámetros arbitrarios.
- Usá URLs estables, enlaces reales con `href`, encabezados coherentes, un título principal descriptivo, breadcrumbs visibles y texto alternativo pertinente en imágenes. Los productos deben poder descubrirse mediante navegación y enlaces, sin depender exclusivamente del buscador interno o de acciones JavaScript.
- Definí una política para filtros, orden, paginación y variantes. No generes combinaciones indexables ilimitadas ni canonicalices páginas con contenido distinto indiscriminadamente a la primera página. Cada página paginada indexable tiene URL propia y canonical coherente. Evitá IDs de sesión y parámetros de seguimiento en enlaces canónicos.
- Generá `sitemap.xml` con URLs públicas, canónicas e indexables; mantenelo actualizado desde datos reales y usá `lastmod` sólo ante cambios significativos. Coordiná `robots.txt` y directivas de indexación; no bloquees el rastreo de una URL si necesitás que el buscador lea su `noindex`. Protegé entornos de prueba y verificá que producción no herede bloqueos accidentales.
- Si hay varios idiomas o regiones, declarales idioma y `hreflang` coherentes con URLs reales y traducciones disponibles. Optimizá imágenes, tamaños reservados y carga de recursos; revisá LCP, INP y CLS cuando el cambio afecte rendimiento público.

### Datos estructurados

- Generá JSON-LD con tipos de Schema.org adecuados al contenido y verificá por separado los requisitos vigentes de resultados enriquecidos del buscador. Usá `Organization` o su subtipo aplicable para la empresa, `WebSite` para el sitio, `BreadcrumbList` para la jerarquía y `Product` con `Offer` cuando haya una oferta pública real. Usá `ProductGroup` y variantes si corresponde. No marques un listado completo como un único producto.
- Derivá contenido visible y JSON-LD de la misma fuente. Conservá identificadores `@id` estables y URLs absolutas; mantené nombre, marca, SKU/GTIN real, imágenes, precio, moneda, disponibilidad y variante consistentes. Incluí envíos, devoluciones, reseñas y valoraciones sólo si existen, aplican y están respaldados por información visible. No inventes datos para completar propiedades.
- Publicá sólo datos públicos vigentes y omití propiedades desconocidas. Actualizá disponibilidad, precio y marcado ante cambios de producto o variante, y retiralos al salir de la página. Serializá JSON-LD de forma segura, escapando contenido que pueda cerrar la etiqueta `script`; no concatenes texto sin controlar desde usuarios o catálogo.
- Agregá preguntas frecuentes útiles y visibles cuando aporten valor; usá su marcado sólo si cumple las reglas vigentes. Un tipo válido en Schema.org no garantiza elegibilidad ni aparición como resultado enriquecido.

### GEO y presencia local

- Entendé GEO como optimización para que motores generativos comprendan y puedan citar el contenido público. Priorizá información verificable: identidad de empresa, fichas con atributos y unidades claros, compatibilidades, usos, limitaciones, políticas y respuestas directas a dudas reales. Incluí fuentes, autoría y fechas de revisión cuando aporten trazabilidad. Evitá texto repetitivo, afirmaciones sin respaldo y contenido masivo creado sólo para posicionar.
- Conservá los fundamentos de SEO y acceso al contenido; no prometas menciones en IA ni agregues un supuesto schema especial para GEO. `llms.txt` no es un requisito general de indexación ni reemplaza HTML, robots o sitemap; evaluá su utilidad sólo si se solicita o existe un consumidor concreto. Definí la política de acceso de crawlers de IA según el proyecto, sin abrir datos privados.
- Para negocios con ubicaciones físicas, mantené nombre, dirección, teléfono, horarios y área de servicio consistentes con la información pública real. Usá el subtipo de `LocalBusiness` pertinente y coordenadas verificadas si aplican. No inventes sedes ni páginas de localidades sin contenido propio.

### Verificación

- En cambios SEO, verificá acceso directo y navegación interna de las rutas afectadas: respuesta HTTP, HTML inicial y renderizado, metadatos, canonical, robots, enlaces y JSON-LD sin duplicados ni datos de otra página. Probá al menos producto, categoría y página inexistente cuando estén afectados. Si hay personalización, comprobá que no se filtre al contenido público ni a la caché.
- Validá marcado con Schema Markup Validator y, para funciones admitidas por Google, Rich Results Test. Revisá URLs desplegadas mediante Search Console si hay acceso. Diferenciá validación local, rastreo, indexación y aparición efectiva; no las des por equivalentes. Registrá en `STATUS.md` lo verificado y los pendientes de hosting, backend o contenido.
- Consultá documentación oficial vigente al implementar o cambiar marcado y políticas: [SEO en Quasar](https://quasar.dev/options/seo/), [ecommerce en Google](https://developers.google.com/search/docs/specialty/ecommerce/), [políticas de datos estructurados](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) y [funciones de IA en Google Search](https://developers.google.com/search/docs/appearance/ai-features).

## Antes de entregar

- Ajustá las verificaciones al cambio. Para cambios de código, ejecutá los controles de lint y formato y el build disponibles; probá el comportamiento modificado, especialmente sesión, permisos y compra cuando corresponda. Para cambios sólo de documentación, revisá coherencia y formato. Evitá pruebas que sólo reproduzcan la implementación.
- En cambios de interfaz, verificá escritorio, mobile, teclado y foco. Si cambiás estilos o componentes compartidos, revisá admin y cliente. Comprobá carga, vacío, error y reintento en los flujos afectados.
- En CI, controlá estilos embebidos y llamadas al backend fuera de `src/api/`, admitiendo variables CSS dinámicas y la inicialización del cliente HTTP. No hagas fallar CI sólo por cantidad de líneas ni por no tener un SCSS individual por componente. Alineá los controles existentes si cambia esta política. Revisá dependencias y secretos según los archivos modificados.
- Antes del primer PR, comprobá que `npm run dev` y `npm run build` usen sus entornos y que el primer formulario o listado cubra carga, error y reintento.
- Si la SPA usa rutas en modo `history`, configurá el hosting para servir `index.html` al acceder directamente a una ruta de la app. Conservá el manejo propio de archivos estáticos y rutas de API. Probá la recarga de una URL interna en el entorno desplegado.
- Informá qué cambió, qué verificaste y qué quedó pendiente. Documentá excepciones y cambios de contrato en el PR.

Incluí este `AGENTS.md` en la raíz del repositorio desde el primer commit. Configurá los asistentes del equipo para que lo lean antes de modificar código.
