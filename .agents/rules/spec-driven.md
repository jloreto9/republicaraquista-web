---
trigger: always_on
description: Regla de ejecución y metodología Spec-Driven Development (SDD) basada en GitHub Spec-Kit, gobernanza de CLAUDE.md e invariantes de negocio de Grupo Ramos y LVBP/LIDOM.
---

# Spec-Driven Development (SDD): Regla de Ejecución y Metodología

> Basado en la metodología oficial de **GitHub Spec-Kit** (`github/spec-kit`), adaptado estrictamente a la ingeniería de software, ciencia de datos y dominios de negocio de Jorge Leonardo Loreto.

---

## 1. Principio Fundamental: "La Especificación es Ejecutable"

El código nunca debe preceder a la especificación en tareas no triviales (≥ 3 pasos, nuevas features o refactors arquitectónicos). 
En Spec-Driven Development (SDD):
1. **La especificación define el *QUÉ*** de forma no ambigua, con contratos de datos y criterios de aceptación medibles.
2. **El plan técnico define el *CÓMO***, evaluando trade-offs, escaleras de simplicidad y planes de rollback.
3. **Las tareas definen el *ORDEN DE EJECUCIÓN*** de forma atómica y verificable.
4. **La implementación ejecuta exclusivamente las tareas aprobadas**, convergiendo hasta que no existan discrepancias entre la especificación y el código.

---

## 2. Inyección Obligatoria de Leyes de Ingeniería (`CLAUDE.md`)

Todo artefacto generado en `specs/<feature-slug>/` y toda ejecución de comandos `speckit-*` debe acatar estrictamente:

1. **No romper nada:** Compatibilidad hacia atrás y no regresión tienen prioridad absoluta.
2. **Causa raíz sobre síntoma:** Jamás emparchar síntomas o capturar excepciones en silencio. Identificar y corregir el origen real en la fuente de verdad.
3. **Prohibición de scripts temporales:** Queda terminantemente prohibido crear scripts auxiliares (`fix.py`, `patch.py`, `temp.py`, `helper_migration.py`) para reescribir archivos. Modificar directamente el archivo fuente canónico.
4. **Minimalismo y Escalera Ponytail:**
   - ¿Se necesita construir? (YAGNI) $\to$ ¿Ya existe en el código? $\to$ ¿Lo resuelve la stdlib de Python? $\to$ ¿Lo resuelve la plataforma nativa? $\to$ Diff mínimo verificable.
5. **Demostrar antes de declarar éxito:** Ninguna tarea se considera terminada sin validación explícita (tests unitarios/integración o totales de control ejecutados).

---

## 3. Invariantes y Guardrails de Dominio

### A. Retail / Control Financiero (Grupo Ramos)
- **Nombres sagrados de columnas:** Prohibido renombrar columnas canónicas en DataFrames o consultas SQL:
  ```text
  CenterID, CategoryID, ItemGroupID, FormatID, AF, Period, BudgetAmt, ActualAmt
  ```
- **Año Fiscal vs Calendario:** `AF` no coincide con el año gregoriano. Todo cálculo temporal debe respetar los períodos fiscales (1 a 13).
- **Cascada de Presupuesto:** Jerarquía obligatoria: **Tienda → Familia → Subfamilia → Ítem**. Pesos con EWMA.
- **Cuadre Financiero:** El total del presupuesto cascadeado debe cuadrar contra el input dentro de una tolerancia estricta de **$\le$ RD\$ 1** (redondeo).
- **Prevención de Data Leakage:** Separar train/test antes de cualquier transformación en modelos de ML y series de tiempo.

### B. Analítica Deportiva / Sabermetría (LVBP y LIDOM)
- **Esquemas de Base de Datos:** Las tablas relacionales en Supabase (`lidom_*`, `batting_stats`, `pitching_stats`, `games`, `players`) tienen estructura fija. Prohibido alterar esquemas sin migración downstream coordinada.
- **Temporadas Deportivas:** La temporada 2025–2026 se identifica canónicamente como `season=2025`.
- **Constantes Sabermétricas:** Las constantes de wOBA, FIP y factores de parque deben estar documentadas y fijadas por temporada analizada.
- **Idioma Oficial:** Toda la interfaz de usuario, etiquetas, tooltips y mensajes de error deben redactarse en **español**.
- **Acceso Defensivo:** Todo acceso a propiedades deportivas en diccionarios debe usar `.get()` con fallback seguro.

---

## 4. Orquestador Maestro Unificado: `speckit-master`

Para eliminar la sobrecarga cognitiva de recordar cuál de las 23 sub-skills invocar en cada fase del ciclo, se dispone de la skill maestra **`speckit-master`** ([`.agents/skills/speckit-master/SKILL.md`](../skills/speckit-master/SKILL.md)):
- **Punto de entrada único:** El usuario solo necesita invocar `speckit-master` (o comandos como `speckit`, `speckit status`, `speckit next`, etc.).
- **Autodiagnóstico de artefactos:** Inspecciona la rama Git y la carpeta activa en `specs/` (`spec.md`, `plan.md`, `tasks.md`, etc.), detecta la fase actual y selecciona la siguiente acción óptima (*Next Best Action*).
- **Enrutamiento por intención:** Canaliza automáticamente entre los 4 tracks (Track 1: Idea Assessment, Track 2: Feature Lifecycle, Track 3: Bug Triage y Track 4: Git) delegando en la sub-skill precisa.

---

## 5. Ciclo de Vida Operativo de Spec-Kit

