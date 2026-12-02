# Control de gastos — especificación vigente

Fecha: 2026-10-06. Fuente de verdad para desarrollo y correcciones acordadas en Codex.

## Trabajo, privacidad y publicación

- Aplicación nueva sobre jonaymeli42-hub/Control-gastos. Trabajo desde el teléfono con Codex y su entorno remoto; no requiere carpeta personal ni otro chat.
- Conservar código, decisiones, instrucciones y estado en GitHub: el entorno remoto puede perder archivos entre sesiones.
- Probar temprano la subida de cambios. No afirmar guardado, respaldo o publicación sin comprobarlo.
- Publicar exclusivamente mediante GitHub Pages; no Vercel.
- Repositorio y archivos de Pages públicos; registros financieros privados en Firebase. No publicar datos reales, identificadores personales de acceso, contraseñas, tokens o secretos en el repositorio.
- No modificar aplicaciones existentes, salvo adaptación necesaria y comprobada del servicio compartido de respaldos.

## Orden obligatorio

1. Revisar repositorio, entorno y permisos; probar escritura.
2. Guardar y mantener esta especificación.
3. Resolver y probar acceso privado y Firestore Spark.
4. Revisar y adaptar respaldos existentes.
5. Probar guardar → respaldar → descargar → recuperar con datos ficticios.
6. Construir interfaz y operaciones.
7. Probar cálculos, meses, transferencias, ajenos y edición/eliminación.
8. Publicar en Pages y verificar archivos publicados.
9. Entregar URL y guiar prueba e instalación desde el teléfono.

## Almacenamiento y seguridad

- Firebase Cloud Firestore principal; Firebase Authentication y reglas que permitan únicamente la cuenta autorizada. Prohibidas reglas abiertas o modo de prueba.
- Mismos datos al entrar con la misma cuenta desde celular y computadora.
- Solo Spark, sin facturación, tarjeta ni prueba promocional. Verificar condiciones vigentes; sustituir funciones pagas por alternativas gratuitas.
- Guiar pasos de consola que requieran intervención. No prometer gratuidad eterna ni infalibilidad. Documentar dependencias, recuperación y traslado.
- Fecha local America/Argentina/Buenos_Aires. Hoy por defecto, fechas anteriores y cambios de mes permitidos.

## Respaldos compartidos

- Reutilizar https://respaldo-mis-apps.soft-bush-7594.workers.dev.
- Referencias existentes: Control-prestamos y Control-tarjetas en la misma cuenta GitHub. Google Cloud mencionado: respaldo-de-mis-apps; Google Drive API/OAuth; JSON privados en appDataFolder.
- Revisar implementación y configuración vigente; no asumir acceso al Worker ni credenciales. Obtener código vigente antes de modificarlo y documentar cambios.
- Identificador y formato propios para Gastos. Nunca mezclar, sobrescribir ni eliminar copias de las otras apps; conservar las anteriores.
- Copiar después de cambios, agrupar cambios cercanos, reintentar pendientes y mostrar última copia exitosa. Requiere app abierta e internet; no se necesita funcionar con app cerrada o teléfono apagado.
- Diferenciar guardado confirmado en Firebase de copia confirmada en Drive.
- Evitar que una instantánea incompleta o antigua de otro dispositivo perjudique recuperación; respaldar datos completos confirmados y versionados, con validación de integridad y antigüedad.
- Copia manual, listado, descarga y restauración con confirmación. Probar todas con datos ficticios antes de datos reales.
- Revisar publicación OAuth: Prueba/Producción todavía no confirmado. No crear otro servicio ni Apps Script si puede reutilizarse el existente.

## Modelo financiero

Una contabilidad personal, ubicaciones Efectivo y Virtual. Nunca llamar Galicia a Virtual. Importes en pesos con centavos; cálculos exactos sin errores de coma flotante. Los ingresos propios y los aportes de otras personas afectan el saldo real; los pagos se registran completos.

### Inicio

