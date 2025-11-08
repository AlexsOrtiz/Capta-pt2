// ================================================================================
// CAPTA - Sistema de Tickets - Consultas Principales
// ================================================================================
//
// Este script implementa las 5 consultas requeridas en la prueba técnica:
// 1. Lista de casos (con filtros combinados)
// 2. Cantidad de ingresos
// 3. Cantidad de reaperturas
// 4. Cantidad de cierres
// 5. Lista de acciones
//
// EJECUCIÓN:
// mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/queries.js
//
// USO PERSONALIZADO:
// const globalFilters = {
//   startDate: ISODate("2024-01-01T00:00:00Z"),
//   endDate: ISODate("2024-02-01T00:00:00Z"),
//   state: "in_progress", // opcional
//   classifications: [
//     { rootId: "servicios", nodeId: "altos-palmas" }
//   ]
// };
// load("scripts/queries.js");
//
// PREREQUISITOS:
// - Ejecutar scripts/setup-indexes.js
// - Ejecutar scripts/seed-data.js
// ================================================================================

print("========================================");
print("CAPTA - Consultas principales");
print("========================================\n");

const db = db.getSiblingDB("capta_tickets");

// ================================================================================
// HELPER FUNCTIONS
// ================================================================================

/**
 * Convierte un valor a Date, validando que sea una fecha válida
 */
