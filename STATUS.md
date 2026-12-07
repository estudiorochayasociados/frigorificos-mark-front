# Estado del frontend

Actualizado el 7 de diciembre de 2026. Base revisada `69679e1`. Cambios locales sin desplegar.

## Correcciones realizadas

- Producciones del día muestra las producciones guardadas y los camiones locales mientras consulta nuevas recepciones en SAP en segundo plano.

- El botón de marcas en Ingreso sincroniza el catálogo SAP y abre el selector de marca en el mismo formulario.

- En Balanza, una línea indica la posición de inserción mientras se arrastra un camión en escritorio.

- Balanza muestra los remitos SAP vinculados como etiquetas compactas con acceso al detalle, centradas con las demás acciones de la fila.

- Las tarjetas móviles de Balanza agrupan los controles de orden y eliminación con el estilo de los botones de la tabla y muestran el foco de teclado.

- El remito de compra permite editar el punto de venta, propone `00001` y conserva los ceros iniciales.

- Ingreso muestra el código de registro del DTE en el encabezado cuando SAP confirma el envío.

- El promedio de granja y las estimaciones de kilos de muertos y decomisos usan las aves de origen como divisor.

- Faena y Balanza distinguen un envío pendiente aunque todavía no exista un código de registro SAP confirmado.

- Balanza muestra una alerta junto al estado del camión cuando el DTE o el remito tienen un envío pendiente en SAP.

- Ingreso muestra junto a los pesos de granja los errores de bruto y tara de los camiones con DTE y exige un neto de origen positivo antes de guardar.

- La fecha de inicio de faena propone la fecha de ingreso y permite editarla en el campo antes del envío a SAP.

- Ingreso propone un lote SENASA editable con el día del año y los dos últimos dígitos del año de la fecha de ingreso cuando falta el lote. Respeta los lotes guardados. Faena muestra el campo Lote interno y lo completa al confirmar el envío a SAP.

- Faena reutiliza el número de DTE y los datos de origen guardados en Ingreso. Se retiraron los campos manuales de código SAP, aves declaradas y peso promedio declarado.

- Al preparar un DTE nuevo, Faena propone **Sí** en Carga propia. Si hay un DTE guardado, muestra su valor registrado.

- Faena conserva tres secciones. Los datos exclusivos del envío se distribuyen en Horario de línea y Novedades de producción. El proveedor y el lote SENASA se toman de Ingreso. El backend asigna el lote interno al confirmar el DTE.

- La vista de remito muestra el artículo, el almacén y el resto de los campos que arma el backend para SAP antes del envío.

- Producción lista la materia prima de Vía 1 directamente desde SAP y la de Vía 2 desde Balanza. Materia prima muestra el lote y el remito SAP de cada recepción asignada. Producción y Cierre usan los datos de recepción guardados al confirmar Ingreso.

- Balanza carga marcas y proveedores desde los catálogos guardados. Cada selector tiene un botón **+** para actualizaciones manuales desde SAP.

- Ingreso permite elegir y guardar el proveedor de pollo vivo desde el catálogo SAP aunque todavía no se haya cargado el número de DTE. Faena reutiliza esa selección y la exige antes de enviar el DTE.

- Balanza y Faena abren la vista de remito de compra de Vía 1 con el DTE enviado. La página muestra el camión, la confirmación de recepción y el estado del remito, y permite reintentar cuando queda pendiente.

- Faena permite cargar o editar los comentarios del DTE en Novedades de producción, incluso después del envío inicial.

- Ingreso toma la fecha de egreso de la llegada cuando el camión todavía no tiene una fecha de egreso guardada. El operador carga la hora de egreso en Ingreso. Horario de línea de Faena muestra solo sus horas de inicio y fin. Al preparar el DTE, Faena avisa si las aves declaradas superan las de origen.

- Ingreso y Faena permiten guardar cambios de un camión con DTE enviado y muestran una etiqueta y acción de reintento si la actualización en SAP queda pendiente.

- Faena muestra el código SAP enviado como etiqueta verde junto al título. El bloque de datos del DTE aparece mientras hay un envío por completar.

- Faena muestra el lote interno asignado por el backend al guardar. El consecutivo depende de la fecha de ingreso y el proveedor.

