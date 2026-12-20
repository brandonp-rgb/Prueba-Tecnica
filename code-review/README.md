## Fragmento A — Cálculo de mora

### Problemas encontrados

1. **Bug funcional:** cobra un día de mora el mismo día en que vence la cuota.
2. **Bug funcional:** desde el controller la mora sale siempre en cero, aunque el cliente deba meses.
3. **Bug funcional:** la mora negativa que reportó el cobrador no puede salir de este código tal como está, porque el resultado se corta en cero. Eso indica que hay otra versión u otro lugar del sistema que calcula la mora sin ese límite.
4. **Bug funcional:** la mora de una cuota ya pagada sigue creciendo, porque siempre se compara contra el día de hoy y no contra la fecha en que se pagó.
5. **Bug funcional:** si el crédito no existe, la petición se rompe en lugar de responder "no encontrado".
6. **Mala práctica:** la ruta y la lógica están dentro del controller, en vez de estar separadas en sus capas.

### Causa raíz

- La fecha de vencimiento se interpreta como medianoche en hora universal, que en Guatemala es las 6:00 p.m. del día anterior. Además se comparan horas exactas y no días de calendario, y el redondeo convierte medio día en un día completo. A partir de las 6:00 a.m. del día de vencimiento ya aparece un día de mora.
- El controller busca la fecha de vencimiento en el crédito, pero esa fecha vive en cada cuota del plan de pagos. Al no encontrarla, el cálculo da un valor inválido y la función lo convierte en cero sin avisar.
- No se revisa si el crédito existe antes de usarlo, y el error no llega al manejador central de errores.

### Impacto

- Se cobra mora que no corresponde: reclamos de clientes, mala imagen y posibles problemas legales.
- Los créditos morosos aparecen al día: no se cobran y los reportes muestran una cartera más sana de lo que es. Es el error más peligroso porque nadie lo nota.
- Los cobradores dejan de confiar en los números del sistema.

### Solución propuesta

- Manejar las fechas como días de calendario en la zona horaria del negocio, sin horas de por medio.
- Calcular la mora desde la cuota vencida más antigua que no se ha pagado. El mismo día del vencimiento todavía no es mora.
- Si una fecha no es válida, avisar con un error en lugar de devolver cero.
- Responder "no encontrado" cuando el crédito no existe, y separar la ruta, el controller y el cálculo en sus propias capas.
- Agregar pruebas para un día antes, el mismo día y un día después del vencimiento.

**Explicación para el junior:** la fórmula estaba bien pensada; el problema es la fecha que le entra. Una fecha sin zona horaria no significa "ese día en Guatemala". Para la mora solo importan los días del calendario, no las horas. Y cuando algo sale raro, es mejor que falle con un error claro a que devuelva un cero que parece correcto.

---

## Fragmento B — Registro de pago

### Problemas encontrados

1. **Bug funcional:** cuando llegan dos pagos al mismo crédito al mismo tiempo, el saldo queda mal.
2. **Bug funcional:** un doble clic o un reintento de la red registra el mismo pago dos veces.
3. **Bug funcional:** los pasos del pago no van juntos; si algo falla a la mitad, queda un pago guardado sin que baje el saldo.
4. **Bug funcional:** un crédito pagado completo puede no pasar nunca a cancelado, por cómo se comparan los decimales.
5. **Bug de seguridad y funcional:** no se valida el monto. Un monto negativo aumenta la deuda, y un monto enviado como texto se compara mal y puede rechazar pagos válidos.
6. **Bug funcional:** no revisa si el crédito existe ni si está anulado o cancelado.
7. **Bug funcional:** no actualiza el plan de pagos y guarda el pago sin tipo ni fecha.
8. **Mala práctica:** cuando el monto es inválido responde "error del servidor" en lugar de indicar que el dato enviado está mal.

### Causa raíz

- El código lee el saldo, calcula el nuevo saldo y luego lo guarda, sin bloquear el crédito mientras tanto. Si dos pagos leen el mismo saldo antes de que alguno guarde, los dos restan sobre el mismo número y uno de los pagos se pierde. Por eso pasa más en horas de alto tráfico.
- No hay forma de reconocer que dos peticiones son el mismo pago.
- Las tres escrituras (guardar el pago, actualizar el saldo y cambiar el estado) están separadas, sin una transacción que las haga "todo o nada".
- Las computadoras guardan los decimales de forma aproximada, así que después de varios pagos el saldo puede quedar en una fracción mínima en lugar de cero exacto.
- La base de datos devuelve los montos como texto, y comparar textos no es lo mismo que comparar números.

