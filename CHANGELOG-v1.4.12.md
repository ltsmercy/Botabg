# ABG v1.4.12

## Centro de comandos mejorado
- Las respuestas de Slash Commands que originalmente eran texto se presentan como embeds ABG.
- Se conserva el contenido de embeds existentes y se normaliza su color/footer cuando corresponde.
- El menú por categoría permite explorar comandos y muestra sus opciones, cuáles son obligatorias y las opciones de selección disponibles.
- Los comandos se ordenan alfabéticamente y se respeta el límite de cinco filas de componentes de Discord.

## Alcance
El selector es un navegador/ayuda contextual: Discord no permite que un bot ejecute un Slash Command en nombre del usuario al seleccionar una opción. Para ejecutar una acción se debe invocar el comando correspondiente. Los paneles específicos ya existentes mantienen sus propios botones y menús.
