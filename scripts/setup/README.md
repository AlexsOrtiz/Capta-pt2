# Scripts de Setup

Este directorio contiene los scripts de inicialización del sistema.

## Orden de Ejecución

Ejecuta los scripts en orden numérico:

### 1. `01-setup-indexes.js`
Crea todos los índices necesarios en MongoDB (19 índices optimizados).

**Ejecución:**
```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup/01-setup-indexes.js
```

**Tiempo estimado:** ~5 segundos

### 2. `02-seed-data.js`
Carga datos de ejemplo en la base de datos.

**Ejecución:**
```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup/02-seed-data.js
```

**Tiempo estimado:** ~3 segundos

**Datos cargados:**
- 7 estados catalogados
- 3 raíces de clasificación
- 19 nodos de clasificación
- 3 tickets de ejemplo
- 11 acciones
- 11 períodos de estado

## Reiniciar Datos

Para limpiar y recargar todos los datos:

```bash
# Limpiar (opcional, seed-data.js ya limpia)
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" --eval "db.dropDatabase()"

# Ejecutar setup completo
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup/01-setup-indexes.js
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup/02-seed-data.js
```

## Troubleshooting

### Error: "Cannot create index"
**Causa:** La colección ya tiene datos conflictivos
**Solución:** Limpiar la base de datos antes de crear índices

### Error: "Authentication failed"
**Causa:** Credenciales incorrectas
**Solución:** Verificar usuario `admin` y contraseña `capta2024`