- Zona 1 intenta el alta del DTE en SAP al guardar la faena. La pantalla pide los datos que faltan y muestra el resultado pendiente con opción de reintento. El build SPA y `npm run lint:check` aprobaron. Queda pendiente la prueba con la sociedad SAP del entorno.

- `src/pages/Zona1/BalanzaForm1.vue` actualiza el selector de marcas desde SAP. El botón `+` vuelve a consultar el catálogo y permite seleccionar una marca con su código SAP. Si falla la sincronización, el formulario informa el problema y conserva el último listado disponible.
- `src/pages/Zona2/BalanceMasaPage.vue` y `src/utils/balanceAutosave.js`. El autoguardado conserva el ID y los valores editados, serializa las escrituras y conserva borradores para reintentar si falla el guardado. La lectura o sincronización de lotes no dispara escrituras por sí sola.
- `src/utils/session.js` y `src/api/client.js`. Login, layout, router y cliente HTTP comparten la sesión. Las respuestas de una sesión anterior se descartan. Un `401` de la sesión vigente la invalida y un `403` conserva el acceso.
- `src/api/` concentra el transporte y las funciones por dominio. Balanza, Producción y Balance controlan las consultas por fecha y muestran carga, vacío y reintento frente a errores. Se bloquearon envíos de formulario simultáneos.
- `quasar.config.js`, `.env.example` y `.nvmrc` definen la configuración por entorno y la versión de Node. La URL del backend de desarrollo previamente activa quedó en `.env.dev` local, ignorado por Git. El build exige una URL HTTP(S) válida.
- `AGENTS.md` quedó en la raíz del frontend. Se extrajeron estilos embebidos a hojas externas preservando el alcance y `lint:check` verifica el formato sin escribir archivos.
- Se retiraron las vistas inactivas y los estilos exclusivos del historial de Producción y Balance de Masa. Producción ya no consulta balances. Las rutas activas siguen usando sus propios datos.
- El contrato vive en `../backend/docs/openapi.yaml`. El cliente envía `camionIds` para el orden de Balanza y `subproductosKg` al guardar un balance. El backend sigue devolviendo `subproductsKg` en la lectura.

## Verificaciones

- Zona 2 verificada desde la app con los seis remitos SAP `7088` a `7093`. Las tres producciones de prueba quedaron finalizadas. Se comprobó disponibilidad por lote, cajas normales, B y B trozado, ajuste manual de aves, validación de vencimiento y reapertura del cierre guardado. El cierre aún anuncia alta automática de stock aunque el flujo actual guarda el cierre local.

- ESLint aprobó para el formulario de Zona 1 y el cliente de marcas. La sincronización autenticada desde el navegador con SAP queda pendiente de verificación.
- ESLint aprobó con Node `22.22.3`. Las comprobaciones con datos simulados cubrieron `401` tardío y vigente, `403`, respuestas fuera de orden, escritura serializada del balance y reintento del autoguardado.
- Verificado en Chromium local con API simulada. Ingreso, listado vacío, edición seguida por cambio de fecha, respuesta demorada, error de carga y reintento. Balance de Masa se verificó a 390 px sin desborde horizontal.
- Desarrollo cargó `.env.dev` y respondió al acceso directo a `/produccion/balance`. El build SPA cargó un `.env.prod` de prueba y compiló fuera del sandbox de Windows. Una URL inválida hizo fallar el build. La configuración de prueba fue retirada.
- `npm run lint:check` pasó con Prettier y ESLint sobre el frontend completo.
- Tras retirar las vistas inactivas, el build SPA volvió a pasar. En Chromium con API simulada, Producción abrió su proceso sin consultar balances y Balance de Masa guardó una edición usando el contrato documentado.

## Pendientes

1. Configurar la URL confirmada de producción en `.env.prod` o en CI. Verificar flujos autenticados con el backend real y la recarga de rutas internas en el hosting.
2. Confirmar la persistencia y los permisos definitivos de Expedición. Hoy los datos quedan en el navegador y el permiso depende del nombre de la cuenta. La sesión sigue usando el token Bearer del backend actual y `localStorage`.
