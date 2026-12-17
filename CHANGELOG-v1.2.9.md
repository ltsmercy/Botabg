# ABG v1.2.9

## Encuestas avanzadas
- Cada encuesta puede configurarse como anónima (valor predeterminado) o no anónima.
- Opción para permitir o bloquear cambios de voto después del primer registro.
- El comportamiento queda guardado en MongoDB por encuesta.
- El botón de votación informa si el voto se puede cambiar o queda bloqueado.
- Se conserva el cierre automático, recuento y publicación de resultados del sistema existente.

## Uso
`/encuesta crear` ahora incluye:
- `anonima`: por defecto activado.
- `permitir-cambio`: por defecto activado.
