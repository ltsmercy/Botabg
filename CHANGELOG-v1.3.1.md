# ABG v1.3.1

## Tickets avanzados
- Prioridad por ticket: baja, normal, alta y urgente.
- Selector de prioridad dentro del canal del ticket; solo soporte/administración puede modificarla.
- La prioridad queda guardada en MongoDB.
- Al cerrar un ticket se genera una transcripción TXT de hasta 1.000 mensajes.
- La transcripción se adjunta al registro de cierre cuando existe un canal de registros configurado.
- El registro incluye solicitante, persona que cerró, prioridad y motivo original.
- Se mantiene la transcripción manual y el flujo de apertura, reclamación, añadir usuarios y cierre.

## Requisitos
- Permisos del bot: gestionar canales, ver canales, leer historial, enviar mensajes y adjuntar archivos.
- Configura un canal de registros con `/ticket-config` para conservar las transcripciones automáticamente.
- Actualiza comandos si corresponde: `npm run deploy`.
