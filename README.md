# ABG v1.0.3
Bot de Discord desde cero, Node.js 20+, Discord.js v14 y MongoDB Atlas. Sin dashboard web.

## Instalación
1. `npm install`
2. Copia `.env.example` a `.env` y completa los datos.
3. Activa los intents Guilds, Guild Members, Guild Messages y Message Content en Discord Developer Portal.
4. `npm run deploy`
5. `npm start`

## Moderación
`/ban`, `/kick`, `/timeout`, `/untimeout`, `/warn`, `/warnings`, `/clearwarnings`, `/modpanel`.

## AutoMod y configuración
`/automod` abre configuración interactiva para activar/desactivar antispam, enlaces, invitaciones, malas palabras y menciones masivas.
`/modroles` permite configurar varios roles de moderación y administración.
`/modlogs` permite establecer el canal de registros.

AutoMod requiere que el bot tenga permisos Manage Messages y que su rol esté por encima de los miembros a los que modera. Los filtros son reglas básicas configurables; revisa las excepciones y permisos de tu comunidad antes de activarlos.

## Seguridad
No compartas `.env` ni publiques el token. El código se entrega para pruebas; verifica permisos e intents en un servidor de prueba antes de producción.

## Comunidad
`/welcome` abre un panel para activar bienvenida/despedida, seleccionar canales y editar mensajes.
Variables disponibles: `{user}`, `{username}`, `{server}`, `{count}`.
`/autoroles` configura hasta 10 roles seleccionables por los miembros.
`/autoroles-publicar` publica el panel de botones de autorroles en el canal actual.


## ABG v1.0.5 — Sistema de tickets
- `/ticket-config`: configura categoría, canal de registros, rol de soporte (puedes repetir para añadir varios) y límite de tickets abiertos.
- `/ticket-panel`: publica el panel de apertura.
- Botones: abrir, reclamar, añadir usuario, generar transcripción y cerrar.
- Los tickets se crean como canales privados y quedan registrados en MongoDB.
- La transcripción descarga hasta los últimos 1.000 mensajes como TXT.

Para usarlo, asigna al bot permisos de Gestionar canales, Ver canales, Enviar mensajes, Leer historial y Adjuntar archivos. Activa el intent de miembros y mensajes según la configuración del proyecto.

## v1.0.6 — Niveles y experiencia
- XP automática al conversar, con cooldown por usuario y servidor.
- `/rank` muestra nivel, XP, progreso y posición.
- `/leaderboard` muestra el top 10 del servidor.
- `/levels-config` permite activar/desactivar XP, elegir canal de avisos y controlar anuncios.
- Datos persistidos por servidor y usuario en MongoDB.

Los niveles usan una curva cuadrática: el nivel se calcula a partir de XP total. La ganancia de XP se limita por mensaje y no se otorga a bots ni mensajes demasiado cortos.


## ABG v1.0.7 — Economía

Comandos: `/balance`, `/daily`, `/work`, `/deposit`, `/withdraw`, `/pay`, `/shop`, `/buy`, `/inventory` y `/economy-panel`. El panel tiene botones funcionales. Los saldos e inventarios se guardan en MongoDB y están separados por servidor. Recompensa diaria: 500 monedas; trabajo: 100–250 monedas con espera de una hora. La tienda inicial incluye tres artículos cosméticos registrados en el inventario.

Despliegue: ejecutar `npm install`, configurar `.env`, ejecutar `npm run deploy` y luego `npm start`. Requiere Node.js 20+ y los intents/permisos indicados en la guía inicial.


## ABG v1.0.8 — Sorteos
- `/giveaway crear`: publica un sorteo con premio, duración, ganadores y canal opcional.
- Botón **Participar**: permite entrar y salir del sorteo; bloquea bots y participaciones después del cierre.
- `/giveaway finalizar`: finaliza anticipadamente y selecciona ganadores.
- `/giveaway reelegir`: vuelve a seleccionar ganadores entre los participantes.
- Los sorteos activos se revisan automáticamente al iniciar el bot y cada 15 segundos.
- Los registros se guardan en MongoDB y se asocian al servidor.

Permiso requerido para administrar sorteos: **Gestionar servidor**. El bot necesita permisos para enviar mensajes, insertar enlaces y leer el historial del canal para actualizar los mensajes.