- Mes consultado; total disponible Efectivo + Virtual del mes.
- Tarjetas Efectivo y Virtual con Dinero actual; tocar abre la ubicación.
- Solo tres botones principales: + Sueldo diario, Movimiento Efectivo, Movimiento Virtual.
- Distinguir saldo del mes de dinero repartido en otros meses; no inventar arrastres.
- No hay Resumen de ajenos: el modelo vigente usa aportes recibidos, sin casos ni reclasificaciones.

### Sueldo diario y movimientos

- Sueldo: importe y fecha preseleccionada en hoy, editable para cargar días anteriores desde el mismo formulario. Siempre ingreso propio en Efectivo, sin pedir ubicación. También se puede editar después.
- Movimiento determina ubicación por botón. Tipos: gasto; otro ingreso (incluidos fijos); transferencia a otra ubicación; pase a otro mes; enviar a Ahorro / Préstamos; traer desde Ahorro / Préstamos.
- Importe, descripción y fecha actual editable. Ingresos: Propio por defecto o Aporte de otra persona. Gastos: importe completo, sin clasificar por persona. No exigir campos innecesarios.

### Efectivo y Virtual

- Efectivo: Dinero actual del mes arriba; lista diaria compacta, fecha pequeña a izquierda y movimientos a derecha. Cada entrada/regreso lleva al mes y día actuales y ubica hoy; mostrar hoy aun sin movimientos. Permitir consultar días/meses previos.
- Virtual: pestaña separada, Dinero actual del mes, ingresos/gastos/transferencias con descripción y fecha; consultar y editar historial.

### Meses y pases

- NO trasladar automáticamente saldos. Cada mes conserva lo suyo; mes nuevo empieza sin recibir saldo anterior.
- Pase manual registrado una vez vincula salida e ingreso de la misma ubicación en meses distintos. Ejemplo ficticio: octubre salida $5.000 «Para noviembre» y noviembre entrada $5.000 «Desde octubre».
- Pases no son ingresos nuevos ni consumo. Edición/eliminación mantiene ambas partes consistentes.
- Cambiar fecha de ingreso/gasto mueve operación y recalcula todos los meses afectados, sin arrastre.

### Transferencias

- Efectivo ↔ Virtual: una sola operación, dos efectos vinculados y atómicos. No ingreso/gasto. Editar/eliminar juntas sus partes; sin duplicados ni operaciones a medias.
- Evitar duplicados por reintentos o uso de dos dispositivos mediante identificadores estables y control de concurrencia.

### Opciones fijas

- Opciones rápidas reutilizables para ingresos/gastos, administración y modificación de importe en cada registro.
- Registro MANUAL cuando se cobra/paga; jamás generación automática por fecha.
- Opciones iniciales: los dos sueldos acordados, cuyos nombres e importes se configurarán únicamente en los datos privados. No incorporar nombres personales al código público.

### Aportes de otras personas — modelo definitivo acordado

- Reemplaza íntegramente los casos de dinero ajeno, cierres y reclasificaciones propuestos antes.
- Solo al registrar ingresos elegir Propio o Aporte de otra persona. Sueldo diario es siempre propio.
- Todos los gastos se registran completos, sin selector Mío/Ajeno, sin parcializar pagos ni vincular gastos a aportes.
- Ejemplo ficticio: ingreso de aporte $300.000 y pago de resumen $1.000.000; la diferencia del período es $700.000. No dividir el pago en registros individuales.
- Ambos tipos de ingreso suman al saldo; pago completo descuenta. Transferencias y pases no son nuevos ingresos ni gastos.
- En Evolución separar ingresos propios, aportes recibidos y gastos pagados; mostrar al desplegar el mes gastos menos aportes, y Ahorro / Préstamos por separado.
- Cada movimiento pertenece a su mes de fecha. No emparejar automáticamente aportes de otro mes ni trasladar saldos.
- Gastos menos aportes es la resta del período, no una obligación pendiente ni una ganancia confirmada. Si aportes superan gastos, mostrar diferencia negativa explícita, sin reclasificarla como ingreso propio.
- No Resumen de ajenos, casos, cierre, obligaciones por persona ni Pasar de ajeno a propio.

### Ahorro / Préstamos

