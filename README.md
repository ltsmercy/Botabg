# Alpha Beta Games — Dashboard 1.0.0

Proyecto Alpha Beta Games: Discord.js v14, Express, MongoDB Atlas y dashboard OAuth2. Incluye navegación lateral contraíble y menú de cuenta desplegable.

## Requisitos
- Node.js 20 o superior
- Aplicación y bot creados en Discord Developer Portal
- MongoDB Atlas

## Instalación
1. Descomprime el proyecto.
2. Ejecuta `npm install`.
3. Copia `.env.example` a `.env` y completa las variables.
4. En Discord Developer Portal, agrega como Redirect URI el valor exacto de `DISCORD_CALLBACK_URL`.
5. Invita el bot con los permisos e intents necesarios.
6. Ejecuta `npm run deploy:commands`.
7. Ejecuta `npm start`.
8. Abre `http://127.0.0.1:3000`.

## Alcance de esta base
- Inicio de sesión OAuth2 con Discord.
- Dashboard inicial.
- Detección de servidores donde el usuario puede administrar.
- Configuración independiente por servidor en MongoDB.
- Idiomas ES/EN/IT.
- Configuración de idioma, canal de logs y roles/canales seleccionados.
- Registro básico de eventos de entrada y salida de miembros.
- Comando `/panel`.

## Seguridad y siguientes pasos
- Nunca compartas el archivo `.env` ni subas tokens a GitHub.
- Configura HTTPS y almacenamiento de sesiones persistente antes de producción.
- Esta es la primera base funcional; todavía no incluye los módulos de moderación, tickets, economía, etc.
- La autorización de cada acción debe comprobarse en servidor, no solo ocultando controles en la web.


## Versión 0.1.4: corrección OAuth2 y sesiones

- Estado OAuth2 almacenado en servidor, independiente de cookies, con expiración de 10 minutos y uso único.
- Sesiones persistidas en MongoDB mediante `connect-mongo`, eliminando el MemoryStore de desarrollo.
- `COOKIE_SECURE=false` para HTTP local; usa `true` únicamente con HTTPS.
- Instala dependencias con `npm install` durante el deploy.


## Versión 0.1.5 - OAuth2 persistente

- El estado OAuth2 se guarda en MongoDB, no en `express-session` ni en memoria del proceso.
- El callback consume el estado de forma atómica y de un solo uso.
- Los estados caducan automáticamente después de 10 minutos mediante un índice TTL.
- En el arranque se imprime `[BOT VERSION] 0.1.5 - OAuth2 MongoDB State Store`. Comprueba esa línea en Homedroid para confirmar que está ejecutando esta versión.
- Requiere una conexión MongoDB funcional antes de iniciar el dashboard.


## Versión 0.2.0 — Multiservidor y roles

- Conserva el flujo OAuth2 de 0.1.5: estado de un solo uso en MongoDB y sesiones persistentes.
- El dashboard distingue servidores administrables donde el bot ya está instalado de aquellos donde falta.
- En servidores sin bot, muestra un enlace de invitación dirigido a ese servidor.
- Las configuraciones se guardan por `guildId`; cada servidor conserva idioma, canal de logs, roles y canales propios.
- Añade selección de roles administradores y moderadores por servidor.
- El servidor valida que los roles y canales enviados pertenezcan al servidor seleccionado.
- La autorización para abrir/guardar la configuración sigue comprobando los permisos OAuth2 `Manage Guild` o `Administrator`.

### Actualización
1. Reemplaza los archivos del proyecto por esta versión.
2. Conserva tu `.env` actual; no lo sobrescribas con `.env.example`.
3. Ejecuta `npm install` y reinicia el servicio.
4. Comprueba en los logs: `[BOT VERSION] 0.2.0 - Multiserver dashboard`.


## Versión 0.4.0 — Permisos por roles y auditoría

- La autorización se comprueba en el servidor, consultando los roles reales del miembro en Discord.
- Administradores nativos (Manage Server / Administrator) conservan el acceso completo.
- Los roles configurados como administradores pueden guardar cambios en el dashboard.
- Los roles configurados como moderadores pueden consultar la configuración, pero no guardarla.
- Las rutas validan nuevamente el acceso en cada petición; ocultar controles no se usa como mecanismo de seguridad.
- Cada guardado genera un registro `dashboard_settings_updated` en el historial de ese servidor.
- Se actualiza la identificación de versión en el arranque y el uso de `flags` en la respuesta efímera de `/panel`.

### Importante
Los roles administradores/moderadores son permisos del dashboard en esta etapa. Los comandos de módulos futuros deberán llamar al mismo servicio de autorización antes de ejecutar acciones. Los roles de Discord no se elevan por encima de los permisos propios del bot: el bot sigue limitado por sus permisos y jerarquía de roles.

### Actualización
1. Conserva tu `.env` actual.
2. Reemplaza los archivos del proyecto con esta versión y ejecuta `npm install`.
3. Reinicia Homedroid.
4. Comprueba `[BOT VERSION] 0.4.0 - Permissions and audit log`.


## Versión 0.4.0

- Acceso al dashboard para miembros con roles administrador/moderador configurados, aunque no tengan permisos nativos de Administrar servidor.
- Los moderadores pueden consultar configuración y registros en modo de solo lectura.
- Solo administradores nativos o miembros con roles administrador configurados pueden guardar cambios.
- La lista principal muestra los servidores donde el usuario tiene acceso autorizado y permite invitar el bot en servidores administrables donde aún no está instalado.
- Registro de auditoría ampliado con el resumen de los cambios de configuración.
- Se conserva el flujo OAuth2 con estado de un solo uso en MongoDB y sesiones persistentes.


