# Guía de Contribución

Gracias por tu interés en contribuir al proyecto de Sistema de Tickets Capta.

## Estructura del Proyecto

```
Capta pt2/
├── docs/              # Documentación
├── scripts/
│   ├── setup/        # Scripts de inicialización
│   ├── queries/      # Consultas principales
│   └── utils/        # Utilidades (futuro)
├── examples/          # Ejemplos de uso
└── .github/          # Archivos de GitHub
```

## Cómo Contribuir

### 1. Setup del Entorno

```bash
# Clonar el repositorio
git clone <url>
cd "Capta pt2"

# Levantar Docker
docker-compose up -d

# Esperar 10 segundos e inicializar replica set
sleep 10
docker exec -it capta-mongodb mongosh -u admin -p capta2024 --eval "rs.initiate()"

# Setup completo
sleep 10
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup/01-setup-indexes.js
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/setup/02-seed-data.js
```

### 2. Estándares de Código

#### JavaScript
- Usar **2 espacios** para indentación
- Usar **comillas dobles** (`"`) para strings
- Documentar funciones con **JSDoc**
- Nombrar variables en **camelCase**
- Nombrar constantes en **UPPER_SNAKE_CASE**

**Ejemplo:**
```javascript
/**
 * Descripción breve de la función
 *
 * @param {Object} filters - Filtros a aplicar
 * @returns {Array} Resultados
 */
function myFunction(filters) {
  const MAX_RESULTS = 100;
  const resultados = [];

  // Código aquí

  return resultados;
}
```

#### MongoDB Queries
- Preferir **aggregation pipeline** sobre find() para queries complejas
- Documentar la **semántica** de cada consulta
- Optimizar con **índices apropiados**
- Usar **proyecciones** para limitar campos devueltos

#### Commits
- Mensajes claros y descriptivos
- Formato: `tipo: descripción`
- Tipos: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`

**Ejemplos:**
```
feat: agregar consulta de tickets por prioridad
fix: corregir filtro de clasificaciones jerárquicas
docs: actualizar README con ejemplos
refactor: optimizar query de conteo de cierres
```

### 3. Agregar Nuevas Consultas

Si deseas agregar una nueva consulta:

1. **Crear en `scripts/queries/`**
   ```javascript
   /**
    * SEMÁNTICA: Explicar qué calcula exactamente
    */
   function myNewQuery(filters) {
     // implementación
   }
   ```

2. **Agregar documentación** en `scripts/queries/README.md`

3. **Crear ejemplo** en `examples/`

4. **Probar** con los datos de ejemplo

5. **Commit y PR**

### 4. Agregar Documentación

- Markdown files en `docs/`
- Claridad y concisión
- Incluir ejemplos de código
- Actualizar tabla de contenidos si es necesario

### 5. Testing

Antes de hacer commit, ejecuta:

```bash
# Ejecutar queries principales (debe terminar sin errores)
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" scripts/queries/main.js

# Ejecutar ejemplos
mongosh "mongodb://admin:capta2024@localhost:27017/capta_tickets?authSource=admin" examples/custom-queries.js
```

### 6. Pull Requests

1. Fork del repositorio
2. Crear branch descriptivo: `feat/nueva-consulta` o `fix/bug-filtros`
3. Hacer commits atómicos
4. Actualizar documentación relevante
5. Crear PR con descripción clara:
   - Qué cambia
   - Por qué cambia
   - Cómo probarlo

## Preguntas

Si tienes dudas, abre un issue en GitHub o contacta a:
- Email: aop200301@gmail.com
- LinkedIn: [Alexsandra Ortiz Piamba](https://www.linkedin.com/in/alexsandra-ortiz-piamba-416219243/)

## Código de Conducta

- Ser respetuoso y profesional
- Aceptar críticas constructivas
- Enfocarse en mejorar el proyecto
- Ayudar a otros contribuidores

Gracias por contribuir! 🚀
