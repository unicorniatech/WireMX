# STACK_ALIGNMENT_DECISION_v1

## Estado

WireMX ya cuenta con una implementación base inicial realizada por CASCADE en un stack TypeScript/Node.js con Prisma, PostgreSQL-compatible schema, servicios modulares y endpoints REST de depuración.

TRAYCER produjo una arquitectura canónica fuerte para el Part Search & Verification Engine, pero asumió un stack Python/FastAPI/Redis que no coincide con la implementación real ya iniciada en el repositorio.

Este documento fija la decisión oficial de alineación para evitar bifurcación arquitectónica.

---

## Decisión canónica

A partir de este momento, el stack oficial de WireMX para el núcleo del sistema será:

- **Lenguaje:** TypeScript
- **Runtime:** Node.js
- **Base de datos:** PostgreSQL / Supabase-compatible
- **ORM:** Prisma
- **API inicial:** REST
- **Arquitectura:** monorepo modular con servicios, packages y workers
- **LLM:** orquestado aparte, nunca como fuente de verdad
- **Cache/queue:** diferido a fase posterior, salvo necesidad operativa inmediata

---

## Qué sí adoptamos de TRAYCER

Se adopta de forma canónica el diseño conceptual y lógico de TRAYCER en estas áreas:

- trust-first architecture
- anti-hallucination rules
- source tiering
- verification pipeline
- deterministic compatibility engine
- confidence scoring
- freshness / staleness model
- connector abstraction
- BOM generation based on verified truth
- es-MX explanation layer subordinated to structured evidence

---

## Qué se adapta de TRAYCER

Se adaptan, pero no se toman literalmente, los siguientes puntos:

- `FastAPI` → se reemplaza por servicios Node.js / REST
- `Python services` → se reemplazan por packages/services TypeScript
- `Redis required` → se pospone como decisión de infraestructura posterior
- `Scrapy/Python path assumptions` → descartadas como canon técnico
- nombres exactos de tablas o servicios → sujetos al canon actual del repo y Prisma schema real

---

## Qué queda oficialmente descartado como canon técnico inmediato

No se considera canon técnico actual:

- migrar el core a Python solo porque TRAYCER lo asumió
- introducir FastAPI como stack principal
- reestructurar el repo entero para igualar la propuesta textual de TRAYCER
- agregar Redis antes de validar el flujo mínimo end-to-end

---

## Regla de alineación

Cuando exista conflicto entre:

1. el documento canónico del motor
2. la arquitectura conceptual de TRAYCER
3. la implementación real de CASCADE

se aplicará esta jerarquía:

1. **Canon del producto**
2. **Realidad implementada en el repo**
3. **Planes o suposiciones no implementadas**

---

## Implicación práctica

El repositorio debe evolucionar siguiendo esta política:

- preservar la base ya construida por CASCADE
- reforzarla con decisiones canónicas explícitas
- incorporar los mejores conceptos de TRAYCER sin romper el stack actual
- evitar reescrituras prematuras por diferencias de estilo o lenguaje

---

## Resultado esperado

WireMX continuará como una plataforma trust-first orientada a:

- resolución de partes verificadas
- links reales y recientes
- compatibilidad determinista
- BOM estructurada
- futura capa es-MX para explicación clara al usuario

sin abandonar el stack TypeScript/Node ya iniciado.