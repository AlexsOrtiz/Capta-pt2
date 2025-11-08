// Script para cargar datos de ejemplo
// Ejecutar con: mongo capta_tickets scripts/seed-data.js

print("========================================");
print("CAPTA - Carga de Datos de Ejemplo");
print("========================================\n");

const db = db.getSiblingDB('capta_tickets');

// Limpiar colecciones existentes
print("Limpiando colecciones...");
db.tickets.deleteMany({});
db.ticket_actions.deleteMany({});
db.ticket_state_periods.deleteMany({});
db.classifier_nodes.deleteMany({});
db.classifier_roots.deleteMany({});
db.state_catalog.deleteMany({});
print("✓ Colecciones limpiadas\n");

// ===================================
// 1. CATÁLOGO DE ESTADOS
// ===================================
print("Insertando catálogo de estados...");

const states = [
  {
    _id: "open",
    label: "Abierto",
    category: "work",
    color: "#3B82F6",
    icon: "📥",
    isWorkState: true,
    isClosedState: false,
    isPendingState: false,
    allowedTransitionsTo: ["in_progress", "waiting_customer", "closed"],
    slaConfig: { maxTimeInState: 3600, businessHoursOnly: true },
    order: 1,
    status: "active"
  },
  {
    _id: "in_progress",
    label: "En Progreso",
    category: "work",
    color: "#FFA500",
    icon: "⚙️",
    isWorkState: true,
    isClosedState: false,
    isPendingState: false,
    allowedTransitionsTo: ["waiting_customer", "waiting_internal", "resolved", "closed"],
    slaConfig: { maxTimeInState: 14400, businessHoursOnly: true },
    order: 2,
    status: "active"
  },
  {
    _id: "waiting_customer",
    label: "Esperando Cliente",
    category: "pending",
    color: "#A855F7",
    icon: "⏳",
    isWorkState: true,
    isClosedState: false,
    isPendingState: true,
    allowedTransitionsTo: ["in_progress", "closed"],
    slaConfig: { maxTimeInState: 172800, businessHoursOnly: false },
    order: 3,
    status: "active"
  },
  {
    _id: "waiting_internal",
    label: "Esperando Aprobación Interna",
    category: "pending",
    color: "#EC4899",
    icon: "🔄",
    isWorkState: true,
    isClosedState: false,
    isPendingState: true,
    allowedTransitionsTo: ["in_progress", "closed"],
    slaConfig: { maxTimeInState: 7200, businessHoursOnly: true },
    order: 4,
    status: "active"
  },
  {
    _id: "resolved",
    label: "Resuelto",
    category: "work",
    color: "#10B981",
    icon: "✅",
    isWorkState: true,
    isClosedState: false,
    isPendingState: false,
    allowedTransitionsTo: ["closed", "in_progress"],
    slaConfig: { maxTimeInState: 86400, businessHoursOnly: false },
    order: 5,
    status: "active"
  },
  {
    _id: "closed",
    label: "Cerrado",
    category: "closed",
    color: "#6B7280",
    icon: "🔒",
    isWorkState: false,
    isClosedState: true,
    isPendingState: false,
    allowedTransitionsTo: ["open", "in_progress"],
    slaConfig: null,
    order: 6,
    status: "active"
  },
  {
    _id: "cancelled",
    label: "Cancelado",
    category: "closed",
    color: "#EF4444",
    icon: "❌",
    isWorkState: false,
    isClosedState: true,
    isPendingState: false,
    allowedTransitionsTo: [],
    slaConfig: null,
    order: 7,
    status: "active"
  }
];

db.state_catalog.insertMany(states);
print(`✓ ${states.length} estados insertados\n`);

// ===================================
// 2. RAÍCES DE CLASIFICADORES
// ===================================
print("Insertando raíces de clasificadores...");

