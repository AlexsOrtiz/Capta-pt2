# 🏗️ Arquitectura del Sistema - Diagrama Visual

Este documento complementa el README.md con diagramas visuales de la arquitectura.

---

## 1. Modelo de Datos - Vista de Alto Nivel

```
┌─────────────────────────────────────────────────────────────────┐
│                     CAPA DE PRESENTACIÓN                         │
│  (Dashboard, API REST, Reportes)                                │
└───────────┬─────────────────────────────────────────────────────┘
            │
            ▼
┌───────────────────────────────────────────────────────────────────┐
│                    CAPA DE LÓGICA DE NEGOCIO                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │  Validación  │  │ Transacciones│  │   Queries    │           │
│  │ Clasificación│  │  Multi-doc   │  │ Optimizadas  │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└───────────┬───────────────────────────────────────────────────────┘
            │
            ▼
┌───────────────────────────────────────────────────────────────────┐
│                    CAPA DE PERSISTENCIA                           │
│                                                                   │
│  ┌─────────────────┐         ┌──────────────────────┐           │
│  │    tickets      │◄────────│  ticket_actions      │           │
│  │  (Snapshot)     │         │  (Event Store)       │           │
│  │                 │         │  - Append-only       │           │
│  │ - Estado actual │         │  - Inmutable         │           │
│  │ - Desnormalizado│         │  - Auditoría         │           │
│  └────────┬────────┘         └──────────┬───────────┘           │
│           │                              │                       │
│           │         Change Streams       │                       │
│           │         ─────────────────────┘                       │
│           ▼                                                       │
│  ┌──────────────────────────┐                                    │
│  │ ticket_state_periods     │                                    │
│  │ (Materialized View)      │                                    │
│  │ - Optimizada para rangos │                                    │
│  │ - Precalculada          │                                    │
│  └──────────────────────────┘                                    │
│                                                                   │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────┐        │
│  │ classifier_  │  │ state_catalog  │  │ classifier_  │        │
│  │ nodes        │  │                │  │ roots        │        │
│  └──────────────┘  └────────────────┘  └──────────────┘        │
│                                                                   │
│                      MongoDB 6.0+                                │
└───────────────────────────────────────────────────────────────────┘
```

---

## 2. Flujo de Escritura (Transaccional)

```
┌──────────┐
│ Cliente  │
└────┬─────┘
     │ 1. changeTicketState(ticketId, toState, actor, reason)
     ▼
┌────────────────────────────────────────────────────────────────┐
│                  TRANSACCIÓN ACID                              │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 1. session.startTransaction()                            │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 2. Leer ticket actual (con version para optimistic lock)│ │
│  │    tickets.findOne({ _id, version })                     │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 3. Validar transición permitida                          │ │
│  │    state_catalog.findOne({ _id: toState })               │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 4. Insertar evento en ticket_actions                     │ │
│  │    { type: "state_change", fromState, toState, ... }     │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 5. Cerrar período anterior en ticket_state_periods       │ │
│  │    updateOne({ ticketId, to: null }, { $set: { to } })   │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 6. Crear nuevo período                                   │ │
│  │    insertOne({ ticketId, state, from, to: null })        │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 7. Actualizar snapshot en tickets                        │ │
│  │    updateOne({ _id, version }, { $set: { ...fields } }) │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 8. session.commitTransaction()                           │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  Si cualquier paso falla → session.abortTransaction()         │
└────────────────────────────────────────────────────────────────┘
     │
     ▼
┌──────────┐
│ Success  │
└──────────┘
```

---

## 3. Flujo de Lectura (Queries Optimizadas)

### Query Simple: Lista de tickets sin rango de fechas

```
Cliente → getTicketsList({ state: "open" })
           │
           ▼
    ┌──────────────────┐
    │     tickets      │  Índice: idx_state_date
    │  .find({         │  ────────────────────────
    │    currentState  │  IXSCAN (muy rápido)
    │  })              │  ~12ms para 1M docs
    └──────────────────┘
           │
           ▼
    Resultado (JSON)
```

### Query Compleja: Tickets en rango con estado al final

