# ABG v1.4.6

## Nuevo módulo Anti-Raid
- Detección de ráfagas de entradas por servidor con ventana configurable.
- Umbral configurable de 2 a 50 entradas y ventana de 5 a 300 segundos.
- Acciones: alertar (predeterminada) o timeout preventivo de 10 minutos.
- Lista de confianza por servidor.
- Estado, activación y desactivación mediante `/antiraid`.
- Registro de alertas en el canal configurado de logs de moderación o canal del sistema.

La acción predeterminada es solo alertar. El timeout requiere permiso Moderar miembros y respeta jerarquía/usuarios de confianza.
