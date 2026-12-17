# ABG v1.4.11

## Presentación visual global de comandos
- Se incorpora una capa común de presentación para todos los comandos Slash.
- Las respuestas de texto se convierten en embeds con identidad visual ABG.
- Los embeds existentes reciben un color y pie de página coherentes cuando faltan.
- Cada respuesta incluye un menú desplegable para explorar los comandos de su categoría.
- Seleccionar un comando muestra su descripción y cómo invocarlo; la selección no ejecuta acciones administrativas ni suplanta opciones del comando.
- Se conservan los componentes y acciones propios que ya tenía cada módulo.

Validación: ejecutar `npm run check` y `unzip -t` antes de publicar. La prueba real requiere Discord.