const roots = [
  {
    _id: "servicios",
    label: "Servicios",
    description: "Clasificación por tipo de servicio prestado",
    icon: "🛠️",
    required: true,
    order: 1,
    allowMultiple: false,
    status: "active"
  },
  {
    _id: "ubicacion",
    label: "Ubicación",
    description: "Clasificación geográfica",
    icon: "📍",
    required: true,
    order: 2,
    allowMultiple: false,
    status: "active"
  },
  {
    _id: "productos",
    label: "Productos",
    description: "Clasificación por producto o sistema",
    icon: "📦",
    required: false,
    order: 3,
    allowMultiple: false,
    status: "active"
  }
];

db.classifier_roots.insertMany(roots);
print(`✓ ${roots.length} raíces insertadas\n`);

// ===================================
// 3. NODOS DE CLASIFICADORES
// ===================================
print("Insertando nodos de clasificadores...");

const nodes = [
  // Árbol de SERVICIOS
  { _id: "servicios", rootId: "servicios", label: "Servicios", parentId: null, pathIds: ["servicios"], pathLabels: ["Servicios"], depth: 0, isLeaf: false, order: 1, status: "active" },
  { _id: "altos-palmas", rootId: "servicios", label: "Altos de las Palmas", parentId: "servicios", pathIds: ["servicios", "altos-palmas"], pathLabels: ["Servicios", "Altos de las Palmas"], depth: 1, isLeaf: false, order: 1, status: "active", metadata: { address: "Medellín, Colombia" } },
  { _id: "altos-palmas-torre-1", rootId: "servicios", label: "Torre 1", parentId: "altos-palmas", pathIds: ["servicios", "altos-palmas", "altos-palmas-torre-1"], pathLabels: ["Servicios", "Altos de las Palmas", "Torre 1"], depth: 2, isLeaf: true, order: 1, status: "active" },
  { _id: "altos-palmas-torre-2", rootId: "servicios", label: "Torre 2", parentId: "altos-palmas", pathIds: ["servicios", "altos-palmas", "altos-palmas-torre-2"], pathLabels: ["Servicios", "Altos de las Palmas", "Torre 2"], depth: 2, isLeaf: true, order: 2, status: "active" },
  { _id: "altos-palmas-torre-3", rootId: "servicios", label: "Torre 3", parentId: "altos-palmas", pathIds: ["servicios", "altos-palmas", "altos-palmas-torre-3"], pathLabels: ["Servicios", "Altos de las Palmas", "Torre 3"], depth: 2, isLeaf: true, order: 3, status: "active" },
  { _id: "altos-palmas-zonas-comunes", rootId: "servicios", label: "Zonas Comunes", parentId: "altos-palmas", pathIds: ["servicios", "altos-palmas", "altos-palmas-zonas-comunes"], pathLabels: ["Servicios", "Altos de las Palmas", "Zonas Comunes"], depth: 2, isLeaf: true, order: 4, status: "active" },

  { _id: "hungria-reservado", rootId: "servicios", label: "Hungría Reservado", parentId: "servicios", pathIds: ["servicios", "hungria-reservado"], pathLabels: ["Servicios", "Hungría Reservado"], depth: 1, isLeaf: true, order: 2, status: "active" },
  { _id: "mirador-horizonte", rootId: "servicios", label: "Mirador del Horizonte", parentId: "servicios", pathIds: ["servicios", "mirador-horizonte"], pathLabels: ["Servicios", "Mirador del Horizonte"], depth: 1, isLeaf: true, order: 3, status: "active" },
  { _id: "senderos-cerro", rootId: "servicios", label: "Senderos del Cerro", parentId: "servicios", pathIds: ["servicios", "senderos-cerro"], pathLabels: ["Servicios", "Senderos del Cerro"], depth: 1, isLeaf: true, order: 4, status: "active" },

  // Árbol de UBICACIÓN
  { _id: "ubicacion", rootId: "ubicacion", label: "Ubicación", parentId: null, pathIds: ["ubicacion"], pathLabels: ["Ubicación"], depth: 0, isLeaf: false, order: 1, status: "active" },
  { _id: "antioquia", rootId: "ubicacion", label: "Antioquia", parentId: "ubicacion", pathIds: ["ubicacion", "antioquia"], pathLabels: ["Ubicación", "Antioquia"], depth: 1, isLeaf: false, order: 1, status: "active" },
  { _id: "medellin", rootId: "ubicacion", label: "Medellín", parentId: "antioquia", pathIds: ["ubicacion", "antioquia", "medellin"], pathLabels: ["Ubicación", "Antioquia", "Medellín"], depth: 2, isLeaf: true, order: 1, status: "active" },
  { _id: "envigado", rootId: "ubicacion", label: "Envigado", parentId: "antioquia", pathIds: ["ubicacion", "antioquia", "envigado"], pathLabels: ["Ubicación", "Antioquia", "Envigado"], depth: 2, isLeaf: true, order: 2, status: "active" },

  // Árbol de PRODUCTOS
  { _id: "productos", rootId: "productos", label: "Productos", parentId: null, pathIds: ["productos"], pathLabels: ["Productos"], depth: 0, isLeaf: false, order: 1, status: "active" },
  { _id: "infraestructura", rootId: "productos", label: "Infraestructura", parentId: "productos", pathIds: ["productos", "infraestructura"], pathLabels: ["Productos", "Infraestructura"], depth: 1, isLeaf: false, order: 1, status: "active" },
  { _id: "ascensores", rootId: "productos", label: "Ascensores", parentId: "infraestructura", pathIds: ["productos", "infraestructura", "ascensores"], pathLabels: ["Productos", "Infraestructura", "Ascensores"], depth: 2, isLeaf: true, order: 1, status: "active" },
  { _id: "electricidad", rootId: "productos", label: "Electricidad", parentId: "infraestructura", pathIds: ["productos", "infraestructura", "electricidad"], pathLabels: ["Productos", "Infraestructura", "Electricidad"], depth: 2, isLeaf: true, order: 2, status: "active" },
  { _id: "plomeria", rootId: "productos", label: "Plomería", parentId: "infraestructura", pathIds: ["productos", "infraestructura", "plomeria"], pathLabels: ["Productos", "Infraestructura", "Plomería"], depth: 2, isLeaf: true, order: 3, status: "active" }
];

