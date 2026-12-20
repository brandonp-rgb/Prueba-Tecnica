# Resumen del Análisis y Diseño — Sección 4

Versión corta de las respuestas. Cada pregunta responde directamente los tres puntos que pide la prueba. El detalle completo, con diagramas y ejemplos de consultas, está en ANALISIS.md.

---

## Pregunta 1 — Diseño de sistema: pagos con picos de 500 por segundo

### ¿Cómo rediseñaría el flujo de pagos?

Primero revisaría lo más barato, porque muchas veces basta: medir dónde se va el tiempo, agregar índices, ajustar el número de conexiones a la base de datos, poner más instancias de la API detrás de un balanceador y hacer que las transacciones sean lo más cortas posible.

Si eso no alcanza, separaría **recibir el pago** de **procesar el pago** con una cola de mensajes:

1. La API valida el pago, lo guarda como "recibido", lo envía a una cola y responde de inmediato con el número del pago. El cliente ya no espera a que termine todo el proceso.
2. La cola guarda los pagos en orden y absorbe los picos de fin de mes en lugar de saturar la base de datos.
3. Varios procesos de fondo (workers) toman los pagos de la cola y los aplican con transacción y bloqueo del crédito. Si hace falta más velocidad, se agregan más workers.
4. El cliente ve el pago como "en proceso" y luego como "aplicado", ya sea consultando su estado o recibiendo un aviso.

Para no perder pagos si el servidor se cae entre guardar el pago y enviarlo a la cola, en la misma transacción se guarda el pago y un registro de "mensaje pendiente", y un proceso aparte se encarga de publicarlo (patrón outbox).

### ¿Qué nuevos riesgos introduce y cómo los mitigaría?

- **Un pago procesado dos veces:** las colas pueden entregar el mismo mensaje más de una vez. Se evita con una llave de idempotencia que permite reconocer los pagos ya aplicados.
- **Dos pagos del mismo crédito al mismo tiempo:** se envían los pagos de un mismo crédito a la misma partición de la cola para procesarlos en orden, y se mantiene el bloqueo del crédito.
- **Pagos que fallan siempre:** se reintentan pocas veces y luego pasan a una cola de errores que alguien revisa; al cliente se le avisa que el pago fue rechazado.
- **El saldo no se actualiza al instante:** se muestra el pago como "en proceso" y se pone una alerta si la cola tarda demasiado.
- **Más piezas que pueden fallar:** monitoreo del tamaño de la cola, del tiempo de procesamiento y de los errores.
- **Mensajes perdidos:** patrón outbox y una cola que conserve los mensajes aunque se reinicie.

### ¿Qué le diría al equipo de negocio sobre la transición?

Que el pago se va a recibir al instante y se terminará de aplicar unos segundos después; que el cliente lo verá unos segundos como "en proceso" y luego como "aplicado", y que ningún pago se pierde porque todos quedan registrados desde el primer momento. Que el cambio se activará poco a poco (primero una parte pequeña de los pagos, revisando que todo cuadre) y que, si algo falla, se puede regresar al sistema actual sin afectar a los clientes. Y que conviene avisar a atención al cliente para que esos segundos de espera no se reporten como un error.

---

## Pregunta 2 — Deuda técnica

### ¿Cómo priorizaría qué refactorizar primero y con qué criterio?

El criterio es combinar el **riesgo** de cada parte con **qué tan seguido se modifica**:

- Riesgo alto y se toca seguido: se atiende de inmediato.
- Riesgo alto pero casi no se toca: se protege con pruebas.
- Riesgo bajo y se toca seguido: se mejora poco a poco.
- Riesgo bajo y casi no se toca: se deja como está.

En la práctica, lo primero serían las consultas SQL armadas pegando texto, porque son un riesgo de seguridad actual y suelen arreglarse rápido. Después, el código de dinero que más cambia y más falla (pagos, saldos, mora): primero se le agregan pruebas y luego se saca la lógica de los controllers.

Para no detener las entregas: cada vez que alguien toca un archivo para una función nueva, lo deja un poco mejor (regla del boy scout), y las partes nuevas se construyen bien hechas al lado de las viejas, que se van reemplazando por partes hasta poder eliminarlas.

### ¿Cómo convencería a un product manager de reservar tiempo en cada sprint?

Hablando de lo que le importa: tiempo, dinero y riesgo, no de "código feo".

- **Con datos:** cuántos incidentes hubo, cuántas horas costaron y cuánto más tardan las funciones que tocan las partes desordenadas.
- **Con el riesgo:** una inyección SQL no es un bug menor, puede significar una filtración de datos, multas y daño a la reputación.
- **Atado a sus objetivos:** ordenar ciertas partes es lo que permite entregar más rápido lo que él mismo está pidiendo.
- **Con una propuesta concreta:** un porcentaje fijo de cada sprint (alrededor del 15 al 20 %) y resultados visibles cada mes: menos incidentes, entregas más rápidas y más código con pruebas.

La idea es presentarlo como mantenimiento: igual que un carro, si nunca se le da servicio, un día se para.

### ¿Qué estrategia usaría para agregar tests sin romper el sistema?

