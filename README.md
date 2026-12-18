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
