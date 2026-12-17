# ABG v1.4.2

## Corrección de despliegue en Homedroid
- Añadido servidor HTTP de salud en `0.0.0.0:$PORT` (usa 3000 como fallback).
- Endpoints `/health`, `/ready` y `/` responden JSON para que el sistema de despliegue detecte el puerto activo.
- El estado informa si MongoDB y Discord ya están conectados.
- Se mantiene el bot como proceso principal; el servidor HTTP no sustituye la conexión de Discord.

## Configuración obligatoria en Homedroid
- Servicio permanente del bot: `npm start`.
- Ejecutar `npm run deploy` solo una vez al actualizar los comandos Slash; no usarlo como proceso permanente.