db.classifier_nodes.insertMany(nodes);
print(`✓ ${nodes.length} nodos insertados\n`);

// ===================================
// 4. TICKETS DE EJEMPLO
// ===================================
print("Insertando tickets de ejemplo...");

const baseDate = new Date("2024-01-15T08:00:00Z");
const tickets = [];
const actions = [];
const periods = [];

// Helper para generar fechas
function addHours(date, hours) {
  return new Date(date.getTime() + hours * 3600000);
}

// Caso 1: Ticket abierto, en progreso
const ticket1Id = new ObjectId();
const ticket1CreatedAt = addHours(baseDate, 0);
tickets.push({
  _id: ticket1Id,
  ticketNumber: "TKT-2024-001",
  subject: "Falla en ascensor Torre 1",
  createdAt: ticket1CreatedAt,
  createdBy: { id: "user_101", name: "Juan Pérez", type: "customer" },
  currentState: "in_progress",
  lastStateChangeAt: addHours(ticket1CreatedAt, 1),
  stateHistory: { totalTransitions: 2, reopenCount: 0, firstResponseAt: addHours(ticket1CreatedAt, 0.5) },
  currentAssignee: { id: "agent_201", name: "María López", teamId: "team_maintenance", assignedAt: addHours(ticket1CreatedAt, 1) },
  currentClassifications: [
    { rootId: "servicios", nodeId: "altos-palmas-torre-1", pathIds: ["servicios", "altos-palmas", "altos-palmas-torre-1"], pathLabels: ["Servicios", "Altos de las Palmas", "Torre 1"], depth: 2, assignedAt: ticket1CreatedAt },
    { rootId: "ubicacion", nodeId: "medellin", pathIds: ["ubicacion", "antioquia", "medellin"], pathLabels: ["Ubicación", "Antioquia", "Medellín"], depth: 2, assignedAt: ticket1CreatedAt },
    { rootId: "productos", nodeId: "ascensores", pathIds: ["productos", "infraestructura", "ascensores"], pathLabels: ["Productos", "Infraestructura", "Ascensores"], depth: 2, assignedAt: ticket1CreatedAt }
  ],
  metrics: { totalComments: 2, totalAssignments: 1, totalReclassifications: 0, timeInCurrentState: 3600, slaStatus: "on_time", slaDeadline: addHours(ticket1CreatedAt, 48) },
  channel: "email",
  priority: "high",
  tags: ["urgente", "infraestructura"],
  customFields: { buildingFloor: "5", affectedUnits: 12 },
  searchText: "falla ascensor torre 1 altos palmas",
  updatedAt: addHours(ticket1CreatedAt, 1),
  version: 2
});