### Impacto

- Se pierde dinero o se cobra de más; los saldos no cuadran con lo que pagaron los clientes.
- Clientes con cobros dobles: reclamos, devoluciones y pérdida de confianza.
- Datos inconsistentes que alguien tiene que corregir a mano.
- Créditos ya pagados que siguen apareciendo como activos.
- Riesgo de que alguien manipule el saldo enviando montos negativos.

### Solución propuesta

- Hacer todo el pago dentro de una transacción, para que se guarde todo o nada.
- Bloquear el crédito mientras se registra el pago, para que un segundo pago espere a que termine el primero y vea el saldo ya actualizado.
- Usar una llave de idempotencia: un identificador único por pago que permita reconocer y descartar los repetidos.
- Validar el monto con un esquema: debe ser un número mayor a cero y con máximo dos decimales.
- Hacer los cálculos de dinero en centavos (números enteros) y considerar el crédito cancelado cuando el saldo llega a cero o menos.
- Revisar que el crédito exista y que esté activo o en mora, y actualizar las cuotas del plan dentro de la misma transacción.

**Explicación para el junior:** es como dos cajeros con la misma libreta: los dos leen "debe mil", los dos restan quinientos y los dos escriben "quinientos". Se cobraron mil pero el saldo solo bajó quinientos. La transacción con bloqueo es como decir "mientras yo tengo la libreta, nadie más la toca", y la llave de idempotencia funciona como el número de boleta: la misma boleta no se cobra dos veces.

---

## Fragmento C — Historial de créditos (backend y frontend)

### Problemas encontrados

**Backend**

1. **Bug de seguridad:** inyección SQL; lo que se escribe en la dirección se mete directo en la consulta.
2. **Bug de seguridad:** cualquiera puede ver el historial de cualquier cliente con solo cambiar el número en la dirección.
3. **Bug de seguridad:** cuando hay un error, la respuesta incluye la configuración de la base de datos (con la contraseña) y el detalle técnico del error.
4. **Bug de rendimiento y seguridad:** trae todas las columnas y todos los registros, sin paginación.

**Frontend**

5. **Bug funcional:** la página se rompe. No solo cuando el cliente no tiene créditos: se rompe siempre al cargar, antes de que lleguen los datos.
6. **Bug funcional:** el nombre del cliente no viene en esa consulta, así que el título queda vacío aunque haya créditos.
7. **Bug funcional:** si se cambia de cliente sin salir de la página, se siguen mostrando los créditos del cliente anterior.
8. **Bug funcional:** si el servidor responde con error, la página se rompe en lugar de mostrar un mensaje.
9. **Mala práctica:** pide los datos directamente desde el componente, sin estado de carga, sin caché y sin reintentos.

### Causa raíz

- El dato del usuario se mezcla con el comando SQL. Si alguien escribe una condición que siempre es verdadera, la consulta devuelve los créditos de todos los clientes, y con otras variantes se pueden leer otras tablas.
- La ruta nunca verifica quién es el usuario ni si tiene permiso para ver a ese cliente.
- El manejo de errores envía al navegador información interna que nunca debería salir del servidor. Desde ahí llega a los logs.
- La página intenta leer el primer crédito de la lista antes de que la lista tenga datos.
- La consulta solo lee la tabla de créditos; el nombre está en la tabla de clientes y no se une.
- La carga de datos está configurada para ejecutarse una sola vez, sin tomar en cuenta el cambio de cliente.
- No se revisa si la respuesta del servidor fue exitosa antes de usarla.

### Impacto

- Cualquier persona podría llevarse los datos de todos los clientes (nombres, DPI, teléfonos y montos). Para una financiera esto significa multas, problemas legales y una pérdida de confianza difícil de recuperar.
- Quien vea la contraseña filtrada tiene acceso directo para leer, cambiar o borrar toda la base de datos.
- Los operadores se quedan con una pantalla en blanco y no pueden atender a los clientes.
- Se pueden tomar decisiones de cobro sobre el cliente equivocado.

### Solución propuesta