## ABG v1.0.9 — Encuestas interactivas
- `/encuesta crear`: pregunta y entre 2 y 5 opciones separadas por `|`; duración opcional en minutos (0 o sin valor = sin cierre automático).
- Botones de voto, un voto por usuario y posibilidad de cambiar la elección.
- Resultados visibles en el embed y mediante botón privado.
- `/encuesta resultados`: consulta el recuento.
- `/encuesta cerrar`: cierre manual para miembros con Gestionar servidor.
- Cierre automático y persistencia de votos en MongoDB.

## ABG v1.1.0 — Recordatorios
- `/recordatorio crear`: crea un recordatorio con fecha ISO 8601 y zona horaria explícita; opcionalmente se envía a un canal.
- Si no se indica canal, el bot intenta entregar el recordatorio por mensaje privado.
- Repetición: una vez, diaria o semanal.
- `/recordatorio listar` y `/recordatorio panel`: muestran tus recordatorios activos.
- Botones para marcar completado o cancelar; `/recordatorio cancelar` también permite cancelar por ID.
- Persistencia MongoDB y comprobación automática cada 15 segundos.
- Para recordatorios en canales, el bot necesita permiso para enviar mensajes e insertar enlaces. Para entrega privada, el usuario debe permitir mensajes directos del bot.

## ABG v1.1.1 — Mensajes programados
- `/mensaje-programado crear`: programa publicaciones en un canal con fecha ISO 8601 y zona horaria.
- Repetición opcional: una vez, diaria o semanal.
- `/mensaje-programado listar` y `/mensaje-programado panel`: muestran publicaciones activas y pausadas.
- `/mensaje-programado editar`: cambia el contenido de una publicación pendiente.
- `/mensaje-programado cancelar`: elimina una programación.
- Botones de panel para pausar, reanudar y cancelar.
- Publicación automática cada 15 segundos mediante el proceso del bot; estado y contador guardados en MongoDB.
- Administración protegida por el permiso Gestionar servidor. El bot necesita permiso Enviar mensajes en el canal elegido.


## Comandos personalizados (v1.1.2)
Los administradores pueden usar `/comando-personalizado crear`, `editar`, `eliminar`, `listar` y `probar`.
Los miembros ejecutan los comandos con el prefijo configurado (por defecto `!`), por ejemplo `!reglas`.
Variables disponibles: `{user}`, `{username}`, `{server}`, `{memberCount}`, `{channel}` y `{date}`.
Las respuestas pueden publicarse como texto o embed. Los comandos se guardan por servidor en MongoDB.


## Logros y recompensas (v1.1.3)
`/logros` muestra los logros desbloqueados y permite cambiar al panel de progreso mediante botones.
Los logros se conceden automáticamente por actividad de chat, niveles, compras y patrimonio de economía.
Incluye hitos de 1/100/1.000 mensajes, niveles 5/10, primera compra y patrimonio de 5.000/25.000 monedas.
Cada logro se registra por usuario y servidor en MongoDB para evitar duplicados.


## Perfiles interactivos (v1.1.4)
`/perfil [usuario]` abre una ficha privada con nivel, XP, posición en el ranking, mensajes, cartera, banco, patrimonio y logros.
Los botones cambian entre Resumen, Inventario y Logros sin ejecutar comandos adicionales.
Los datos se consultan desde los mismos modelos MongoDB usados por niveles, economía y logros.

\n## Cumpleaños (v1.1.5)
- `/cumpleanos registrar dia mes [anuncio_publico]`: registra día y mes, sin almacenar año de nacimiento. Los anuncios públicos son opcionales y están desactivados por defecto.
- `/cumpleanos consultar [usuario]` y `/cumpleanos eliminar`: consulta o elimina el registro.
- `/cumpleanos configurar`: administradores pueden activar el módulo, elegir canal, recompensa y zona horaria IANA (por ejemplo `America/Santiago`).
- `/cumpleanos panel`: muestra la configuración.
- El proceso revisa los cumpleaños cada hora. En años no bisiestos, los nacidos el 29 de febrero se celebran el 28.
- La recompensa se entrega como monedas en la cartera del servidor, una vez por año. Si el anuncio es privado, se intenta enviar un DM; los DMs cerrados no impiden la recompensa.

