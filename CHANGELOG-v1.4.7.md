# ABG v1.4.7

## Nuevo: Anti-Nuke
- Detección de acciones administrativas destructivas repetidas mediante el registro de auditoría de Discord.
- Alertas por eliminación de canales/roles, baneos, expulsiones, incorporación de bots y cambios de webhooks.
- Umbral y ventana configurables por servidor.
- Canal de alertas configurable y lista de usuarios de confianza.
- Comandos `/antinuke estado`, `activar`, `desactivar`, `confiar` y `quitar-confianza`.
- Protección en modo alerta: no expulsa ni sanciona automáticamente para evitar falsos positivos.

## Requisitos
- Activar el intent privilegiado `Server Members Intent` si la configuración previa del bot lo requiere.
- Dar al bot permiso `View Audit Log` y permiso para enviar mensajes en el canal de alertas.
