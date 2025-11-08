// ================================================================================
// CAPTA - Ejemplos de Consultas Personalizadas
// ================================================================================
//
// Este archivo muestra ejemplos de cómo usar las funciones de consulta
// para casos de uso específicos.
//
// EJECUCIÓN:
// mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" examples/custom-queries.js
//
// ================================================================================

print("\n========================================");
print("CAPTA - Ejemplos de Consultas Personalizadas");
print("========================================\n");

// Cargar las funciones de consulta
load("scripts/queries/main.js");

// ================================================================================
// EJEMPLO 1: Dashboard de Métricas Mensuales
// ================================================================================

print("\n┌────────────────────────────────────────────────┐");
print("│ EJEMPLO 1: Dashboard Mensual (Enero 2024)     │");
print("└────────────────────────────────────────────────┘\n");

const eneroFilters = {
  startDate: ISODate("2024-01-01T00:00:00.000Z"),
  endDate: ISODate("2024-02-01T00:00:00.000Z")
};

const metricsEnero = {
  ingresos: countIngresos(eneroFilters),
  cierres: countCierres(eneroFilters),
  reaperturas: countReopenings(eneroFilters),
  ticketsActivos: listCases({ state: "in_progress" }).length
};

print("📊 Métricas de Enero 2024:");
print(`  ➜ Ingresos:         ${metricsEnero.ingresos}`);
print(`  ➜ Cierres:          ${metricsEnero.cierres}`);
print(`  ➜ Reaperturas:      ${metricsEnero.reaperturas}`);
print(`  ➜ Tickets Activos:  ${metricsEnero.ticketsActivos}`);
print(`  ➜ Balance:          ${metricsEnero.ingresos - metricsEnero.cierres}`);
print(`  ➜ Tasa Reapertura:  ${((metricsEnero.reaperturas / metricsEnero.cierres) * 100).toFixed(2)}%`);

// ================================================================================
// EJEMPLO 2: Análisis por Edificio/Torre
// ================================================================================

print("\n┌────────────────────────────────────────────────┐");
print("│ EJEMPLO 2: Análisis por Torre                 │");
print("└────────────────────────────────────────────────┘\n");

const torres = ["altos-palmas-torre-1", "altos-palmas-torre-2", "altos-palmas-torre-3"];
const metricsPortorre = {};

torres.forEach(torre => {
  const filters = {
    startDate: ISODate("2024-01-01T00:00:00.000Z"),
    endDate: ISODate("2024-02-01T00:00:00.000Z"),
    classifications: [
      { rootId: "servicios", nodeId: torre }
    ]
  };

  metricsPortorre[torre] = {
    ingresos: countIngresos(filters),
    cierres: countCierres(filters),
    activos: listCases({
      classifications: [{ rootId: "servicios", nodeId: torre }]
    }).length
  };
});

print("🏢 Métricas por Torre:");
Object.keys(metricsPortorre).forEach(torre => {
  const m = metricsPortorre[torre];
  print(`\n  ${torre}:`);
  print(`    Ingresos: ${m.ingresos} | Cierres: ${m.cierres} | Activos: ${m.activos}`);
});

// ================================================================================
// EJEMPLO 3: Análisis de Tickets Críticos
// ================================================================================

print("\n┌────────────────────────────────────────────────┐");
print("│ EJEMPLO 3: Tickets Críticos                   │");
print("└────────────────────────────────────────────────┘\n");

const db = db.getSiblingDB("capta_tickets");

const ticketsCriticos = db.tickets.find({
  priority: "critical",
  currentState: { $ne: "closed" }
}).toArray();

print(`🚨 Tickets Críticos Abiertos: ${ticketsCriticos.length}`);
ticketsCriticos.forEach(t => {
  const diasAbierto = Math.floor((new Date() - t.createdAt) / (1000 * 60 * 60 * 24));
  print(`  - ${t.ticketNumber}: ${t.subject} (${diasAbierto} días abierto)`);
});

// ================================================================================
// EJEMPLO 4: Top 5 Clasificadores con Más Tickets
// ================================================================================

print("\n┌────────────────────────────────────────────────┐");
print("│ EJEMPLO 4: Top 5 Clasificadores               │");
print("└────────────────────────────────────────────────┘\n");

const topClasificadores = db.tickets.aggregate([
  { $match: { currentState: { $ne: "closed" } } },
  { $unwind: "$currentClassifications" },
  {
    $group: {
      _id: "$currentClassifications.nodeId",
      label: { $first: "$currentClassifications.pathLabels" },
      count: { $sum: 1 }
    }
  },
  { $sort: { count: -1 } },
  { $limit: 5 }
]).toArray();