- Solo registrar envíos y devoluciones manuales; no conexión automática ni cambios en Control-prestamos.
- Enviar descuenta de ubicación; traer suma. Varios movimientos al mes.
- Mostrar mensual enviado, devuelto, neto destinado = enviado − devuelto. Separar de ingresos/gastos comunes.
- No saldo acumulado de ahorro ni detalle de préstamos.

### Evolución

- Tarjetas mensuales amplias con importes legibles, combinando Efectivo + Virtual.
- Fila: mes, ingresos propios, aportes de otras personas, gastos completos y neto destinado a Ahorro / Préstamos.
- Tocar despliega importes exactos, detalle de ingresos/aportes/pagos y cálculo gastos − aportes recibidos del mes.
- Excluir transferencias y pases de totales de ingresos/gastos; nunca contarlos dos veces.
- Comparación por mes de fecha, sin arrastre ni asignación automática de aportes a pagos de otros meses.
- Al volver en uso habitual, mes actual y detalles cerrados. Durante consulta de otro mes conservar ese contexto hasta Volver al mes actual.

## Edición, aspecto y aceptación

- Todos los registros editables/eliminables; confirmar eliminación, recalcular saldos/resúmenes, conservar vínculos entre las partes de transferencias y pases.
- Pestañas inferiores fijas Inicio, Efectivo, Virtual, Evolución, Movimientos y Categorías; Respaldo como botón superior junto al tema.
- Botón pequeño de tema arriba en TODAS las pestañas, solo Claro/Oscuro; persistir elección coherentemente.
- Celular compacto, legible y adaptable a computadora; navegación clara y carga sencilla.
- Mostrar diseño con datos ficticios identificados y permitir correcciones antes de completar interfaz.
- Automatizar fechas, nunca fijos ni pases.
- Verificar aislamiento de cuenta, sincronización de dispositivos, errores de permisos/cuotas/red, respaldo completo, restauración validada, idempotencia y concurrencia.

## Corrección acordada: Historial y Movimientos

- Agregar una sección Historial para elegir cualquier mes anterior y recorrer sus pantallas con ese mes activo (ejemplo: septiembre desde octubre).
- En consulta histórica, Inicio/Efectivo/Virtual/Movimientos conservan el mes seleccionado; regresar a Efectivo no lleva a hoy hasta salir explícitamente del Historial. En uso normal se mantiene el comportamiento original de volver a hoy.
- Mostrar claramente el mes histórico y una acción Volver al mes actual. No hay arrastre de saldos.
- Agregar pestaña Movimientos con todas las operaciones de Efectivo y Virtual, ingresos propios/aportes, pagos completos, transferencias, pases y Ahorro / Préstamos. Consultar por mes y fecha. Transferencias/pases vinculados aparecen una sola vez en la vista conjunta; sus efectos siguen visibles en los saldos correspondientes.
- Evolución distingue ingresos propios, aportes recibidos y gastos completos, independiente de la vista conjunta.
- Preferencia confirmada: Historial y Movimientos son dos pestañas diferentes.

## Selector mensual visual

- Mes y año claramente visibles en el centro, flechas anterior/siguiente a los lados, tomando como referencia visual la captura de Control de tarjetas enviada por usuario (sin copiar sus datos).
- Si el mes seleccionado no es el actual, mostrar Volver al mes actual; debe funcionar tanto para meses anteriores como futuros y volver manteniendo la pestaña. Al volver al mes actual el botón desaparece.
- Conservar consulta del mes seleccionado entre las pestañas, sin arrastre automático. Permitir elegir un mes directamente tocando el nombre.

## Corrección posterior: consulta histórica sin pestaña propia

- Con las flechas mensuales, el usuario indica eliminar la pestaña Historial. Esta corrección reemplaza la decisión anterior de mantener dos pestañas nuevas.
- Pestañas finales acordadas: Inicio, Efectivo, Virtual, Evolución, Respaldo y Movimientos.
- Se mantiene consulta de meses anteriores mediante flechas y selección directa, contexto de mes elegido entre pantallas y Volver al mes actual. No se elimina ningún mes ni movimiento.

## Apariencia

- El usuario pide una apariencia más llamativa, manteniendo compacidad y legibilidad móvil.
- Demostración con cabecera azul profundo, saldo verde intenso, Efectivo en acento ámbar, Virtual violeta, iconos y modos Claro/Oscuro. Conservar solo tres acciones principales en Inicio.

