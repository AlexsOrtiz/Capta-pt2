# 🚀 Cómo Ejecutar la Prueba Técnica

## Guía Paso a Paso - 5 Minutos

---

## ✅ Prerequisitos

Asegúrate de tener instalado:
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (versión 4.0+)
- [MongoDB Shell (mongosh)](https://www.mongodb.com/docs/mongodb-shell/install/)

**Verificación rápida:**
```bash
docker --version        # Debe mostrar "Docker version 20.x.x" o superior
mongosh --version       # Debe mostrar "mongosh 1.x.x" o superior
```

---

## 📝 Pasos de Ejecución

### Paso 1: Abrir terminal en el directorio del proyecto

```bash
cd "/Users/alexsandraortiz/Desktop/Capta pt2"
```

---

### Paso 2: Levantar MongoDB con Docker

```bash
docker-compose up -d
```

**Verificación:**
```bash
docker ps
```

Deberías ver dos contenedores corriendo:
- `capta-mongodb` (puerto 27017)
- `capta-mongo-express` (puerto 8081)

**Espera 10 segundos** para que MongoDB termine de inicializar.

---

### Paso 3: Inicializar Replica Set

Esto es necesario para que MongoDB soporte transacciones:

```bash
docker exec -it capta-mongodb mongosh -u admin -p capta2024 --eval "rs.initiate()"
```

**Salida esperada:**
```json
{ "ok": 1 }
```

**Espera otros 10 segundos** para que el replica set se configure.

---

### Paso 4: Crear Índices

```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup-indexes.js
```

**Salida esperada:**
```
========================================
CAPTA - Setup de Índices
========================================

Creando índices para 'tickets'...
✓ idx_state_date
✓ idx_classification_state
✓ idx_fulltext
✓ idx_assignee
✓ idx_ticket_number (unique)

[... más índices ...]

TOTAL: 19 índices
========================================

✅ Setup completado exitosamente!
```

---

### Paso 5: Cargar Datos de Ejemplo

```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/seed-data.js
```

**Salida esperada:**
```
========================================
CAPTA - Carga de Datos de Ejemplo
========================================

Limpiando colecciones...
✓ Colecciones limpiadas

Insertando catálogo de estados...
✓ 7 estados insertados

[...]

✓ 3 tickets insertados
✓ 11 acciones insertadas
✓ 11 períodos insertados

✅ Carga completada exitosamente!
```

---

### Paso 6: Ejecutar Consultas ⭐

Este es el paso principal - ejecuta las 5 consultas requeridas:

```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/queries.js
```

**Salida esperada:**

Verás un output detallado que incluye:

```
╔════════════════════════════════════════════════════════════╗
║           CAPTA - CASOS DE PRUEBA DE CONSULTAS            ║
╚════════════════════════════════════════════════════════════╝

┌─────────────────────────────────────────────────────────────┐
│ CASO 1: Consulta con rango de fechas completo              │
└─────────────────────────────────────────────────────────────┘

========================================
EJECUTANDO TODAS LAS CONSULTAS
========================================

Filtros aplicados:
{
  startDate: 2024-01-01T00:00:00.000Z,
  endDate: 2024-02-01T00:00:00.000Z,
  state: null,
  classifications: []
}

--- QUERY 1: Lista de casos ---
Total de casos encontrados: 3

Primeros 5 casos:
  1. TKT-2024-001: Falla en ascensor Torre 1 [in_progress]
  2. TKT-2024-002: Fuga de agua en zonas comunes [closed]
  3. TKT-2024-003: Problema eléctrico recurrente Torre 2 [in_progress]

--- QUERY 2, 3, 4: Métricas ---
  Reaperturas: 1
  Ingresos:    3
  Cierres:     2

--- QUERY 5: Lista de acciones ---
Total de acciones encontradas: 11

[... más casos de prueba ...]

╔════════════════════════════════════════════════════════════╗
║              ✅ TODAS LAS CONSULTAS EJECUTADAS             ║
╚════════════════════════════════════════════════════════════╝

📖 Funciones disponibles para uso personalizado:
   - listCases(filters)
   - countReopenings(filters)
   - countIngresos(filters)
   - countCierres(filters)
   - listActions(filters)
   - runAllQueries(filters)
```

---

## 🎨 Paso 7 (Opcional): Explorar con UI Web

Abre tu navegador en: **http://localhost:8081**

**Credenciales:**
- Usuario: `admin`
- Contraseña: `capta2024`

Navega a la base de datos `capta_tickets` y explora las colecciones visualmente.

---

## 🔧 Comandos Útiles

### Ver logs de MongoDB
```bash
docker logs -f capta-mongodb
```

### Conectarse a MongoDB directamente
```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin"
```

Una vez conectado, puedes ejecutar queries manualmente:
```javascript
// Contar todos los tickets
db.tickets.countDocuments()

// Ver un ticket completo
db.tickets.findOne()

// Ver timeline de acciones de un ticket
db.ticket_actions.find({ ticketId: ObjectId("...") }).sort({ occurredAt: 1 })
```

### Detener todo
```bash
docker-compose down
```

### Reiniciar desde cero
```bash
docker-compose down -v
docker-compose up -d
sleep 10
docker exec -it capta-mongodb mongosh -u admin -p capta2024 --eval "rs.initiate()"
sleep 10
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup-indexes.js
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/seed-data.js
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/queries.js
```

---

## 🎯 Ejecutar Consultas Personalizadas

Puedes ejecutar consultas personalizadas creando un archivo JavaScript:

**Ejemplo: `mi_consulta.js`**
```javascript
// Cargar las funciones
load("scripts/queries.js");

// Definir filtros personalizados
const misFilters = {
  startDate: ISODate("2024-01-10T00:00:00Z"),
  endDate: ISODate("2024-01-31T00:00:00Z"),
  state: "closed",
  classifications: [
    { rootId: "servicios", nodeId: "altos-palmas-torre-1" },
    { rootId: "ubicacion", nodeId: "medellin" }
  ]
};

// Ejecutar
const resultado = runAllQueries(misFilters);
print(`\nEncontré ${resultado.cases.length} casos`);
```

**Ejecutar:**
```bash
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" mi_consulta.js
```

---

## ❓ Troubleshooting

### Error: "Connection refused"
**Causa:** MongoDB no está corriendo
**Solución:**
```bash
docker-compose up -d
# Esperar 10 segundos
docker ps  # Verificar que esté corriendo
```

### Error: "Transaction numbers are only allowed on a replica set member"
**Causa:** El replica set no está inicializado
**Solución:**
```bash
docker exec -it capta-mongodb mongosh -u admin -p capta2024 --eval "rs.initiate()"
# Esperar 10 segundos
```

### Error: "Authentication failed"
**Causa:** Credenciales incorrectas
**Solución:** Verificar que estás usando:
- Usuario: `admin`
- Contraseña: `capta2024`

### Los scripts no se encuentran
**Causa:** Estás en el directorio incorrecto
**Solución:**
```bash
pwd  # Verificar directorio actual
cd "/Users/alexsandraortiz/Desktop/Capta pt2"
```

---

## 📚 Documentación Adicional

- **[README.md](README.md)** - Documento principal completo (50,000 palabras)
- **[QUICKSTART.md](QUICKSTART.md)** - Guía rápida alternativa
- **[ARQUITECTURA.md](ARQUITECTURA.md)** - Diagramas visuales de la arquitectura
- **[RESUMEN_EJECUTIVO.md](RESUMEN_EJECUTIVO.md)** - Resumen de 1 página
- **[VALIDACION_REQUISITOS.md](VALIDACION_REQUISITOS.md)** - Checklist de cumplimiento

---

## 🎉 ¡Listo!

Una vez completados todos los pasos, tendrás:

✅ MongoDB corriendo con datos de ejemplo
✅ 19 índices optimizados creados
✅ 5 consultas requeridas ejecutadas
✅ 3 tickets de ejemplo (normal, cerrado, reabierto)
✅ UI web disponible en http://localhost:8081

**Tiempo total de setup:** ~5 minutos

---

**¿Problemas?** Revisa la sección de Troubleshooting o consulta [QUICKSTART.md](QUICKSTART.md)

**¿Preguntas sobre la arquitectura?** Lee [README.md](README.md) sección por sección
