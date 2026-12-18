# Nuevo Bot de Discord — Base 0.1.0

Base inicial independiente: Discord.js v14, Express, MongoDB Atlas y dashboard OAuth2.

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