## Calendario completo y posición al regresar

- Efectivo y Virtual muestran todos los días del mes consultado, incluidos los que no tienen movimientos; orden cronológico y día actual identificado.
- Al salir y regresar a Efectivo o Virtual, volver al mes y día actuales y desplazar la lista hasta hoy. Esta indicación posterior reemplaza conservar el mes histórico entre entradas a esas dos pestañas. Consultar otros meses sigue disponible mediante flechas dentro de cada pestaña.
- Evolución muestra meses consecutivos uno debajo de otro, incluidos los meses sin movimientos, sin crear registros ni trasladar saldos. Demostración: enero a diciembre del año actual; ampliar años si hay registros de otros años.
- Al salir y regresar a Evolución, volver al mes actual, ubicar su fila y cerrar detalles.


### Categorías y edición de todos los registros — 6 de octubre de 2026

La demostración agrega una pestaña Categorías independiente: crear, renombrar y quitar categorías, seleccionar categoría al registrar cada gasto y consultar totales por mes de Efectivo y Virtual. Quitar una categoría conserva sus gastos como Sin categoría, sin alterar importes ni saldos. Solo los gastos cuentan en estos totales.

Todos los registros de la demostración pueden editarse y eliminarse tocándolos en Efectivo, Virtual o Movimientos: ingresos propios y aportes, gastos, Ahorro / Préstamos, transferencias y pases entre meses. Se permite cambiar importe, descripción, fecha, ubicación, tipo y categoría cuando corresponde. Eliminar requiere confirmación; transferencias y pases se editan o eliminan como una sola operación con dos partes. Los saldos y totales se recalculan.

Validado en navegador móvil: categoría nueva, gasto categorizado, edición de importe y total, eliminación de categoría conservando gasto, eliminación de gasto y actualización de ambas partes de una transferencia. La demostración sigue usando datos ficticios en memoria; recargar descarta cambios. Estas pantallas aún no guardan datos financieros en Firebase.


### Detalle de categorías y navegación horizontal
Cada categoría despliega sus gastos del mes seleccionado, con fecha, ubicación, descripción e importe. Los gastos del detalle permiten editar y eliminar desde el mismo formulario. Las categorías vacías indican que no hay gastos en ese mes. La barra inferior ocupa una sola fila y permite desplazamiento horizontal, manteniendo visible la pestaña activa. Sigue siendo una demostración con datos ficticios en memoria.


### Visibilidad de Evolución y barra inferior
Respaldo ocupa la última posición de la barra. La navegación sigue en una sola fila deslizable, ahora con contenedor flotante redondeado, iconos y texto de mayor tamaño y pestaña activa resaltada. Evolución presenta cada mes como tarjeta con cuatro totales claramente rotulados, en dos columnas en celular y cuatro en pantallas amplias; conserva el despliegue de detalles y el regreso al mes actual al volver a la pestaña. Datos ficticios en memoria.


### Barra compacta fija y acceso superior al respaldo
Respaldo deja de ser una pestaña inferior y se abre desde un botón junto al selector de tema del encabezado. Las seis pestañas inferiores quedan fijas en una sola fila compacta sin desplazamiento horizontal: Inicio, Efectivo, Virtual, Evolución, Movimientos y Categorías.


## Activación del guardado del diseño aprobado

El usuario aprobó el diseño y autorizó conectar movimientos, categorías, edición/eliminación y respaldo con Firebase. `app.html` reutiliza la interfaz sin ejemplos financieros; `demo.html` permanece como demostración aislada. Todos los cambios se validan y confirman mediante transacción de un documento privado y una revisión creciente. Restauración completa validada con checksum, confirmación, copia previa y control de revisión. La publicación de reglas en el proyecto real requiere acceso administrativo; se guía con botón de copia y documento ACTIVAR-GUARDADO.md. Las pruebas en emulador y navegador no equivalen a confirmación en producción.


