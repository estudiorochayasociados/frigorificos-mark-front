# Estado del frontend

Actualizado el 16 de diciembre de 2026. Cambios locales sin desplegar.

## Permisos de Zona 2

- Empaque consulta ingresos de Balanza en Producción y Balance de Masa. Se ocultan las acciones de edición, faena y remito de camiones en el paso Ingreso para ese rol. Formato, ESLint y compilación SPA verificados localmente.

## Correcciones realizadas

- Usuarios permite asignar Balanza y Empaque. Cada perfil entra a su zona y Empaque ve las fechas de cierre en solo lectura. Componentes Vue compilados localmente.

- Zona 1: selector opcional de OC y línea según proveedor. Guarda la referencia para el remito. Pendiente validar el flujo en la app.

- Marcas comerciales queda como listado de consulta. Se retiraron el alta, la edición y la eliminación de la pantalla. La sincronización en Balanza conserva su flujo.

- Precio del remito: usa el último precio interno de SAP; editable y con fecha/moneda de referencia. Si no está registrado, informa y admite carga manual. Se eliminó la fuente basada en remitos.

- Verificado desde la app en MARK TST: orden 32393 cerrada, emisión 705346 por 1770 aves (1000 del DTE 99121401, 364 del 99121402 y 406 del 99121403), recibo 704951 por 365 cajas en almacén 04. SAP conserva DTE y lote por partida, incluidos orígenes con SENASA repetido. Reparto automático sin campos manuales.

- Cierre ya no pide distribución manual: el backend reparte las cajas proporcionalmente al consumo de aves de cada lote, con redondeo entero determinista. Formato y ESLint aprobados; siete pruebas backend aprobadas.

- Ingreso y Producción muestran un icono de información junto al saldo de sobrantes con cantidad, marca, DTE, remito y lote de cada origen. Formato, ESLint y pruebas de saldo aprobados.

- Sobrantes: se retiraron las advertencias de bloqueo y el texto explicativo de Producción. Cierre incluye los lotes de los sobrantes en la distribución. Prettier y ESLint aprobados; pendiente prueba visual y cierre real mixto en MARK TST.

- Balanza muestra en la acción de remito el número cargado en Ingreso; el campo se llama «Remito». La clave interna de SAP se conserva para la vinculación.

- Cierre propone vencimiento a tres meses calendario de fabricación cuando está vacío, ajustando al último día del mes si corresponde. El dato sigue editable y conserva fechas guardadas.

- Zona 2: los avisos se limpian al cambiar de etapa y el aviso de cliente faltante desaparece al seleccionarlo. Los errores también pueden cerrarse manualmente; ESLint y formato verificados para la vista.

- Zona 2, cambios locales: se quitó el selector de marca de salida; los artículos corresponden a las marcas de los DTE elegidos. Producción muestra el saldo global de sobrantes del día y las aves disponibles de los DTE. Si se usan sobrantes, el cierre en SAP queda pendiente de definir el lote de origen.

- El listado de Zona 2 usa las recepciones guardadas en cada producción y ya no consulta recepciones nuevas en SAP; el alta las sigue consultando al seleccionar camiones.

- Zona 2: Producción agrupa artículos por marca de los DTE y muestra aves usadas y disponibles, sumadas entre camiones de la misma marca. Pasa ESLint y build local; queda pendiente verificar visualmente en la app.

- El alta de Zona 2 abre Ingreso con selección de cliente y camiones. La producción se crea al continuar, con los ingresos seleccionados.

- El botón Nueva producción se integró al encabezado. El listado muestra el cliente o marca registrados y una referencia de orden SAP o DTE para distinguir las filas.

- En curso: listado por producción, alta con cliente y DTE seleccionados y reparto de salidas por lote. Pendiente verificación visual y funcional del flujo mixto en MARK TST.

- Zona 2 volvió al agrupamiento por marca y conserva la selección múltiple de camiones. Balance de masa y Zona 3 se ocultaron en la navegación. El botón único de Cierre ocupa el ancho disponible en móvil.

- Zona 2 permite seleccionar camiones antes de confirmar Ingreso y muestra los totales de la selección. Cierre ofrece un solo envío a SAP con reintento y detalle de errores.

- Zona 2 Vía 1 conserva el catálogo SAP al editar una producción confirmada. El cierre muestra los códigos guardados y omite las categorías sin producción.