## Versión 0.5.0 — Permisos centrales y auditoría ampliada

- La autorización por servidor se centraliza en `src/services/permissions.js` y se reutiliza desde el dashboard y los comandos del bot.
- `/panel` ahora valida en el servidor si el usuario tiene permiso nativo o un rol administrador/moderador configurado.
- Se amplía la auditoría con creación, eliminación y cambios de roles, además de creación, eliminación y renombrado de canales.
- Los eventos se guardan en MongoDB y, si hay un canal de logs configurado, se publican allí.
- Los cambios de configuración del dashboard también pasan por el mismo sistema de auditoría.
- Se conserva el flujo OAuth2 estable, las sesiones persistentes y las configuraciones multiservidor existentes.

### Actualización
1. Conserva tu `.env` actual y reemplaza los archivos con esta versión.
2. Ejecuta `npm install` si Homedroid no instala dependencias automáticamente.
3. Ejecuta `npm run deploy:commands` para actualizar `/panel`.
4. Reinicia el bot y comprueba el log `[BOT VERSION] 0.5.0 - Central permissions and audit system`.

Nota: las acciones registradas identifican el tipo de evento; Discord no entrega siempre el autor del cambio en estos eventos. No se inventa un usuario cuando Discord no lo proporciona.

## Versión 0.6.0
- Registro de actividad con búsqueda por texto y filtro por tipo de evento.
- Paginación de registros (25 por página) para evitar cargar todo el historial.
- Los registros muestran el ID del usuario cuando el evento lo proporciona.
- Auditoría de cambios ampliada para roles y canales (visibilidad, menciones, tema, NSFW y modo lento cuando aplica).
- Se conserva el flujo OAuth2 con estado de un solo uso en MongoDB y sesiones persistentes.

Para actualizar: conserva tu `.env`, reemplaza los archivos por los de este ZIP, ejecuta `npm install` y reinicia el bot. No es necesario volver a desplegar comandos para esta versión.


## Versión 0.7.0

- Amplía la auditoría de cambios de roles y canales para identificar al ejecutor mediante los registros de auditoría de Discord cuando el bot tiene permiso `Ver registro de auditoría`.
- Registra cambios de roles asignados a miembros y cambios de apodo.
- Los registros incluyen una mención del ejecutor en el canal de logs cuando Discord permite identificarlo.
- La búsqueda del historial también encuentra el ID del usuario responsable.
- Si el bot no tiene permiso para consultar el registro de auditoría, los eventos se guardan igualmente sin atribución.

Para obtener atribución de acciones, habilita `Ver registro de auditoría` para el bot en el servidor. No es necesario conceder permisos de administrador.

## Versión 1.0.0 — Base estable

Esta versión consolida la base principal del bot antes de ampliar otros módulos.

- Dashboard multiservidor con OAuth2 de Discord y sesiones persistentes en MongoDB.
- Configuración independiente por servidor.
- Permisos centralizados para administradores y moderadores.
- Moderadores con acceso de consulta y administradores con capacidad de configuración.
- Comando `/panel` protegido por las mismas reglas centrales.
- Historial de actividad con búsqueda, filtros y paginación.
- Auditoría de miembros, apodos, roles y canales; atribución del ejecutor cuando Discord permite consultarlo.
- Idiomas ES/EN/IT.

**Estado:** versión base 1.0.0. Se mantiene esta numeración mientras trabajamos en mejoras y nuevos módulos. Los cambios posteriores de módulos se incorporarán sin cambiar la versión base hasta que acordemos una nueva versión.

### Actualización desde 0.7.0
1. Conserva tu `.env` actual; no lo reemplaces por `.env.example`.
2. Reemplaza los archivos del proyecto con los de este ZIP.
3. Ejecuta `npm install`.
4. Reinicia Homedroid.
5. Comprueba que el arranque indique `[BOT VERSION] 1.0.0`.

No es necesario volver a desplegar los comandos para esta actualización, salvo que hayas cambiado los comandos manualmente.


### Ajuste del panel y confirmación de guardado (1.0.0)
- `/panel` utiliza `DASHBOARD_URL` para mostrar la dirección correcta del dashboard en Discord; configura ahí la URL accesible desde el dispositivo que abrirá el panel.
- El dashboard muestra correctamente la confirmación después de guardar la configuración del servidor.
- Se mantiene la versión 1.0.0 y no se incorporan módulos nuevos.

## Alpha Beta Games — Dashboard visual 1.0.0

- Nueva identidad visual Alpha Beta Games con el logo proporcionado.
- Interfaz cyberpunk futurista con paleta cian, violeta y magenta.
- Fondo ambiental animado mediante CSS (rejilla digital y barrido de luz), sin dependencias externas de imágenes animadas.
- Diseño adaptable a escritorio, tablet y móvil.
- Navegación lateral y secciones de resumen, permisos/roles, canales y registros.
- Se conserva el flujo OAuth2, las rutas, los modelos MongoDB, los permisos y las funciones existentes.
- No se agregan módulos nuevos.

La versión del bot permanece en 1.0.0. Conserva tu `.env` al actualizar.


## Navegación 1.0.0

- La página general muestra únicamente la selección de servidores; no muestra Sistema principal ni Configuración.
- Al entrar a un servidor, la página inicial muestra estadísticas: miembros, canales de texto, canales de voz, categorías y roles.
- El Sistema principal y el menú de Configuración aparecen dentro del contexto del servidor seleccionado.
- La configuración sigue siendo independiente por servidor.
