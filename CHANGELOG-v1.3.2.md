# ABG v1.3.2

## Comandos personalizados avanzados
- Restricción por roles permitidos y roles bloqueados (múltiples IDs separados por coma).
- Restricción a canales específicos (múltiples IDs separados por coma).
- Cooldown por usuario y comando, configurable de 0 a 3.600 segundos.
- Comandos activables/desactivables desde `/comando-personalizado estado`.
- La ejecución por prefijo consulta el prefijo configurado por servidor en MongoDB.
- Los permisos y restricciones se aplican antes de enviar la respuesta.
- Conserva respuestas de texto/embed y variables existentes.

## Uso
- `/comando-personalizado configurar` para roles, canales y cooldown.
- `/comando-personalizado estado` para activar o desactivar.
- Los IDs de roles/canales se copian desde Discord con el modo desarrollador habilitado.
