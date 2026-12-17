# ABG v1.2.8

## Niveles avanzados
- Recompensas automáticas por nivel: configura el nivel y el rol que se entregará.
- Validación de permisos y jerarquía del bot antes de asignar roles.
- Varias recompensas por servidor.
- Mensajes de subida personalizables con `{user}`, `{username}`, `{server}`, `{level}`, `{xp}` y `{messages}`.
- `/levels-config` permite crear y eliminar recompensas y restaurar el mensaje predeterminado.
- Si una ganancia de XP cruza varios niveles, se procesan todas las recompensas del rango.

## Requisitos
- ABG necesita el permiso **Gestionar roles**.
- Los roles de recompensa deben estar por debajo del rol más alto de ABG.
- Tras actualizar, ejecutar `npm run deploy` para publicar los comandos.
