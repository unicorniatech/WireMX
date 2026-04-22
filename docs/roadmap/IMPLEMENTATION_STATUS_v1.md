# IMPLEMENTATION_STATUS_v1

## Estado actual del proyecto

WireMX se encuentra en fase de **foundation layer implemented but not yet runtime-validated**.

CASCADE ya implementó:

- monorepo base
- workspace config
- shared types canónicos
- Prisma schema de la capa de verdad
- component graph package
- scoring engine
- verification engine
- compatibility engine skeleton
- source connector abstraction + stubs
- freshness checker worker
- supplier sync worker skeleton
- CAD sync worker skeleton
- debug endpoints REST
- env/config/logging base

---

## Lo que ya existe técnicamente

### Infraestructura
- pnpm workspace
- TypeScript base config
- ESLint config
- env example/config package

### Packages
- `shared-types`
- `component-graph`
- `scoring-engine`
- `config`

### Services
- `part-resolver`
- `verification-engine`
- `compatibility-engine`
- `source-connectors`

### Workers
- `freshness-checker`
- `supplier-sync`
- `cad-sync`

### Data layer
- Prisma schema con tablas requeridas por el canon

---

## Lo que todavía NO está validado

Todavía falta confirmar ejecución real de:

- instalación de dependencias
- generación de Prisma client
- migración inicial
- arranque del servicio principal
- respuesta real de endpoints
- persistencia en base de datos
- flujo end-to-end con seed data

---

## Siguiente milestone oficial

### Milestone: Runtime Validation Pass

Objetivo:

Validar que la foundation phase ya implementada realmente corre en local y cumple el flujo mínimo del sistema.

Debe incluir:

1. `pnpm install`
2. `prisma generate`
3. migración inicial
4. seed mínima
5. arranque del servicio
6. prueba de endpoints debug
7. validación de logs y estados de verificación

---

## Definition of Done para este milestone

Este milestone se considera completo cuando:

- el repo instala sin errores bloqueantes
- Prisma genera cliente correctamente
- existe al menos una migración inicial aplicada
- existen datos seed mínimos para pruebas
- el servicio `part-resolver` arranca
- responde `GET /health`
- responde `GET /components/search?q=...`
- responde `POST /verify-offer`
- responde `GET /compatibility/check`
- queda documentado cualquier error o ajuste requerido

---

## Riesgos actuales

- diferencias entre canon y código real
- imports o módulos no resueltos antes de instalación
- desajustes en Prisma schema
- falta de seed data
- stubs aún no sustituidos por conectores reales
- workers aún en modo skeleton/log-only

---

## Regla operativa

Hasta completar Runtime Validation Pass:

- no meter conectores reales todavía
- no meter UI importante todavía
- no rediseñar arquitectura otra vez
- no expandir alcance del dominio

Primero: validar que la base corre.
Después: endurecer.
Después: conectar fuentes reales.