print("📈 Top 5 Clasificadores con Más Tickets Abiertos:");
topClasificadores.forEach((item, index) => {
  const label = item.label[item.label.length - 1]; // Último nivel del path
  print(`  ${index + 1}. ${label}: ${item.count} tickets`);
});

// ================================================================================
// EJEMPLO 5: Tiempo Promedio de Resolución
// ================================================================================

print("\n┌────────────────────────────────────────────────┐");
print("│ EJEMPLO 5: Tiempo Promedio de Resolución      │");
print("└────────────────────────────────────────────────┘\n");

const tiempoResolucion = db.tickets.aggregate([
  {
    $match: {
      currentState: "closed",
      createdAt: {
        $gte: ISODate("2024-01-01T00:00:00.000Z"),
        $lt: ISODate("2024-02-01T00:00:00.000Z")
      }
    }
  },
  {
    $lookup: {
      from: "ticket_actions",
      let: { ticketId: "$_id" },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$ticketId", "$$ticketId"] },
            type: "state_change",
            "metadata.toState": "closed"
          }
        },
        { $sort: { occurredAt: 1 } },
        { $limit: 1 }
      ],
      as: "closedAction"
    }
  },
  {
    $project: {
      ticketNumber: 1,
      resolutionTimeHours: {
        $divide: [
          {
            $subtract: [
              { $first: "$closedAction.occurredAt" },
              "$createdAt"
            ]
          },
          3600000 // Convertir ms a horas
        ]
      }
    }
  },
  {
    $group: {
      _id: null,
      avgHours: { $avg: "$resolutionTimeHours" },
      minHours: { $min: "$resolutionTimeHours" },
      maxHours: { $max: "$resolutionTimeHours" },
      count: { $sum: 1 }
    }
  }
]).toArray();

if (tiempoResolucion.length > 0) {
  const stats = tiempoResolucion[0];
  print("⏱️  Estadísticas de Tiempo de Resolución:");
  print(`  Promedio:  ${stats.avgHours.toFixed(2)} horas`);
  print(`  Mínimo:    ${stats.minHours.toFixed(2)} horas`);
  print(`  Máximo:    ${stats.maxHours.toFixed(2)} horas`);
  print(`  Tickets:   ${stats.count}`);
}

// ================================================================================
// EJEMPLO 6: Tickets Reabiertos (Detalle)
// ================================================================================

print("\n┌────────────────────────────────────────────────┐");
print("│ EJEMPLO 6: Detalle de Tickets Reabiertos      │");
print("└────────────────────────────────────────────────┘\n");

const ticketsReabiertos = db.tickets.find({
  "stateHistory.reopenCount": { $gt: 0 }
}).toArray();

print(`🔄 Tickets Reabiertos: ${ticketsReabiertos.length}`);
ticketsReabiertos.forEach(t => {
  print(`\n  ${t.ticketNumber}: ${t.subject}`);
  print(`    Reaperturas:      ${t.stateHistory.reopenCount}`);
  print(`    Estado actual:    ${t.currentState}`);
  print(`    Total transiciones: ${t.stateHistory.totalTransitions}`);

  // Obtener timeline de cambios de estado
  const stateChanges = db.ticket_actions.find({
    ticketId: t._id,
    type: "state_change"
  }).sort({ occurredAt: 1 }).toArray();

  print(`    Timeline:`);
  stateChanges.forEach(change => {
    const date = change.occurredAt.toISOString().substring(0, 10);
    print(`      [${date}] ${change.metadata.fromState} → ${change.metadata.toState}`);
  });
});

// ================================================================================
// EJEMPLO 7: Buscar Tickets por Palabra Clave
// ================================================================================

print("\n┌────────────────────────────────────────────────┐");
print("│ EJEMPLO 7: Búsqueda por Palabra Clave         │");
print("└────────────────────────────────────────────────┘\n");

const keywords = ["ascensor", "electricidad"];

keywords.forEach(keyword => {
  const resultados = db.tickets.find({
    $text: { $search: keyword }
  }).toArray();

  print(`🔍 Búsqueda: "${keyword}" - ${resultados.length} resultados`);
  resultados.slice(0, 3).forEach(t => {
    print(`  - ${t.ticketNumber}: ${t.subject}`);
  });
});

// ================================================================================
// RESUMEN FINAL
// ================================================================================

print("\n========================================");
print("✅ Todos los ejemplos ejecutados");
print("========================================\n");

print("💡 Puedes modificar estos ejemplos o crear los tuyos propios.");
print("📖 Ver scripts/queries/README.md para más información.\n");