- Usar consultas con parámetros o el ORM, para que el dato del usuario nunca se confunda con el comando.
- Exigir inicio de sesión y verificar que el usuario tenga permiso sobre ese cliente; si no, negar el acceso.
- Manejar todos los errores en un solo lugar que registre el detalle en el servidor, sin secretos, y que al usuario solo le muestre un mensaje general.
- Validar que el identificador del cliente sea un número, pedir solo las columnas necesarias, incluir el nombre del cliente y paginar los resultados.
- En el frontend, usar React Query para pedir los datos, mostrar estados de carga, error y "sin créditos", y volver a pedir los datos cuando cambie el cliente.

**Explicación para el junior:** tres reglas que siempre te van a cuidar. Nunca metas lo que escribe el usuario dentro de una consulta. Que alguien pueda escribir un número en la dirección no significa que tenga permiso de verlo. Y los detalles internos de un error van al registro del servidor, nunca al usuario. En React, recuerda que la página se dibuja antes de que lleguen los datos: piensa siempre en "cargando", "error" y "vacío".

---

## Fragmento D — Hook de filtrado de créditos

### Problemas encontrados

1. **Bug de rendimiento:** se forma un ciclo infinito en el que el componente se vuelve a dibujar sin parar.
2. **Mala práctica:** guarda como estado un resultado que se puede calcular a partir de los datos que ya tiene.
3. **Bug de rendimiento:** aunque se le indique cuándo ejecutarse, el ciclo puede seguir si los filtros llegan como un objeto nuevo cada vez.
4. **Bug funcional:** la primera vez muestra la tabla vacía por un momento, antes de mostrar los datos.
5. **Bug funcional:** se rompe si algún crédito no tiene nombre de cliente.
6. **Bug de rendimiento:** repite el mismo cálculo del texto buscado por cada registro de la tabla.
7. **Bug de rendimiento:** filtra con cada tecla, sin esperar a que el usuario termine de escribir.

### Causa raíz

- El efecto que filtra no tiene indicado cuándo ejecutarse, así que corre después de cada dibujo. Dentro guarda una lista nueva, eso provoca otro dibujo, y el efecto vuelve a correr. El ciclo nunca termina. Con pocos registros casi no se nota; con más de 200, cada vuelta filtra todo de nuevo y la pantalla se congela.
- La raíz real es guardar un dato derivado: la lista filtrada sale de los créditos y los filtros, así que no necesita su propio estado ni un efecto que lo mantenga actualizado.
- React compara los filtros por referencia; un objeto creado de nuevo en cada dibujo siempre parece distinto.

### Impacto

- La aplicación se congela justo para los usuarios que manejan más créditos.
- Alto consumo de procesador y batería en las computadoras y tablets de los operadores.
- Los operadores pierden tiempo y terminan evitando el filtro, que es la herramienta que les ahorra trabajo.

### Solución propuesta

- Eliminar el estado y el efecto, y calcular la lista filtrada de forma memorizada para que solo se recalcule cuando cambien los créditos o los valores de los filtros.
- Usar los valores simples de los filtros (el estado y el texto) en lugar del objeto completo.
- Preparar el texto buscado una sola vez y proteger el caso en que falte el nombre del cliente.
- Esperar unos milisegundos después de la última tecla antes de filtrar (debounce).
- Con miles de registros, filtrar en el servidor y no en el navegador.

**Explicación para el junior:** los efectos son para comunicarse con el exterior (pedir datos, temporizadores), no para calcular cosas. Si un dato se puede obtener de lo que ya tienes, calcúlalo directamente. Y si un efecto guarda estado, siempre pregúntate: "¿cuándo se detiene esto?". Aquí la respuesta era: nunca.

---

## Conclusión

Los cuatro fragmentos comparten los mismos cuatro hábitos por mejorar:

1. Pensar en los casos raros: qué pasa si el dato no existe, viene vacío, viene en otro formato o es negativo.
2. Pensar en dos personas usando lo mismo al mismo tiempo.
3. No confiar en lo que envía el usuario: validarlo todo y nunca meterlo directo en una consulta.
4. No esconder los errores: un cero o una lista vacía silenciosa es peor que un error claro.

Las pruebas para casos borde (el mismo día del vencimiento, dos pagos simultáneos, un cliente sin créditos, cientos de registros en la tabla) habrían detectado casi todos estos problemas antes de llegar a producción.