1. Antes de cambiar nada, escribir pruebas que registren lo que el sistema hace hoy, aunque esté mal (pruebas de caracterización). Si al refactorizar algo cambia sin querer, las pruebas lo avisan.
2. Empezar por los endpoints más críticos, como pagos y creación de créditos, probándolos desde afuera: enviar la petición y revisar la respuesta y la base de datos.
3. Usar una base de datos de pruebas que se cree desde cero en cada ejecución.
4. Ejecutar las pruebas automáticamente en cada pull request y no permitir mezclar cambios que las rompan.
5. Con esa red de seguridad, mover la lógica de los controllers a services poco a poco.
6. Si una prueba descubre un bug existente, documentarlo y corregirlo en un cambio aparte, sin mezclar refactorización con cambios de comportamiento.

---

## Pregunta 3 — Mentoring: el crédito más grande por cliente

### ¿Cuál es el problema con este enfoque en producción?

Traer todos los créditos a Node.js para agruparlos funciona con pocos registros, pero no con millones:

- Carga millones de filas en la memoria del servidor y puede tumbar la API.
- Hace viajar millones de filas por la red para quedarse con una por cliente.
- Node.js trabaja en un solo hilo: mientras recorre todos los registros, deja de atender las demás peticiones.
- Se vuelve más lento cada mes, porque los créditos solo aumentan.
- Desperdicia a la base de datos, que está hecha justamente para agrupar y lo resuelve mucho más rápido devolviendo una fila por cliente.

### La consulta SQL correcta

La solución es que la base de datos haga la agrupación:

- **Si solo se necesita el monto:** una consulta que agrupe los créditos por cliente y obtenga el monto máximo de cada grupo.
- **Si se necesita el crédito completo** (su identificador, estado y fecha): una consulta que, por cada cliente, ordene sus créditos del más grande al más pequeño, les asigne una posición y se quede solo con el primero (funciones de ventana de MySQL 8).
- **Empates:** si un cliente tiene dos créditos con el mismo monto máximo, se decide si se devuelve solo uno (desempatando por el más antiguo) o ambos.
- **Rendimiento:** un índice por cliente y monto permite que MySQL lo resuelva leyendo solo el índice.

Las dos consultas se probaron contra la base del proyecto y devuelven un resultado por cliente. El texto exacto de ambas está en ANALISIS.md.

### ¿Cómo enmarcaría el feedback para que sea constructivo?

1. Reconocer lo que hizo bien: el resultado es correcto y entendió el problema.
2. Preguntar en lugar de ordenar: "¿qué pasaría con esto si tuviéramos cinco millones de créditos?", para que él mismo descubra el problema.
3. Enseñar el principio y no solo la corrección: la base de datos debe encargarse del trabajo con datos (filtrar, agrupar, sumar) y la aplicación debe recibir solo los resultados.
4. Resolverlo juntos y comparar los tiempos de ambas versiones con muchos datos; ver la diferencia convence más que cualquier explicación.
5. Darlo en privado y por escrito en el pull request, en tono de conversación, y cerrar con algo positivo.

El objetivo es que entienda el porqué y quiera seguir aprendiendo, sin miedo a enviar su siguiente pull request.

---

## Pregunta 4 — Decisión de arquitectura: stored procedures o Node.js

### Argumentos a favor y en contra

**Stored procedures en MySQL**

- A favor: se ejecutan junto a los datos, con menos viajes por la red; si varias aplicaciones usan la misma base, todas aplican la misma regla; pueden ser muy rápidos para procesar grandes volúmenes.
- En contra: son difíciles de probar y depurar; muchas veces se cambian directamente en la base sin quedar en el control de versiones; dejan la lógica repartida en dos lugares; pocos desarrolladores los dominan; atan el sistema a MySQL, y escalar la base de datos es más caro que escalar la API.

**Lógica en Node.js**

- A favor: es fácil de probar automáticamente; queda en el control de versiones y se revisa en cada pull request; el equipo ya domina el lenguaje; es más fácil de depurar y no ata el sistema a una base de datos.
- En contra: hace más viajes a la base de datos; otra aplicación que escriba directamente en la base podría saltarse las reglas, y para procesar millones de registros puede ser más lento.

### ¿Cuál elegiría para este sistema y por qué?

Las reglas de negocio en Node.js y el trabajo pesado de datos en consultas SQL ejecutadas desde Node.js, que es como quedó construida la solución:

- En Node.js van el cálculo de cuotas, el reparto de los pagos, la mora y el redondeo de la última cuota. Son reglas que cambian, que manejan dinero y que necesitan pruebas; así quedan probadas y revisadas.
- En consultas SQL van las agrupaciones y sumas de muchos registros: el resumen del dashboard, el reporte de mora y el listado con días de atraso. La base de datos lo hace mejor y a la aplicación solo llegan unas pocas filas.

Así la base de datos hace lo que mejor sabe hacer y la lógica del negocio se mantiene en un solo lugar, versionada y con pruebas.

### ¿Cambia la respuesta con un DBA dedicado?

Sí, en parte. Con un DBA dedicado tendría sentido llevar a stored procedures o vistas los reportes más pesados, como un cierre de mes sobre millones de registros, siempre que estén en el control de versiones, tengan pruebas y pasen por revisión. Las reglas de negocio se quedarían en Node.js.

Si solo hay desarrolladores backend, todo debería quedarse en Node.js: si nadie domina los stored procedures, terminan siendo una caja negra que nadie se atreve a modificar.

La decisión no depende solo de la tecnología, sino de quién va a mantener ese código en el futuro.