```
Cliente → getTicketsList({
           startDate, endDate, state: "closed"
         })
           │
           ▼
    ┌──────────────────┐
    │     tickets      │  1. Filtro por clasificaciones
    └────────┬─────────┘
             │ $lookup (correlated subquery)
             ▼
    ┌──────────────────────┐
    │ ticket_state_periods │  2. Buscar períodos que
    │                      │     solapan el rango
    │ WHERE:               │  Índice: idx_work_date_range
    │  - isWorkState=true  │  ────────────────────────────
    │  - from < endDate    │  IXSCAN en índice compuesto
    │  - to > startDate    │  ~45ms para 1M docs
    └──────────┬───────────┘
               │
               │ Filtrar tickets con períodos
               ▼
    ┌──────────────────────┐
    │ ticket_state_periods │  3. Obtener estado al
    │                      │     final del período
    │ WHERE:               │
    │  - from <= endDate   │
    │  - to > endDate      │
    └──────────┬───────────┘
               │
               ▼
    Resultado (JSON)
```

---

## 4. Árbol Jerárquico de Clasificadores

Ejemplo del árbol de "Servicios":

```
servicios (root)
│
├── altos-palmas
│   ├── torre-1
│   ├── torre-2
│   ├── torre-3
│   └── zonas-comunes
│
├── hungria-reservado
│
├── mirador-horizonte
│
└── senderos-cerro
```

**Búsqueda por subárbol con Materialized Path:**

```javascript
// Buscar todos los tickets de "altos-palmas" (incluye torres y zonas comunes)
db.tickets.find({
  "currentClassifications": {
    $elemMatch: {
      rootId: "servicios",
      pathIds: "altos-palmas"  // ← Clave: busca en el array de pathIds
    }
  }
})

// pathIds en documentos hijo:
// torre-1: ["servicios", "altos-palmas", "torre-1"]
//                        ↑↑↑↑↑↑↑↑↑↑↑↑↑
//                        Matchea aquí
```

**Ventajas:**
- ✅ Sin recursión
- ✅ Un solo query
- ✅ Índice eficiente

---

## 5. Estrategia de Indexación - Vista Detallada

```
┌─────────────────────────────────────────────────────────────────┐
│                       MEMORIA RAM                                │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              ÍNDICES COMPUESTOS                           │  │
│  │                                                            │  │
│  │  idx_state_date:                                          │  │
│  │  ┌────────┬──────────────┐                                │  │
│  │  │ open   │ 2024-01-15   │ ──────► Doc ID: 123           │  │
│  │  │ open   │ 2024-01-14   │ ──────► Doc ID: 456           │  │
│  │  │ in_...│ 2024-01-13   │ ──────► Doc ID: 789           │  │
│  │  └────────┴──────────────┘                                │  │
│  │         ESR Order: Equality, Sort, Range                  │  │
│  │                                                            │  │
│  │  idx_work_date_range:                                     │  │
│  │  ┌─────────┬──────────┬──────────┐                        │  │
│  │  │ isWork  │   from   │    to    │                        │  │
│  │  │  true   │ 2024-01  │ 2024-02  │ ───► Período 1        │  │
│  │  │  true   │ 2024-01  │ null     │ ───► Período 2 (open) │  │
│  │  └─────────┴──────────┴──────────┘                        │  │
│  │                                                            │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              ÍNDICES PARCIALES                            │  │
│  │  (Solo documentos que cumplen condición)                 │  │
│  │                                                            │  │
│  │  idx_state_date (parcial):                                │  │
│  │  WHERE currentState != "closed"                           │  │
│  │  → Reduce tamaño en 40% (no indexa tickets cerrados)     │  │
│  │                                                            │  │
│  │  idx_active_periods (parcial + sparse):                   │  │
│  │  WHERE to = null                                          │  │
│  │  → Solo períodos activos (1 por ticket)                   │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 6. Event Sourcing + CQRS - Flujo Completo

```
┌─────────────────────────────────────────────────────────────────┐
│                       COMMAND SIDE (Escritura)                   │
└─────────────────────────────────────────────────────────────────┘

  Evento: changeTicketState()
     │
     ▼
  ┌────────────────┐
  │ ticket_actions │  ← Fuente de verdad (append-only log)
  │                │    Nunca se modifica, solo se agregan eventos
  └────────┬───────┘
           │
           │ (Change Streams detectan nuevos eventos)
           │
           ▼
  ┌─────────────────────────┐
  │ Update Async (opcional) │
  │ - ticket_state_periods  │  ← Vista materializada
  │ - Métricas agregadas    │
  └─────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                       QUERY SIDE (Lectura)                       │
