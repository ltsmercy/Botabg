# ABG v1.3.0

## Automatizaciones programables
- Nuevo comando `/automatizacion crear` para crear reglas por servidor.
- Coincidencias por texto contenido, exacto o al inicio del mensaje.
- Respuestas de texto o embeds (prefijo `embed:`).
- Cooldown individual por usuario y regla para evitar respuestas repetitivas.
- Restricción opcional a un canal.
- Comandos `/automatizacion listar`, `activar`, `desactivar` y `eliminar`.
- Persistencia MongoDB con índice único por servidor y nombre.
- Límite de 50 reglas por servidor; el motor procesa como máximo una regla por mensaje.

## Permisos y requisitos
- Los comandos requieren `Gestionar servidor`.
- ABG necesita `Ver canal`, `Leer historial de mensajes`, `Enviar mensajes` e `Insertar enlaces` para responder con embeds.
- El intent `MessageContent` ya está habilitado en la configuración base del bot.