actions.push(
  { _id: new ObjectId(), ticketId: ticket1Id, type: "ticket_created", occurredAt: ticket1CreatedAt, actor: { id: "system", name: "Sistema", type: "system" }, metadata: { initialState: "open", classifications: [] }, context: { source: "email" } },
  { _id: new ObjectId(), ticketId: ticket1Id, type: "state_change", occurredAt: addHours(ticket1CreatedAt, 1), actor: { id: "agent_201", name: "María López", type: "agent" }, metadata: { fromState: "open", toState: "in_progress", reason: "assigned_to_team", comment: "Asignado al equipo de mantenimiento" }, context: { source: "web_app" } }
);

periods.push(
  { _id: new ObjectId(), ticketId: ticket1Id, state: "open", from: ticket1CreatedAt, to: addHours(ticket1CreatedAt, 1), isWorkState: true, isClosedState: false, durationSeconds: 3600 },
  { _id: new ObjectId(), ticketId: ticket1Id, state: "in_progress", from: addHours(ticket1CreatedAt, 1), to: null, isWorkState: true, isClosedState: false }
);

// Caso 2: Ticket cerrado (ciclo completo)
const ticket2Id = new ObjectId();
const ticket2CreatedAt = addHours(baseDate, -48);
tickets.push({
  _id: ticket2Id,
  ticketNumber: "TKT-2024-002",
  subject: "Fuga de agua en zonas comunes",
  createdAt: ticket2CreatedAt,
  createdBy: { id: "user_102", name: "Ana García", type: "customer" },
  currentState: "closed",
  lastStateChangeAt: addHours(ticket2CreatedAt, 24),
  stateHistory: { totalTransitions: 4, reopenCount: 0, firstResponseAt: addHours(ticket2CreatedAt, 0.25) },
  currentAssignee: { id: "agent_202", name: "Carlos Ruiz", teamId: "team_plumbing", assignedAt: addHours(ticket2CreatedAt, 2) },
  currentClassifications: [
    { rootId: "servicios", nodeId: "altos-palmas-zonas-comunes", pathIds: ["servicios", "altos-palmas", "altos-palmas-zonas-comunes"], pathLabels: ["Servicios", "Altos de las Palmas", "Zonas Comunes"], depth: 2, assignedAt: ticket2CreatedAt },
    { rootId: "ubicacion", nodeId: "medellin", pathIds: ["ubicacion", "antioquia", "medellin"], pathLabels: ["Ubicación", "Antioquia", "Medellín"], depth: 2, assignedAt: ticket2CreatedAt },
    { rootId: "productos", nodeId: "plomeria", pathIds: ["productos", "infraestructura", "plomeria"], pathLabels: ["Productos", "Infraestructura", "Plomería"], depth: 2, assignedAt: ticket2CreatedAt }
  ],
  metrics: { totalComments: 5, totalAssignments: 1, totalReclassifications: 0, timeInCurrentState: 0, slaStatus: "on_time", slaDeadline: addHours(ticket2CreatedAt, 48) },
  channel: "phone",
  priority: "medium",
  tags: ["plomeria"],
  searchText: "fuga agua zonas comunes altos palmas",
  updatedAt: addHours(ticket2CreatedAt, 24),
  version: 4
});