└─────────────────────────────────────────────────────────────────┘

  Query: getTicketsList()
     │
     ├──► tickets              ← Snapshot optimizado para reads
     │
     ├──► ticket_state_periods ← Para queries de rango
     │
     └──► ticket_actions       ← Para auditoría y timeline

  Resultado devuelto al cliente
```

**Ventajas:**
- ✅ Escrituras rápidas (append-only)
- ✅ Lecturas optimizadas (vistas desnormalizadas)
- ✅ Auditoría completa (histórico inmutable)
- ✅ Reconstrucción temporal (replay de eventos)

---

## 7. Escalabilidad - Sharding Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                        MONGOS (Router)                           │
└───────────┬─────────────────────────────────────────────────────┘
            │
            │ Shard Key: ticketId (hashed)
            │
    ┌───────┴────────┬────────────┬────────────┐
    │                │            │            │
    ▼                ▼            ▼            ▼
┌────────┐      ┌────────┐   ┌────────┐   ┌────────┐
│ Shard  │      │ Shard  │   │ Shard  │   │ Shard  │
│   1    │      │   2    │   │   3    │   │   4    │
│        │      │        │   │        │   │        │
│ 25%    │      │ 25%    │   │ 25%    │   │ 25%    │
│ datos  │      │ datos  │   │ datos  │   │ datos  │
└────────┘      └────────┘   └────────┘   └────────┘

Distribución Hash:
- ticketId → md5(ticketId) % 4 → Shard asignado
- Garantiza distribución uniforme
- Permite queries por ticketId ir directamente al shard correcto
```

**Ventajas del Shard Key `ticketId`:**
- ✅ Distribución uniforme (hash-based)
- ✅ Queries por ticket van a 1 solo shard (targeted query)
- ✅ Escrituras se distribuyen automáticamente

**Trade-offs:**
- ⚠️ Queries globales (sin ticketId) tocan todos los shards (scatter-gather)
- Mitigación: Usar índices y cache para queries comunes

---

## 8. Stack Tecnológico Recomendado

```
┌────────────────────────────────────────────────────────────────┐
│                      FRONTEND                                   │
│  React + TypeScript + TanStack Query + Chart.js                │
└────────────────────────────────────────────────────────────────┘
                              ▲
                              │ REST API / GraphQL
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                      BACKEND                                    │
│  Node.js 20 + Express + MongoDB Driver                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │ Validación   │  │ Transacciones│  │   Queries    │        │
│  │ (Joi/Zod)    │  │ (MongoDB TX) │  │ (Aggregation)│        │
│  └──────────────┘  └──────────────┘  └──────────────┘        │
└────────────────────────────────────────────────────────────────┘
                              ▲
                              │ MongoDB Wire Protocol
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                      CACHE LAYER                                │
│  Redis 7.0 (para state_catalog, classifier_nodes)              │
│  - TTL: 1 hora                                                  │
│  - Invalidación: Webhook desde MongoDB Change Streams          │
└────────────────────────────────────────────────────────────────┘
                              ▲
                              │
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                      DATABASE                                   │
│  MongoDB 7.0 Atlas (M30+)                                       │
│  - Replica Set: 3 nodos                                         │
│  - Sharding: Habilitado (si >10M docs)                          │
│  - Change Streams: Activo                                       │
└────────────────────────────────────────────────────────────────┘
                              │
                              │ Replicación
                              ▼
┌────────────────────────────────────────────────────────────────┐
│                      ANALYTICS                                  │
│  MongoDB Atlas Data Lake / Metabase / Grafana                   │
│  - Queries pesadas en secundario dedicado                       │
│  - Dashboards pre-calculados con cache                          │
└────────────────────────────────────────────────────────────────┘
```

---

**Este documento es complementario al README.md principal.**
**Para detalles de implementación, consultar el README.md completo.**
