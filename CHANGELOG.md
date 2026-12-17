
## 1.3.4
- Tarjetas gráficas PNG de bienvenida con avatar, nombre, servidor y contador de miembros.
- Panel `/welcome`: activar/desactivar tarjeta, configurar color, fondo HTTPS y subtítulo, mostrar/ocultar avatar y previsualizar.
- La bienvenida adjunta la tarjeta generada; la despedida conserva su diseño independiente.
- Añadida la dependencia `@napi-rs/canvas`.

## 1.3.5
- Tarjetas gráficas de despedida independientes de las tarjetas de bienvenida.
- Configuración separada de color, fondo, subtítulo y avatar para despedidas.
- Activación/desactivación y vista previa de tarjeta de despedida desde `/welcome`.
- Envío de imagen PNG adjunta al embed cuando la tarjeta de despedida está activada.

## 1.3.6
- Corregido el error de construcción del comando `/cumpleanos` que impedía iniciar ABG.
- Los subcomandos `configurar` y `panel` validan Administrar servidor durante la ejecución.
- Se conserva el registro y consulta de cumpleaños para miembros sin permisos administrativos.
