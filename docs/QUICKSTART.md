# 🚀 Inicio Rápido - Sistema de Tickets Capta

Este documento te guía para levantar el entorno y probar la solución en **menos de 5 minutos**.

---

## Prerequisitos

- [Docker](https://www.docker.com/get-started) instalado
- [MongoDB Shell (mongosh)](https://www.mongodb.com/docs/mongodb-shell/install/) instalado
- Puerto 27017 y 8081 disponibles

---

## Paso 1: Levantar MongoDB con Docker

```bash
# En el directorio del proyecto
docker-compose up -d

# Verificar que los contenedores están corriendo
docker-compose ps
```

**Resultado esperado:**
```
NAME                   STATUS       PORTS
capta-mongodb          Up           0.0.0.0:27017->27017/tcp
capta-mongo-express    Up           0.0.0.0:8081->8081/tcp
```

---

## Paso 2: Inicializar Replica Set (requerido para transacciones)

```bash
docker exec -it capta-mongodb mongosh -u admin -p capta2024 --eval "rs.initiate()"
```

**Esperar 10 segundos** para que MongoDB configure el replica set.

---

## Paso 3: Crear Índices

```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup-indexes.js
```

**Resultado esperado:**
```
✓ 19 índices creados exitosamente
```

---

## Paso 4: Cargar Datos de Ejemplo

```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/seed-data.js
```

**Resultado esperado:**
```
✓ 3 tickets insertados
✓ 11 acciones insertadas
✓ 11 períodos insertados
```

---

## Paso 5: Verificar la Instalación

### Opción A: Mongo Express (UI Web)

Abrir en tu navegador: http://localhost:8081

- **Usuario:** `admin`
- **Contraseña:** `capta2024`

Navegar a la base de datos `capta_tickets` y explorar las colecciones.

### Opción B: MongoDB Shell

```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin"
```

Ejecutar queries de prueba:

```javascript
// Contar tickets por estado
db.tickets.aggregate([
  { $group: { _id: "$currentState", count: { $sum: 1 } } }
])

// Ver timeline de un ticket
db.ticket_actions.find(
  { ticketId: ObjectId("...") },
  { type: 1, occurredAt: 1, "metadata": 1 }
).sort({ occurredAt: 1 })
```

---

## Paso 6: Ejecutar Queries de Ejemplo

### Opción A: Script automatizado

1. (Opcional) Define filtros personalizados en `globalFilters` antes de cargar el script:
   ```javascript
   const globalFilters = {
     startDate: ISODate("2024-01-01T00:00:00Z"),
     endDate: ISODate("2024-02-01T00:00:00Z"),
     state: "in_progress",      // opcional
     classifications: [
       { rootId: "servicios", nodeId: "altos-palmas" }
     ]
   };
   ```
2. Ejecuta el script:
   ```bash
   mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/queries.js
   ```
   El script imprime:
   - Lista de casos filtrados
   - Conteo de ingresos, cierres y reaperturas
   - Lista de acciones asociadas

### Opción B: Copiar queries del README

Copiar y pegar las funciones del README.md en mongosh y ejecutar:

```javascript
// Ejemplo: Contar ingresos en enero 2024
const filters = {
  startDate: ISODate("2024-01-01T00:00:00Z"),
  endDate: ISODate("2024-02-01T00:00:00Z")
};

// Contar tickets creados
db.ticket_actions.countDocuments({
  type: "ticket_created",
  occurredAt: {
    $gte: filters.startDate,
    $lt: filters.endDate
  }
});
```

---

## Comandos Útiles

### Ver logs de MongoDB
```bash
docker logs -f capta-mongodb
```

### Detener todo
```bash
docker-compose down
```

### Limpiar TODO (incluye datos)
```bash
docker-compose down -v
```

### Reiniciar desde cero
```bash
docker-compose down -v
docker-compose up -d
# Esperar 10 segundos
docker exec -it capta-mongodb mongosh -u admin -p capta2024 --eval "rs.initiate()"
# Esperar 10 segundos más
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup-indexes.js
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/seed-data.js
```

---

## Troubleshooting

### Error: "MongoServerError: Transaction numbers are only allowed on a replica set member"

**Solución:** Inicializar el replica set (Paso 2).

### Error: "Connection refused" al conectar

**Solución:**
```bash
# Verificar que MongoDB está corriendo
docker ps | grep capta-mongodb

# Si no está corriendo, iniciarlo
docker-compose up -d
```

### Error: "Authentication failed"

**Solución:** Verificar que estás usando las credenciales correctas:
- Usuario: `admin`
- Contraseña: `capta2024`

---

## Siguientes Pasos

✅ Leer el [README.md](README.md) principal para entender el diseño completo
✅ Explorar las queries optimizadas en la sección 4
✅ Revisar los índices creados con `db.tickets.getIndexes()`
✅ Experimentar con los datos de ejemplo

---

## Estructura de Archivos

```
Capta pt2/
├── README.md                  # Documento principal de la solución
├── QUICKSTART.md              # Este archivo
├── docker-compose.yml         # Docker setup con MongoDB
├── scripts/
│   ├── setup-indexes.js       # Script para crear índices
│   ├── seed-data.js           # Datos de ejemplo
│   └── queries.js             # Consultas principales listas para ejecutar
└── (imagen de arquitectura)   # Opcional, diagrama del modelo
```

---

**¿Preguntas?** Consulta el [README.md](README.md) principal para documentación completa.
