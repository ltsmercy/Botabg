# ABG v1.4.5

## Nuevo módulo: centro de ayuda interactivo
- Añadido el comando `/help` con vista principal y resumen de todas las categorías.
- Selector interactivo para General, Moderación, Administración, Comunidad, Economía, Soporte y Utilidades.
- Listado dinámico de comandos cargados desde el registro real del bot, con sus descripciones.
- Paginación mediante botones, acceso al inicio y actualización del panel.
- Permite abrir una categoría directamente con `/help categoria:<categoría>`.
- Los controles se gestionan desde el router central de interacciones.
- Se asigna automáticamente la categoría de cada comando al cargarlo.

## Validación
- Sintaxis JavaScript comprobada con `node --check`.
- No se pudo ejecutar una prueba real con Discord.js porque las dependencias no están instaladas en el entorno de construcción.
