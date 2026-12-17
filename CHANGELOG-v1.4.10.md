# ABG v1.4.10

## Reparación del registro de comandos Slash
- Verifica que DISCORD_CLIENT_ID corresponda al bot autenticado por DISCORD_TOKEN.
- Permite registro por servidor mediante DISCORD_GUILD_ID (o GUILD_ID) para disponibilidad inmediata.
- Mantiene registro global cuando no se configura un ID de servidor.
- Consulta a Discord después del registro y confirma que /help quedó publicado.
- Muestra el ID del comando /help y errores explícitos si el registro no se completa.

## Nota
Para registrar comandos en un servidor de prueba, configura DISCORD_GUILD_ID con el ID del servidor y ejecuta `npm run deploy`. El bot debe estar invitado con los scopes `bot` y `applications.commands`.