\n## Estadísticas del servidor (v1.1.6)
- `/estadisticas`: panel interactivo con vistas General, Actividad y Economía, más botón para actualizar.
- General muestra miembros, canales, categorías, roles y usuarios con progreso.
- Actividad muestra mensajes y XP registrados por el sistema de niveles, además del top 5.
- Economía muestra usuarios con cartera y monedas totales en circulación.
- Los totales de actividad y economía proceden de los datos guardados por ABG en MongoDB; no representan mensajes históricos anteriores a la instalación del bot.

\n## Invitaciones y referidos (v1.1.7)
- `/invitaciones configurar`: activa el seguimiento, define el canal de avisos y la recompensa por referido.
- `/invitaciones panel`, `/invitaciones ranking` y `/invitaciones usuario`.
- El bot compara los usos de invitaciones antes y después de cada entrada y registra el invitador cuando Discord permite identificarlo.
- Requiere el intent **Guild Invites** (incluido en el código) y el permiso **Gestionar servidor** para consultar invitaciones.
- El conteo comienza desde que ABG puede obtener una primera captura de invitaciones; no recupera referidos históricos. Invitaciones vanity, usos simultáneos o invitaciones no consultables pueden quedar sin atribución.

\n## Tarjetas avanzadas de bienvenida (v1.1.8)
- El comando `/welcome` mantiene el panel interactivo de bienvenida y despedida.
- Nuevo botón **Diseño de tarjeta**: configura color HEX, imagen/banner HTTPS y pie personalizado.
- Nuevo botón **Vista previa**: muestra cómo se verá la tarjeta con los datos del servidor y del administrador.
- Los mensajes admiten `{user}`, `{username}`, `{server}` y `{count}`.
- La bienvenida usa embed con avatar, banner opcional y pie personalizado. La despedida conserva su embed.


## Autoroles avanzados (v1.1.9)

- `/autoroles`: selecciona hasta 10 roles que los miembros podrán autoasignarse.
- `/autoroles-publicar`: publica el panel interactivo en el canal donde se ejecuta.
- `/autoroles-auto`: selecciona hasta 10 roles que se entregan automáticamente al ingresar.
- El panel público permite seleccionar varios roles a la vez y sincroniza altas y bajas.
- Las configuraciones se guardan por servidor en MongoDB (`selfRoles` y `joinRoleIds`).
- El bot valida que los roles no sean `@everyone`, administrados por integraciones y que estén debajo del rol más alto del bot.

**Permisos necesarios:** el bot requiere `Gestionar roles` y su rol debe estar por encima de todos los roles configurados. El servidor debe tener habilitado el intent de miembros (`GuildMembers`).


## Invitaciones avanzadas (v1.2.0)

- `/invitaciones configurar`: activa/desactiva el seguimiento, define canal de avisos y recompensa en monedas.
- `/invitaciones panel`: panel privado con estado, referidos, invitadores y códigos detectados; incluye botones para actualizar y abrir el ranking.
- `/invitaciones ranking`: top 10 invitadores.
- `/invitaciones usuario`: resumen y últimos cinco referidos de un miembro.
- `/invitaciones sincronizar`: establece una nueva línea base de códigos y usos.
- La atribución solo se realiza cuando ABG detecta exactamente una invitación cuyo contador aumentó. Si hay varios cambios simultáneos o falta una línea base, no adivina el invitador.
- Requiere el intent `GuildInvites`/`GuildMembers` y el permiso **Gestionar servidor** para leer invitaciones.
- Los registros y recompensas son por servidor y se guardan en MongoDB.


## Moderación avanzada (v1.2.2)

- Cada acción de moderación registra un caso por servidor en MongoDB.
- Los casos incluyen número secuencial, usuario, moderador, acción, motivo y fecha; timeout también guarda su duración.
- `/modcase numero` consulta un caso y `/modhistory usuario` muestra los últimos diez casos.
- `/clearwarnings` registra en el historial la limpieza de advertencias.
- Si está configurado `modLogChannelId`, las acciones se publican también en ese canal.
- El panel `/modpanel` mantiene sus acciones interactivas y vuelve a validar permisos y jerarquía al ejecutar.