## Cuenta discreta e instalación
El usuario pide ocultar el panel permanente de Cerrar sesión/Revisar conexión: dejar indicador pequeño y controles en botón de cuenta del encabezado. El panel se muestra para iniciar sesión o atender errores. Se prepara instalación mediante manifest e iconos con inicio en app.html. La misma cuenta autorizada accede a los datos de Firebase desde distintos dispositivos; Drive se conecta por dispositivo. No modificar reglas de acceso para incorporar otras cuentas ni almacenar registros financieros en caché por instalarla.


## Mantener la sesión al cerrar la app
El usuario pide no volver a conectar Google en cada apertura. Firebase Auth usa persistencia local en este dispositivo, también en la configuración. Cerrar sesión sigue eliminando la sesión guardada. Los movimientos siguen privados en Firestore y sin almacenamiento financiero persistente local.


## Fechas exactas en los pases entre meses
El usuario pide elegir día, mes y año al pasar dinero. El formulario de pase muestra Fecha de salida y Fecha de entrada, que deben pertenecer a meses diferentes. Se registran las dos fechas elegidas, en la misma ubicación y con importes opuestos, como una sola operación. Al editar se conservan las fechas exactas existentes. Los rótulos Para/Desde incluyen el día de la contraparte.
## Clasificación de ingresos externos y cálculo mensual
Los nuevos ingresos externos usan el origen Ajeno o Préstamo y un destino mensual Tarjetas, Préstamos o una categoría de gasto. En Tarjetas se guarda `fundingTarget` con la tarjeta elegida de la Agenda; en una categoría se guarda su identificador para que el nombre pueda cambiar sin perder la clasificación. En Préstamos se utiliza la descripción como referencia, sin subcuentas ni selección de un préstamo específico. Los pagos de cada destino se comparan solo dentro del mismo mes. Si un gasto de Tarjeta o Préstamos ya recibió fondos por su destino habitual, esos importes se descuentan antes de aplicar fondos asignados también a su categoría; así no se contabiliza dos veces. Un gasto descubierto queda como gasto propio y el excedente queda separado de los ingresos propios. Ningún pago nuevo requiere enlace uno a uno con un ingreso.

Los ingresos propios reales incluyen únicamente operaciones clasificadas como Propio. Los fondos Ajeno/Préstamo que no se aplican a pagos identificados se muestran por separado y nunca se suman a los ingresos propios. Los pagos de Tarjeta se comparan por tarjeta usando el identificador compartido y el nombre normalizado para reunir registros históricos de la misma tarjeta que tengan identificadores distintos o diferencias de mayúsculas y acentos; la Agenda ya presenta esas tarjetas como una sola opción. Los pagos de Préstamos se comparan en conjunto cuando el identificador es `loans` o el nombre normalizado de la categoría comienza con Préstamo(s), incluso si el identificador es personalizado; un pago histórico sin tarjeta identificada no reduce fondos de una tarjeta por inferencia. Un faltante entre fondos externos y pagos identificados queda como gasto propio. No se trasladan excedentes entre meses.

El resumen de Inicio permite desplegar el cálculo por tarjeta y categoría: pagos, aporte aplicado, gasto propio y fondos externos sin aplicar. Los fondos sobrantes de una tarjeta no compensan pagos de otra categoría o tarjeta, ni se trasladan a otros meses.

En Inicio se muestran como entradas separadas los ingresos propios, los préstamos temporales recibidos, el dinero recibido de otros meses mediante pase manual y el diferencial de ingresos ajenos y préstamos. El total de entradas suma los cuatro importes sin contar los tres últimos como ingresos propios. El diferencial no es ingreso propio y no se duplica en el resultado personal; los pases manuales y préstamos temporales conservan su efecto actual en el dinero disponible, pero no alteran el resultado personal.

Los campos `fundingTarget` y `paymentTarget` son opcionales para conservar la validez de los registros y respaldos anteriores. Los históricos sin destino suficiente se muestran como no clasificados: no se adivina la tarjeta por la descripción y no se descuentan fondos ambiguos. Los pares `paymentLink` de la versión recién publicada se siguen leyendo y calculando por su destino; las nuevas altas ya no crean esos pares. Los respaldos nuevos incluyen los campos opcionales en el checksum y los antiguos siguen siendo válidos.
