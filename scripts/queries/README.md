# Scripts de Consultas

Este directorio contiene las consultas principales del sistema.

## Archivo Principal: `main.js`

Implementa las 5 consultas requeridas en la prueba técnica.

### Ejecución Rápida

```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/queries/main.js
```

Esto ejecutará 4 casos de prueba automáticamente:
1. Consulta con rango de fechas completo (enero 2024)
2. Filtro por clasificación jerárquica (Altos de las Palmas)
3. Filtro por estado (tickets en progreso)
4. Combinación compleja de filtros

### Consultas Disponibles

| Función | Descripción | Parámetros |
|---|---|---|
| `listCases(filters)` | Lista de tickets con filtros combinados | `{startDate?, endDate?, state?, classifications?}` |
| `countIngresos(filters)` | Cantidad de tickets creados | `{startDate, endDate, classifications?}` |
| `countReopenings(filters)` | Cantidad de reaperturas | `{startDate, endDate, classifications?}` |
| `countCierres(filters)` | Cantidad de cierres | `{startDate, endDate, classifications?}` |
| `listActions(filters)` | Timeline de eventos | `{startDate?, endDate?, state?, classifications?}` |
| `runAllQueries(filters)` | Ejecuta todas las consultas | Cualquier combinación de filtros |

### Uso Personalizado

Puedes crear tus propias consultas cargando el script y usando las funciones:

```javascript
// Conectar a MongoDB
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin"

// Cargar funciones
load("scripts/queries/main.js");

// Ejemplo 1: Tickets cerrados en enero
const cerrados = listCases({
  startDate: ISODate("2024-01-01T00:00:00Z"),
  endDate: ISODate("2024-02-01T00:00:00Z"),
  state: "closed"
});
print(`Total cerrados: ${cerrados.length}`);

// Ejemplo 2: Métricas de una torre específica
const metricas = runAllQueries({
  startDate: ISODate("2024-01-01T00:00:00Z"),
  endDate: ISODate("2024-02-01T00:00:00Z"),
  classifications: [
    { rootId: "servicios", nodeId: "altos-palmas-torre-1" }
  ]
});

// Ejemplo 3: Timeline de acciones en progreso
const acciones = listActions({
  state: "in_progress"
});
print(`Total acciones: ${acciones.length}`);
```

### Estructura de Filtros

```javascript
const filtros = {
  // Rango de fechas (opcional)
  startDate: ISODate("2024-01-01T00:00:00Z"),
  endDate: ISODate("2024-02-01T00:00:00Z"),

  // Estado del ticket (opcional)
  state: "in_progress", // open | in_progress | closed | etc.

  // Clasificaciones jerárquicas (opcional)
  // Incluye automáticamente todos los descendientes
  classifications: [
    { rootId: "servicios", nodeId: "altos-palmas" },
    { rootId: "ubicacion", nodeId: "medellin" }
  ]
};
```

### Semántica de las Consultas

#### `listCases(filters)`
- **Sin rango:** Tickets con estado actual que coincide
- **Con rango:** Tickets que estuvieron "en gestión" durante el rango
- **Con rango + estado:** Tickets en gestión durante el rango Y con ese estado al final

#### `countIngresos(filters)`
- Cuenta tickets **CREADOS** en el rango
- Evento `ticket_created` en `ticket_actions`

#### `countReopenings(filters)`
- Cuenta transiciones `closed` → estados de trabajo
- Solo reaperturas que **OCURREN** en el rango

#### `countCierres(filters)`
- Cuenta transiciones → `closed`
- Solo cierres que **OCURREN** en el rango

#### `listActions(filters)`
- Timeline de eventos de tickets que cumplen filtros
- Ordenado por fecha de ocurrencia

### Ejemplos de Uso

Ver el directorio `examples/` para casos de uso más detallados.

## Performance

Las consultas están optimizadas con los 19 índices creados en `setup/01-setup-indexes.js`.

Tiempos estimados (1M tickets, 10M acciones):
- `listCases` sin rango: ~12ms
- `listCases` con rango: ~45ms
- `countIngresos`: ~60ms
- `countReopenings`: ~60ms
- `countCierres`: ~60ms
- `listActions`: ~8-45ms