actions.push(
  { _id: new ObjectId(), ticketId: ticket2Id, type: "ticket_created", occurredAt: ticket2CreatedAt, actor: { id: "system", name: "Sistema", type: "system" }, metadata: { initialState: "open" } },
  { _id: new ObjectId(), ticketId: ticket2Id, type: "state_change", occurredAt: addHours(ticket2CreatedAt, 2), actor: { id: "agent_202", name: "Carlos Ruiz", type: "agent" }, metadata: { fromState: "open", toState: "in_progress" } },
  { _id: new ObjectId(), ticketId: ticket2Id, type: "state_change", occurredAt: addHours(ticket2CreatedAt, 20), actor: { id: "agent_202", name: "Carlos Ruiz", type: "agent" }, metadata: { fromState: "in_progress", toState: "resolved", comment: "Fuga reparada" } },
  { _id: new ObjectId(), ticketId: ticket2Id, type: "state_change", occurredAt: addHours(ticket2CreatedAt, 24), actor: { id: "user_102", name: "Ana García", type: "customer" }, metadata: { fromState: "resolved", toState: "closed", comment: "Confirmado resuelto" } }
);

periods.push(
  { _id: new ObjectId(), ticketId: ticket2Id, state: "open", from: ticket2CreatedAt, to: addHours(ticket2CreatedAt, 2), isWorkState: true, isClosedState: false, durationSeconds: 7200 },
  { _id: new ObjectId(), ticketId: ticket2Id, state: "in_progress", from: addHours(ticket2CreatedAt, 2), to: addHours(ticket2CreatedAt, 20), isWorkState: true, isClosedState: false, durationSeconds: 64800 },
  { _id: new ObjectId(), ticketId: ticket2Id, state: "resolved", from: addHours(ticket2CreatedAt, 20), to: addHours(ticket2CreatedAt, 24), isWorkState: true, isClosedState: false, durationSeconds: 14400 },
  { _id: new ObjectId(), ticketId: ticket2Id, state: "closed", from: addHours(ticket2CreatedAt, 24), to: null, isWorkState: false, isClosedState: true }
);

// Caso 3: Ticket reabierto
const ticket3Id = new ObjectId();
const ticket3CreatedAt = addHours(baseDate, -120);
tickets.push({
  _id: ticket3Id,
  ticketNumber: "TKT-2024-003",
  subject: "Problema eléctrico recurrente Torre 2",
  createdAt: ticket3CreatedAt,
  createdBy: { id: "user_103", name: "Luis Martínez", type: "customer" },
  currentState: "in_progress",
  lastStateChangeAt: addHours(ticket3CreatedAt, 96),
  stateHistory: { totalTransitions: 6, reopenCount: 1, firstResponseAt: addHours(ticket3CreatedAt, 1) },
  currentAssignee: { id: "agent_203", name: "Sofía Vargas", teamId: "team_electrical", assignedAt: addHours(ticket3CreatedAt, 96) },
  currentClassifications: [
    { rootId: "servicios", nodeId: "altos-palmas-torre-2", pathIds: ["servicios", "altos-palmas", "altos-palmas-torre-2"], pathLabels: ["Servicios", "Altos de las Palmas", "Torre 2"], depth: 2, assignedAt: ticket3CreatedAt },
    { rootId: "ubicacion", nodeId: "medellin", pathIds: ["ubicacion", "antioquia", "medellin"], pathLabels: ["Ubicación", "Antioquia", "Medellín"], depth: 2, assignedAt: ticket3CreatedAt },
    { rootId: "productos", nodeId: "electricidad", pathIds: ["productos", "infraestructura", "electricidad"], pathLabels: ["Productos", "Infraestructura", "Electricidad"], depth: 2, assignedAt: ticket3CreatedAt }
  ],
  metrics: { totalComments: 8, totalAssignments: 2, totalReclassifications: 0, timeInCurrentState: 8640, slaStatus: "breached", slaDeadline: addHours(ticket3CreatedAt, 48) },
  channel: "chat",
  priority: "critical",
  tags: ["recurrente", "electricidad"],
  searchText: "problema electrico torre 2 altos palmas",
  updatedAt: addHours(ticket3CreatedAt, 96),
  version: 6
});

