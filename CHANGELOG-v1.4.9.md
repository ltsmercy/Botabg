# ABG v1.4.9

## Correcciones
- Se refuerza el registro global de comandos Slash: valida credenciales, duplicados, límite de Discord y confirma explícitamente que `/help` se incluye.
- Se reemplaza `ephemeral: true` por `flags: MessageFlags.Ephemeral` en las respuestas de interacción para eliminar el aviso de obsolescencia de Discord.js v14.
- Se agrega cierre ordenado ante SIGTERM/SIGINT para cerrar Discord, MongoDB y el servidor HTTP de salud.
- Se mantiene el módulo de ayuda interactiva y todos los módulos anteriores.

## Nota sobre SIGTERM
`proot ... terminated with signal 15` significa que el supervisor/entorno envió SIGTERM al proceso. El bot ahora registra y procesa el cierre ordenadamente; esto no impide que Homedroid detenga el proceso por reinicio, despliegue, límite de recursos o configuración del servicio.