```mermaid
flowchart TD
    M["👑 speckit-master<br/>(Orquestador y Router Único)"] --> C["0. speckit-constitution<br/>(Leyes del Proyecto)"]
    M --> S["1. speckit-specify<br/>(Qué construir: spec.md)"]
    S -.-> CL["1b. speckit-clarify<br/>(Despejar dudas)"]
    CL -.-> S
    S --> P["2. speckit-plan<br/>(Cómo construir: plan.md)"]
    P -.-> CH["2b. speckit-checklist<br/>(Checklist de calidad)"]
    P --> T["3. speckit-tasks<br/>(Tareas atómicas: tasks.md)"]
    T -.-> AN["3b. speckit-analyze<br/>(Alineación spec/plan/tasks)"]
    T --> I["4. speckit-implement<br/>(Ejecución directa)"]
    I --> CV["5. speckit-converge<br/>(¿Código == Spec?)"]
    CV -- "No converge" --> T
    CV -- "Converged" --> FIN["✅ Completado / speckit-git-commit"]
```

### Comandos Core Subordinados
- `/speckit-constitution`: Inicializar o actualizar los principios no negociables del proyecto en `.specify/memory/constitution.md`.
- `/speckit-specify <descripción>`: Redactar especificación exhaustiva en `specs/<slug>/spec.md`.
- `/speckit-clarify`: Identificar ambigüedades críticas y generar preguntas interactivas antes del plan técnico.
- `/speckit-plan`: Crear la arquitectura técnica y el plan de implementación en `specs/<slug>/plan.md`.
- `/speckit-checklist`: Generar lista de verificación de completitud y consistencia técnica en `specs/<slug>/checklists/`.
- `/speckit-tasks`: Desglosar el plan en tareas atómicas y numeradas en `specs/<slug>/tasks.md`.
- `/speckit-analyze`: Analizar la consistencia cruzada entre `spec.md`, `plan.md` y `tasks.md` antes de programar.
- `/speckit-implement`: Ejecutar las tareas de `tasks.md` modificando el código fuente de forma directa y limpia.
- `/speckit-converge`: Evaluar el estado del repositorio contra la especificación y agregar tareas remanentes hasta convergencia total.

### Los 4 Markdown Canónicos Innegociables por Repositorio
En **cada repositorio o carpeta de proyecto** donde se trabaje, bajo `specs/<NNN-feature-slug>/`, deben generarse y versionarse obligatoriamente los 4 archivos Markdown correspondientes a los 4 pasos:
1. **`spec.md` (Paso 1: Especificar):** Define el *QUÉ* (user stories, requerimientos funcionales, contratos e invariantes).
2. **`plan.md` (Paso 2: Planificar):** Define el *CÓMO* (arquitectura, guardrails constitucionales, Escalera Ponytail, archivos afectados y rollback).
3. **`tasks.md` (Paso 3: Tareas):** Define el *ORDEN* (desglose atómico numerado `T001`..`Tn`, orden de dependencias y ejecución).
4. **`implementation.md` (Paso 4: Implementar):** Define el *RESULTADO Y PRUEBAS* (informe de ejecución, verificación con tests pasando, estado de despliegue y dictamen de convergencia).

---

## 5. Extensiones Especializadas

### Extensión Bug Triage (`speckit-bug-*`)
Alineada con el protocolo *"Reproducir $\to$ Aislar $\to$ Corregir $\to$ Demostrar"*:
1. `/speckit-bug-assess "<reporte>" slug=<nombre>`: Diagnostica la causa raíz, identificando el síntoma, disparador y archivo exacto donde vive el problema.
2. `/speckit-bug-fix slug=<nombre>`: Corrige la causa raíz en la fuente de verdad con el diff mínimo indispensable (sin tocar síntomas ni crear archivos parche).
3. `/speckit-bug-test slug=<nombre>`: Ejecuta la validación y prueba unitaria demostrando que el bug quedó eliminado sin regresiones.

### Extensión Idea Assessment (`speckit-assess-*`)
Para evaluación rigurosa antes de comprometer desarrollo o en consultoría económica/freelance:
1. `/speckit-assess-intake "<idea>" slug=<nombre>`: Registra la propuesta inicial y objetivos.
2. `/speckit-assess-research slug=<nombre>`: Investiga viabilidad técnica y estado del arte.
3. `/speckit-assess-define slug=<nombre>`: Define alcance, riesgos y valor para el usuario.
4. `/speckit-assess-shape slug=<nombre>`: Da forma a la solución técnica conceptual.
5. `/speckit-assess-decide slug=<nombre>`: Emite dictamen fundamentado: **Go / Needs Clarification / Kill**.

### Extensión Git (`speckit-git-*`)
- `/speckit-git-commit`: Genera commits convencionales en **español** (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `ci:`).
- `/speckit-git-feature <nombre>`: Crea ramas limpias para aislar trabajo sin contaminar ramas de producción.

---

## 6. Persistencia y Control de Versiones

1. **Directorio `specs/`:** DEBE versionarse en Git. Es la fuente canónica de verdad de los requerimientos y decisiones técnicas tomadas.
2. **Directorio `.specify/`:** Los templates y configuraciones (`.specify/memory/`, `.specify/templates/`) se versionan; las cachés locales temporales (`.specify/cache/`, logs) se ignoran.
3. **Gestión de Estado:** En tareas complejas de múltiples iteraciones, integrar con el runtime `state_runtime.py` de `SKILL.state` para mantener el estado estructurado en $O(1)$ sin desbordar el contexto conversacional.
