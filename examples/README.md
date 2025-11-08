# Ejemplos de Uso

Este directorio contiene ejemplos prácticos de cómo usar el sistema de consultas.

## Archivo: `custom-queries.js`

Contiene 7 ejemplos de consultas personalizadas que demuestran casos de uso comunes.

### Ejecución

```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" examples/custom-queries.js
```

### Ejemplos Incluidos

1. **Dashboard de Métricas Mensuales**
   - Ingresos, cierres, reaperturas
   - Balance y tasa de reapertura
   - Tickets activos

2. **Análisis por Edificio/Torre**
   - Métricas comparativas entre torres
   - Ingresos, cierres y tickets activos por torre

3. **Análisis de Tickets Críticos**
   - Tickets con prioridad crítica abiertos
   - Días que lleva abierto cada uno

4. **Top 5 Clasificadores**
   - Clasificadores con más tickets abiertos
   - Útil para identificar áreas problemáticas

5. **Tiempo Promedio de Resolución**
   - Estadísticas de tiempo de cierre
   - Promedio, mínimo y máximo

6. **Tickets Reabiertos (Detalle)**
   - Timeline completo de cambios de estado
   - Identificar patrones de reapertura

7. **Búsqueda por Palabra Clave**
   - Full-text search en tickets
   - Búsqueda por "ascensor", "electricidad", etc.

### Crear Tus Propios Ejemplos

Puedes crear archivos adicionales siguiendo esta estructura:

```javascript
// mi-consulta.js
print("Mi Consulta Personalizada");

// Cargar funciones
load("scripts/queries/main.js");

// Tu código aquí
const resultado = listCases({
  // tus filtros
});

// Procesar y mostrar resultado
print(`Total: ${resultado.length}`);
```

**Ejecutar:**
```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" mi-consulta.js
```

### Tips

- Usa `printjson()` para ver objetos completos
- Usa `print()` para texto simple
- Las funciones devuelven arrays o números, puedes procesarlos como quieras
- Combina múltiples consultas para análisis más complejos

### Ver Más

- Documentación de funciones: [`scripts/queries/README.md`](../scripts/queries/README.md)
- Consultas base: [`scripts/queries/main.js`](../scripts/queries/main.js)
- Guía completa: [`docs/COMO_EJECUTAR.md`](../docs/COMO_EJECUTAR.md)