actions.push(
  { _id: new ObjectId(), ticketId: ticket3Id, type: "ticket_created", occurredAt: ticket3CreatedAt, actor: { id: "system", name: "Sistema", type: "system" }, metadata: { initialState: "open" } },
  { _id: new ObjectId(), ticketId: ticket3Id, type: "state_change", occurredAt: addHours(ticket3CreatedAt, 3), actor: { id: "agent_203", name: "Sofía Vargas", type: "agent" }, metadata: { fromState: "open", toState: "in_progress" } },
  { _id: new ObjectId(), ticketId: ticket3Id, type: "state_change", occurredAt: addHours(ticket3CreatedAt, 48), actor: { id: "agent_203", name: "Sofía Vargas", type: "agent" }, metadata: { fromState: "in_progress", toState: "resolved" } },
  { _id: new ObjectId(), ticketId: ticket3Id, type: "state_change", occurredAt: addHours(ticket3CreatedAt, 52), actor: { id: "user_103", name: "Luis Martínez", type: "customer" }, metadata: { fromState: "resolved", toState: "closed" } },
  // REAPERTURA
  { _id: new ObjectId(), ticketId: ticket3Id, type: "state_change", occurredAt: addHours(ticket3CreatedAt, 96), actor: { id: "user_103", name: "Luis Martínez", type: "customer" }, metadata: { fromState: "closed", toState: "open", comment: "El problema persiste" } },
  { _id: new ObjectId(), ticketId: ticket3Id, type: "state_change", occurredAt: addHours(ticket3CreatedAt, 97), actor: { id: "agent_203", name: "Sofía Vargas", type: "agent" }, metadata: { fromState: "open", toState: "in_progress", comment: "Investigando causa raíz" } }
);

periods.push(
  { _id: new ObjectId(), ticketId: ticket3Id, state: "open", from: ticket3CreatedAt, to: addHours(ticket3CreatedAt, 3), isWorkState: true, isClosedState: false, durationSeconds: 10800 },
  { _id: new ObjectId(), ticketId: ticket3Id, state: "in_progress", from: addHours(ticket3CreatedAt, 3), to: addHours(ticket3CreatedAt, 48), isWorkState: true, isClosedState: false, durationSeconds: 162000 },
  { _id: new ObjectId(), ticketId: ticket3Id, state: "resolved", from: addHours(ticket3CreatedAt, 48), to: addHours(ticket3CreatedAt, 52), isWorkState: true, isClosedState: false, durationSeconds: 14400 },
  { _id: new ObjectId(), ticketId: ticket3Id, state: "closed", from: addHours(ticket3CreatedAt, 52), to: addHours(ticket3CreatedAt, 96), isWorkState: false, isClosedState: true, durationSeconds: 158400 },
  { _id: new ObjectId(), ticketId: ticket3Id, state: "open", from: addHours(ticket3CreatedAt, 96), to: addHours(ticket3CreatedAt, 97), isWorkState: true, isClosedState: false, durationSeconds: 3600 },
  { _id: new ObjectId(), ticketId: ticket3Id, state: "in_progress", from: addHours(ticket3CreatedAt, 97), to: null, isWorkState: true, isClosedState: false }
);

db.tickets.insertMany(tickets);
print(`✓ ${tickets.length} tickets insertados`);

db.ticket_actions.insertMany(actions);
print(`✓ ${actions.length} acciones insertadas`);

db.ticket_state_periods.insertMany(periods);
print(`✓ ${periods.length} períodos insertados\n`);

// ===================================
// RESUMEN
// ===================================
print("========================================");
print("RESUMEN DE DATOS INSERTADOS");
print("========================================");
print(`Estados:              ${states.length}`);
print(`Raíces clasificación: ${roots.length}`);
print(`Nodos clasificación:  ${nodes.length}`);
print(`Tickets:              ${tickets.length}`);
print(`Acciones:             ${actions.length}`);
print(`Períodos:             ${periods.length}`);
print("========================================\n");

print("✅ Carga completada exitosamente!");
print("\nCasos de ejemplo creados:");
print("1. TKT-2024-001: Ticket en progreso (falla ascensor)");
print("2. TKT-2024-002: Ticket cerrado (ciclo completo)");
print("3. TKT-2024-003: Ticket reabierto (problema recurrente)");
print("\nPróximo paso: Ejecutar scripts/queries.js para probar las consultas");