## Canales de voz temporales (v1.2.3)

- `/canales-temporales configurar`: define el canal de entrada, categoría opcional, plantilla de nombre (`{username}`) y límite inicial.
- `/canales-temporales estado` y `/canales-temporales desactivar`: consulta o pausa el sistema.
- Al entrar al canal disparador, ABG crea una sala privada de voz, asigna al creador como propietario y lo mueve a ella.
- Las salas vacías se eliminan automáticamente.
- `/canal-control`: el propietario puede bloquear/desbloquear, cambiar el límite, renombrar o eliminar su sala.
- El bot necesita permisos **Manage Channels**, **Move Members** y permisos para ver/conectar canales de voz. Activa el intent **Guild Voice States** (incluido en `Guilds` en Discord.js v14).


## Respuestas automáticas (v1.2.4)

- `/respuestas-auto crear`: define nombre, palabra/frase disparadora, respuesta, tipo de coincidencia, enfriamiento por usuario y canal opcional.
- Coincidencias disponibles: contiene, exacta o comienza con.
- `/respuestas-auto listar`, `activar`, `desactivar` y `eliminar`.
- Las reglas se guardan por servidor en MongoDB.
- Variables disponibles en las respuestas: `{user}`, `{username}`, `{server}`, `{channel}` y `{memberCount}`.
- Para publicar un embed, comienza la respuesta con `embed:`. Las menciones no se ejecutan automáticamente.
- El sistema responde a un máximo de una regla por mensaje y respeta el enfriamiento por usuario.

## Herramientas de información (v1.3.7)
- `/userinfo [usuario]` — información del usuario y sus roles.
- `/serverinfo` — resumen del servidor.
- `/avatar [usuario]` — avatar en alta resolución.
- `/botinfo` — estadísticas e información de ABG.


## Homedroid (importante)
Configura el servicio permanente del bot para ejecutar `npm start`. El comando `npm run deploy` registra los comandos Slash y debe ejecutarse una sola vez después de actualizar el código; no debe quedar como proceso permanente. ABG expone `/health` en el puerto indicado por `PORT` (0.0.0.0) para el chequeo del despliegue.


### ABG 1.4.4
Se corrigieron los códigos de idioma inglés de las localizaciones de comandos para que Discord.js pueda cargar `/nickname` y `/role`.


## Centro de ayuda
Usa `/help` para abrir el centro de ayuda interactivo. Puedes elegir una categoría desde el menú o ejecutar `/help categoria:<categoría>` para abrirla directamente. El panel obtiene los comandos desde el registro activo del bot e incluye navegación por botones.

## Anti-Raid (v1.4.6)
Usa `/antiraid estado` para revisar la protección, `/antiraid activar` para definir umbral, ventana y acción, `/antiraid confiar` para excluir usuarios de confianza y `/antiraid desactivar` para apagarla. La acción recomendada y predeterminada es solo alertar.

## Anti-Nuke (v1.4.7)
Configura `/antinuke activar` para recibir alertas ante acciones administrativas destructivas repetidas. El bot necesita el permiso **View Audit Log** y permiso para enviar mensajes en el canal configurado. Añade administradores de confianza con `/antinuke confiar`. Este módulo funciona en modo alerta y no sanciona automáticamente.

### Verificación por botón (v1.4.8)
Usa `/verificacion publicar` en el canal deseado y selecciona el rol que recibirán los miembros. También están disponibles `/verificacion estado` y `/verificacion desactivar`. El bot necesita `Gestionar roles` y su rol debe estar por encima del rol de verificación.


### Registro de comandos Slash (v1.4.10)
- El bot debe estar invitado con los scopes `bot` y `applications.commands`.
- Para registrar y probar inmediatamente en un servidor, define `DISCORD_GUILD_ID` con el ID del servidor y ejecuta `npm run deploy` una vez.
- Si `DISCORD_GUILD_ID` no está definido, los comandos se registran globalmente y Discord puede tardar hasta una hora en mostrarlos.
- El script confirma en la API de Discord que `/help` quedó registrado y comprueba que `DISCORD_CLIENT_ID` corresponda al token.
