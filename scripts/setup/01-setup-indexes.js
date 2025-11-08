// Script para crear todos los índices de la base de datos
// Ejecutar con: mongo capta_tickets scripts/setup-indexes.js

print("========================================");
print("CAPTA - Setup de Índices");
print("========================================\n");

const db = db.getSiblingDB('capta_tickets');

// ===================================
// COLECCIÓN: tickets
// ===================================
print("Creando índices para 'tickets'...");

db.tickets.createIndex(
  { currentState: 1, lastStateChangeAt: -1 },
  {
    name: "idx_state_date",
    partialFilterExpression: { currentState: { $ne: "closed" } }
  }
);
print("✓ idx_state_date");

db.tickets.createIndex(
  {
    "currentClassifications.rootId": 1,
    "currentClassifications.pathIds": 1,
    currentState: 1
  },
  { name: "idx_classification_state" }
);
print("✓ idx_classification_state");

db.tickets.createIndex(
  { searchText: "text", currentState: 1 },
  {
    name: "idx_fulltext",
    weights: { searchText: 10, "subject": 5 }
  }
);
print("✓ idx_fulltext");

db.tickets.createIndex(
  { "currentAssignee.id": 1, currentState: 1, lastStateChangeAt: -1 },
  { name: "idx_assignee" }
);
print("✓ idx_assignee");

db.tickets.createIndex(
  { ticketNumber: 1 },
  { name: "idx_ticket_number", unique: true }
);
print("✓ idx_ticket_number (unique)\n");

// ===================================
// COLECCIÓN: ticket_actions
// ===================================
print("Creando índices para 'ticket_actions'...");

db.ticket_actions.createIndex(
  { ticketId: 1, occurredAt: -1 },
  { name: "idx_ticket_timeline" }
);
print("✓ idx_ticket_timeline");

db.ticket_actions.createIndex(
  { type: 1, occurredAt: 1 },
  { name: "idx_type_date" }
);
print("✓ idx_type_date");

db.ticket_actions.createIndex(
  { type: 1, occurredAt: 1, ticketId: 1 },
  {
    name: "idx_ticket_created",
    partialFilterExpression: { type: "ticket_created" }
  }
);
print("✓ idx_ticket_created");

db.ticket_actions.createIndex(
  {
    type: 1,
    "metadata.fromState": 1,
    "metadata.toState": 1,
    occurredAt: 1
  },
  {
    name: "idx_reopenings",
    partialFilterExpression: { type: "state_change" }
  }
);
print("✓ idx_reopenings");

db.ticket_actions.createIndex(
  { "actor.id": 1, occurredAt: -1 },
  { name: "idx_actor_audit" }
);
print("✓ idx_actor_audit\n");

// ===================================
// COLECCIÓN: ticket_state_periods
// ===================================
print("Creando índices para 'ticket_state_periods'...");

db.ticket_state_periods.createIndex(
  { isWorkState: 1, from: 1, to: 1 },
  { name: "idx_work_date_range" }
);
print("✓ idx_work_date_range");

db.ticket_state_periods.createIndex(
  { state: 1, from: 1, to: 1 },
  { name: "idx_state_range" }
);
print("✓ idx_state_range");

db.ticket_state_periods.createIndex(
  { ticketId: 1, from: -1 },
  { name: "idx_ticket_periods" }
);
print("✓ idx_ticket_periods");

db.ticket_state_periods.createIndex(
  { to: 1 },
  {
    name: "idx_active_periods",
    partialFilterExpression: { to: null },
    sparse: true
  }
);
print("✓ idx_active_periods\n");

// ===================================
// COLECCIÓN: classifier_nodes
// ===================================
print("Creando índices para 'classifier_nodes'...");

db.classifier_nodes.createIndex(
  { rootId: 1, pathIds: 1 },
  { name: "idx_tree_navigation" }
);
print("✓ idx_tree_navigation");

db.classifier_nodes.createIndex(
  { parentId: 1, order: 1 },
  { name: "idx_parent_children" }
);
print("✓ idx_parent_children");

db.classifier_nodes.createIndex(
  { status: 1, rootId: 1 },
  {
    name: "idx_active_nodes",
    partialFilterExpression: { status: "active" }
  }
);
print("✓ idx_active_nodes\n");

// ===================================
// COLECCIÓN: state_catalog
// ===================================
print("Creando índices para 'state_catalog'...");

db.state_catalog.createIndex(
  { status: 1, order: 1 },
  { name: "idx_active_states" }
);
print("✓ idx_active_states");

db.state_catalog.createIndex(
  { isWorkState: 1 },
  { name: "idx_work_states" }
);
print("✓ idx_work_states\n");

// ===================================
// RESUMEN
// ===================================
print("========================================");
print("RESUMEN DE ÍNDICES CREADOS");
print("========================================");
print("tickets:                  5 índices");
print("ticket_actions:           5 índices");
print("ticket_state_periods:     4 índices");
print("classifier_nodes:         3 índices");
print("state_catalog:            2 índices");
print("----------------------------------------");
print("TOTAL:                   19 índices");
print("========================================\n");

print("✅ Setup completado exitosamente!");
print("\nPróximos pasos:");
print("1. Ejecutar scripts/seed-data.js para cargar datos de ejemplo");
print("2. Ejecutar scripts/queries.js para probar las consultas");