- Zona 2: el cierre precarga fabricación con la fecha de Argentina y el lote cuando todos los ingresos traen el mismo SENASA.

- Zona 2: la carga de Vía 1 muestra los calibres en cajas disponibles en SAP para la marca de la producción.

- La carga pendiente de Don Domingo muestra los calibres normales aprobados 5, 6 y 10, con sus códigos SAP. Se mantiene la visualización de producciones históricas confirmadas.

- Las tarjetas de Cierre en mobile agrupan las salidas por tipo y muestran sus totales en filas completas.

- El recibo de producción permite editar el almacén de destino propuesto desde cada línea de la orden SAP.

- Cierre de Zona 2 permite crear y liberar la orden, emitir materia prima, registrar las cantidades reales de producto terminado y cerrar la orden en SAP. Los números figuran junto al lote en la misma tarjeta de Cierre.

- Zona 2 distingue el cierre local de los movimientos pendientes en SAP. Ingreso conserva la verificación manual y la confirmación vuelve a validar contra SAP. Producción admite cerrar con cajas B o B trozado aunque no se hayan cargado cajas normales. Los componentes modificados pasaron compilación de Vue, ESLint y Prettier. Vite no resolvió `sass-embedded` en el build completo de este entorno.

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

- Rediseño visual alineado a `mark-comercial-front` (solo estética, sin cambios de lógica ni de API): tokens de marca en `foundations`/`quasar.variables`, capa `src/css/styles/_brand.scss` para campos, botones, diálogos, menús y tablas de Quasar, login dividido y sidebar fijo en escritorio con menú lateral y encabezado en móvil. Sin tab bar inferior.

- Zona 1 (Balanza) rediseñada a nivel UX sin tocar cálculos ni contrato con el backend: encabezado de pasos Ingreso, Faena y Remito (`TruckSteps`), alertas inline de SAP (`TruckAlert`), checklist de datos para SAP en Ingreso, límites de longitud, Enter sin envío, confirmación al salir con cambios (`useLeaveGuard`) y lista con acción principal más menú "⋯". Pendientes de esta línea: estados de carga y confirmación tras guardar, y decisiones de negocio sobre promedio de planta, bruto de faena y valor por defecto de carga propia.

## Verificaciones

- Zona 2 verificada desde la app con los seis remitos SAP `7088` a `7093`. Las tres producciones de prueba quedaron finalizadas. Se comprobó disponibilidad por lote, cajas normales, B y B trozado, ajuste manual de aves, validación de vencimiento y reapertura del cierre guardado. El cierre aún anuncia alta automática de stock aunque el flujo actual guarda el cierre local.

- ESLint aprobó para el formulario de Zona 1 y el cliente de marcas. La sincronización autenticada desde el navegador con SAP queda pendiente de verificación.
- ESLint aprobó con Node `22.22.3`. Las comprobaciones con datos simulados cubrieron `401` tardío y vigente, `403`, respuestas fuera de orden, escritura serializada del balance y reintento del autoguardado.
- Verificado en Chromium local con API simulada. Ingreso, listado vacío, edición seguida por cambio de fecha, respuesta demorada, error de carga y reintento. Balance de Masa se verificó a 390 px sin desborde horizontal.
- Desarrollo cargó `.env.dev` y respondió al acceso directo a `/produccion/balance`. El build SPA cargó un `.env.prod` de prueba y compiló fuera del sandbox de Windows. Una URL inválida hizo fallar el build. La configuración de prueba fue retirada.
- `npm run lint:check` pasó con Prettier y ESLint sobre el frontend completo.
- Tras retirar las vistas inactivas, el build SPA volvió a pasar. En Chromium con API simulada, Producción abrió su proceso sin consultar balances y Balance de Masa guardó una edición usando el contrato documentado.
- El build SPA del rediseño visual y de Zona 1 compiló, con ESLint y Prettier en verde. Falta revisión visual en navegador de las pantallas operativas de Zona 1, 2 y 3.

## Pendientes

1. Configurar la URL confirmada de producción en `.env.prod` o en CI. Verificar flujos autenticados con el backend real y la recarga de rutas internas en el hosting.
2. Confirmar la persistencia y los permisos definitivos de Expedición. Hoy los datos quedan en el navegador y el permiso depende del nombre de la cuenta. La sesión sigue usando el token Bearer del backend actual y `localStorage`.