function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Fecha inválida: ${value}`);
  }
  return parsed;
}

/**
 * Normaliza y valida los filtros de entrada
 *
 * @param {Object} raw - Filtros raw del usuario
 * @returns {Object} Filtros normalizados y validados
 */
function normalizeFilters(raw = {}) {
  const filters = {
    startDate: toDate(raw.startDate),
    endDate: toDate(raw.endDate),
    state: raw.state || null,
    classifications: (raw.classifications || []).filter(
      (c) => c && c.rootId && c.nodeId
    )
  };

  if (filters.startDate && !filters.endDate) {
    throw new Error("Se requiere 'endDate' cuando se especifica 'startDate'.");
  }
  if (filters.endDate && !filters.startDate) {
    throw new Error("Se requiere 'startDate' cuando se especifica 'endDate'.");
  }
  if (
    filters.startDate &&
    filters.endDate &&
    !(filters.startDate < filters.endDate)
  ) {
    throw new Error("'startDate' debe ser menor que 'endDate'.");
  }

  return filters;
}

/**
 * Construye el filtro de clasificación jerárquica
 * Usa pathIds para incluir automáticamente todos los descendientes del nodo
 *
 * @param {Object} filters - Filtros normalizados
 * @param {String} prefix - Prefijo para acceder a campos anidados (ej: "ticket")
 * @returns {Object} Match stage para clasificaciones
 */
function classificationMatch(filters, prefix = "") {
  if (!filters.classifications.length) return {};
  const field = prefix ? `${prefix}.currentClassifications` : "currentClassifications";
  return {
    [field]: {
      $all: filters.classifications.map((c) => ({
        $elemMatch: {
          rootId: c.rootId,
          pathIds: c.nodeId // pathIds contiene la ruta completa, matchea el nodo y descendientes
        }
      }))
    }
  };
}

/**
 * Convierte el filtro de clasificación en un stage de pipeline
 */
function classificationStage(filters, prefix = "") {
  const match = classificationMatch(filters, prefix);
  return Object.keys(match).length ? { $match: match } : null;
}

/**
 * Construye la condición de rango de fechas para occurredAt
 */
function dateRangeCondition(filters) {
  if (!filters.startDate) return null;
  return {
    occurredAt: {
      $gte: filters.startDate,
      $lt: filters.endDate
    }
  };
}

// ================================================================================
// QUERY 1: LISTA DE CASOS
// ================================================================================

/**
 * Obtiene la lista de casos (tickets) aplicando todos los filtros combinados
 *
 * SEMÁNTICA:
 * - Sin rango de fechas: Devuelve tickets cuyo estado actual coincida con el filtro
 * - Con rango de fechas: Devuelve tickets que estuvieron "en gestión" (isWorkState=true)
 *   durante el rango [startDate, endDate)
 * - Con rango + estado: Devuelve tickets que estuvieron en gestión durante el rango
 *   Y cuyo estado al final del período (endDate) coincida con el filtro
 * - Con clasificaciones: Incluye tickets clasificados en ese nodo O sus descendientes
 *
 * @param {Object} filters - Filtros: {startDate?, endDate?, state?, classifications?}
 * @returns {Array} Lista de tickets que cumplen los filtros
 */
function listCases(filters) {
  const pipeline = [];
  const classStage = classificationStage(filters);
  if (classStage) pipeline.push(classStage);

  if (filters.state && !filters.startDate) {
    pipeline.push({ $match: { currentState: filters.state } });
  }

  if (filters.startDate) {
    pipeline.push(
      {
        $lookup: {
          from: "ticket_state_periods",
          let: { ticketId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$ticketId", "$$ticketId"] },
                    { $eq: ["$isWorkState", true] },
                    { $lt: ["$from", filters.endDate] },
                    {
                      $or: [
                        { $eq: ["$to", null] },
                        { $gt: ["$to", filters.startDate] }
                      ]
                    }
                  ]
                }
              }
            }
          ],
          as: "periodsInRange"
        }
      },
      { $match: { periodsInRange: { $ne: [] } } },
      {
        $lookup: {
          from: "ticket_state_periods",
          let: { ticketId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$ticketId", "$$ticketId"] },
                    { $lte: ["$from", filters.endDate] },
                    {
                      $or: [
                        { $eq: ["$to", null] },
                        { $gt: ["$to", filters.endDate] }
                      ]
                    }
                  ]
                }
              }
            },
            { $sort: { from: -1 } },
            { $limit: 1 }
          ],
          as: "stateAtEnd"
        }
      }
    );

    if (filters.state) {
      pipeline.push({ $match: { "stateAtEnd.0.state": filters.state } });
    }

    pipeline.push({
      $addFields: {
        stateAtEnd: { $first: "$stateAtEnd.state" }
      }
    });
  }

  pipeline.push(
    {
      $project: {
        ticketNumber: 1,
        subject: 1,
        createdAt: 1,
        currentState: 1,
        stateAtEnd: 1,
        currentAssignee: 1,
        currentClassifications: 1,
        lastStateChangeAt: 1
      }
    },
    { $sort: { lastStateChangeAt: -1 } }
  );

  return db.tickets.aggregate(pipeline).toArray();
}

// ================================================================================
// QUERY 2: CANTIDAD DE REAPERTURAS
// ================================================================================

/**
 * Cuenta la cantidad de reaperturas de tickets en el período especificado
 *
 * SEMÁNTICA:
 * - Una reapertura es una transición de estado desde "closed" hacia cualquier
 *   estado de trabajo (open, in_progress, waiting_customer)
 * - Solo cuenta reaperturas que OCURRIERON dentro del rango [startDate, endDate)
 * - NO cuenta tickets que fueron reabiertos antes del rango
 * - Un mismo ticket puede tener múltiples reaperturas en el período
 *
 * @param {Object} filters - Filtros: {startDate, endDate, classifications?}
 * @returns {Number} Cantidad de reaperturas en el período
 */
function countReopenings(filters) {
  const match = {
    type: "state_change",
    "metadata.fromState": "closed",
    "metadata.toState": { $in: ["open", "in_progress", "waiting_customer"] }
  };
  const range = dateRangeCondition(filters);
  if (range) match.occurredAt = range.occurredAt;

  const pipeline = [{ $match: match }];

  pipeline.push({
    $lookup: {
      from: "tickets",
      localField: "ticketId",
      foreignField: "_id",
      as: "ticket"
    }
  });
  pipeline.push({ $unwind: "$ticket" });
  const classStage = classificationStage(filters, "ticket");
  if (classStage) pipeline.push(classStage);
  pipeline.push({ $count: "reopenings" });

  const result = db.ticket_actions.aggregate(pipeline).toArray();
  return result[0]?.reopenings || 0;
}

// ================================================================================
// QUERY 3: CANTIDAD DE INGRESOS
// ================================================================================

/**
 * Cuenta la cantidad de tickets CREADOS (ingresos) en el período especificado
 *
 * SEMÁNTICA:
 * - Un ingreso es un ticket CREADO dentro del rango [startDate, endDate)
 * - Se identifica por el evento "ticket_created" en ticket_actions
 * - NO cuenta cambios de estado posteriores, solo la creación inicial
 * - Es la métrica de "nuevos casos" o "volumen de entrada"
 *
 * @param {Object} filters - Filtros: {startDate, endDate, classifications?}
 * @returns {Number} Cantidad de ingresos en el período
 */
function countIngresos(filters) {
  const match = {
    $or: [
      { type: "ticket_created" },
      {
        type: "state_change",
        "metadata.fromState": { $exists: false },
        "metadata.toState": { $in: ["open", "in_progress"] }
      }
    ]
  };

  const range = dateRangeCondition(filters);
  if (range) match.occurredAt = range.occurredAt;

  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: "tickets",
        localField: "ticketId",
        foreignField: "_id",
        as: "ticket"
      }
    },
    { $unwind: "$ticket" }
  ];

  const classStage = classificationStage(filters, "ticket");
  if (classStage) pipeline.push(classStage);
  pipeline.push({ $count: "ingresos" });

  const result = db.ticket_actions.aggregate(pipeline).toArray();
  return result[0]?.ingresos || 0;
}

// ================================================================================
// QUERY 4: CANTIDAD DE CIERRES
// ================================================================================

/**
 * Cuenta la cantidad de cierres de tickets en el período especificado
 *
 * SEMÁNTICA:
 * - Un cierre es una transición de estado hacia "closed"
 * - Solo cuenta cierres que OCURRIERON dentro del rango [startDate, endDate)
 * - NO cuenta tickets que estaban cerrados antes del rango
 * - Un mismo ticket puede tener múltiples cierres si fue reabierto
 * - Es la métrica de "casos resueltos" o "throughput"
 *
 * @param {Object} filters - Filtros: {startDate, endDate, classifications?}
 * @returns {Number} Cantidad de cierres en el período
 */
function countCierres(filters) {
  const match = {
    type: "state_change",
    "metadata.toState": "closed"
  };
  const range = dateRangeCondition(filters);
  if (range) match.occurredAt = range.occurredAt;

  const pipeline = [{ $match: match }];
  pipeline.push({
    $lookup: {
      from: "tickets",
      localField: "ticketId",
      foreignField: "_id",
      as: "ticket"
    }
  });
  pipeline.push({ $unwind: "$ticket" });
  const classStage = classificationStage(filters, "ticket");
  if (classStage) pipeline.push(classStage);
  pipeline.push({ $count: "cierres" });

  const result = db.ticket_actions.aggregate(pipeline).toArray();
  return result[0]?.cierres || 0;
}

// ================================================================================
// QUERY 5: LISTA DE ACCIONES
// ================================================================================

/**
 * Obtiene la lista de acciones (timeline de eventos) aplicando filtros
 *
 * SEMÁNTICA:
 * - Sin rango de fechas: Devuelve todas las acciones de tickets que cumplen filtros
 * - Con rango de fechas: Devuelve solo acciones que OCURRIERON en [startDate, endDate)
 * - Con filtro de estado (sin rango): Acciones de tickets en ese estado actual
 * - Con filtro de estado (con rango): Acciones de tickets que estaban en ese estado
 *   al final del período (endDate)
 * - Ordenadas por fecha de ocurrencia (más recientes primero)
 *
 * @param {Object} filters - Filtros: {startDate?, endDate?, state?, classifications?}
 * @returns {Array} Lista de acciones que cumplen los filtros
 */
function listActions(filters) {
  const range = dateRangeCondition(filters);
  const pipeline = range ? [{ $match: range }] : [];
  pipeline.push({
    $lookup: {
      from: "tickets",
      localField: "ticketId",
      foreignField: "_id",
      as: "ticket"
    }
  });
  pipeline.push({ $unwind: "$ticket" });

  const classStage = classificationStage(filters, "ticket");
  if (classStage) pipeline.push(classStage);

  if (filters.state) {
    if (!filters.startDate) {
      pipeline.push({ $match: { "ticket.currentState": filters.state } });
    } else {
      pipeline.push(
        {
          $lookup: {
            from: "ticket_state_periods",
            let: { ticketId: "$ticketId" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$ticketId", "$$ticketId"] },
                      { $lte: ["$from", filters.endDate] },
                      {
                        $or: [
                          { $eq: ["$to", null] },
                          { $gt: ["$to", filters.endDate] }
                        ]
                      }
                    ]
                  }
                }
              },
              { $sort: { from: -1 } },
              { $limit: 1 }
            ],
            as: "stateAtEnd"
          }
        },
        { $match: { "stateAtEnd.0.state": filters.state } }
      );
    }
  }

  pipeline.push(
    {
      $project: {
        _id: 0,
        ticketId: 1,
        type: 1,
        occurredAt: 1,
        actor: 1,
        metadata: 1
      }
    },
    { $sort: { occurredAt: 1 } }
  );

  return db.ticket_actions.aggregate(pipeline).toArray();
}

// ================================================================================
// FUNCIÓN PRINCIPAL: EJECUTAR TODAS LAS CONSULTAS
// ================================================================================

/**
 * Ejecuta todas las consultas con los filtros especificados y muestra resultados
 *
 * @param {Object} rawFilters - Filtros a aplicar
 * @returns {Object} Resultados de todas las queries: {cases, metrics, actions}
 */
function runAllQueries(rawFilters) {
  const filters = normalizeFilters(rawFilters);

  print("\n========================================");
  print("EJECUTANDO TODAS LAS CONSULTAS");
  print("========================================");
  print("\nFiltros aplicados:");
  printjson(filters);

  print("\n--- QUERY 1: Lista de casos ---");
  const cases = listCases(filters);
  print(`Total de casos encontrados: ${cases.length}`);
  if (cases.length > 0) {
    print("\nPrimeros 5 casos:");
    cases.slice(0, 5).forEach((c, i) => {
      print(`  ${i + 1}. ${c.ticketNumber}: ${c.subject} [${c.currentState}]`);
    });
  }

  print("\n--- QUERY 2, 3, 4: Métricas ---");
  const metrics = {
    reaperturas: countReopenings(filters),
    ingresos: countIngresos(filters),
    cierres: countCierres(filters)
  };
  print(`  Reaperturas: ${metrics.reaperturas}`);
  print(`  Ingresos:    ${metrics.ingresos}`);
  print(`  Cierres:     ${metrics.cierres}`);

  print("\n--- QUERY 5: Lista de acciones ---");
  const actions = listActions(filters);
  print(`Total de acciones encontradas: ${actions.length}`);
  if (actions.length > 0) {
    print("\nPrimeras 5 acciones:");
    actions.slice(0, 5).forEach((a, i) => {
      const date = a.occurredAt.toISOString().substring(0, 10);
      print(`  ${i + 1}. [${date}] ${a.type} by ${a.actor.name}`);
    });
  }

  return {
    cases,
    metrics,
    actions
  };
}

// ================================================================================
// EJECUCIÓN DE CASOS DE PRUEBA
// ================================================================================

print("\n\n╔════════════════════════════════════════════════════════════╗");
print("║           CAPTA - CASOS DE PRUEBA DE CONSULTAS            ║");
print("╚════════════════════════════════════════════════════════════╝\n");

// Caso de Prueba 1: Consulta completa con todos los filtros
print("\n┌─────────────────────────────────────────────────────────────┐");
print("│ CASO 1: Consulta con rango de fechas completo              │");
print("└─────────────────────────────────────────────────────────────┘");
const caso1 = runAllQueries({
  startDate: ISODate("2024-01-01T00:00:00Z"),
  endDate: ISODate("2024-02-01T00:00:00Z")
});

// Caso de Prueba 2: Filtrar por clasificación jerárquica
print("\n\n┌─────────────────────────────────────────────────────────────┐");
print("│ CASO 2: Filtrar por clasificación (Altos de las Palmas)    │");
print("└─────────────────────────────────────────────────────────────┘");
const caso2 = runAllQueries({
  startDate: ISODate("2024-01-01T00:00:00Z"),
  endDate: ISODate("2024-02-01T00:00:00Z"),
  classifications: [
    { rootId: "servicios", nodeId: "altos-palmas" }
  ]
});

// Caso de Prueba 3: Filtrar por estado específico
print("\n\n┌─────────────────────────────────────────────────────────────┐");
print("│ CASO 3: Tickets en progreso (sin rango de fechas)          │");
print("└─────────────────────────────────────────────────────────────┘");
const caso3 = runAllQueries({
  state: "in_progress"
});

// Caso de Prueba 4: Combinación compleja (rango + estado + clasificación)
print("\n\n┌─────────────────────────────────────────────────────────────┐");
print("│ CASO 4: Combinación compleja de filtros                    │");
print("└─────────────────────────────────────────────────────────────┘");
const caso4 = runAllQueries({
  startDate: ISODate("2024-01-10T00:00:00Z"),
  endDate: ISODate("2024-01-20T00:00:00Z"),
  state: "in_progress",
  classifications: [
    { rootId: "servicios", nodeId: "altos-palmas" },
    { rootId: "ubicacion", nodeId: "medellin" }
  ]
});

// Resumen Final
print("\n\n╔════════════════════════════════════════════════════════════╗");
print("║                    RESUMEN GENERAL                         ║");
print("╚════════════════════════════════════════════════════════════╝\n");

print("CASO 1 (Enero 2024 completo):");
print(`  - Casos:       ${caso1.cases.length}`);
print(`  - Ingresos:    ${caso1.metrics.ingresos}`);
print(`  - Cierres:     ${caso1.metrics.cierres}`);
print(`  - Reaperturas: ${caso1.metrics.reaperturas}`);

print("\nCASO 2 (Altos de las Palmas):");
print(`  - Casos:       ${caso2.cases.length}`);
print(`  - Ingresos:    ${caso2.metrics.ingresos}`);
print(`  - Cierres:     ${caso2.metrics.cierres}`);
print(`  - Reaperturas: ${caso2.metrics.reaperturas}`);

print("\nCASO 3 (En progreso actuales):");
print(`  - Casos:       ${caso3.cases.length}`);

print("\nCASO 4 (Filtros combinados):");
print(`  - Casos:       ${caso4.cases.length}`);
print(`  - Acciones:    ${caso4.actions.length}`);

print("\n\n╔════════════════════════════════════════════════════════════╗");
print("║              ✅ TODAS LAS CONSULTAS EJECUTADAS             ║");
print("╚════════════════════════════════════════════════════════════╝\n");

print("📖 Funciones disponibles para uso personalizado:");
print("   - listCases(filters)");
print("   - countReopenings(filters)");
print("   - countIngresos(filters)");
print("   - countCierres(filters)");
print("   - listActions(filters)");
print("   - runAllQueries(filters)");

print("\n💡 Ejemplo de uso personalizado:");
print("   const myFilters = {");
print("     startDate: ISODate('2024-01-15T00:00:00Z'),");
print("     endDate: ISODate('2024-01-31T00:00:00Z'),");
print("     state: 'closed',");
print("     classifications: [{ rootId: 'servicios', nodeId: 'altos-palmas-torre-1' }]");
print("   };");
print("   const results = runAllQueries(myFilters);");
print("\n");
