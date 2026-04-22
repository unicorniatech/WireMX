# NEXT_EXECUTION_PHASE_v1

## Nombre de fase

Runtime Validation Pass

---

## Objetivo

Validar operativamente la base ya construida por CASCADE antes de expandir el sistema.

---

## Orden obligatorio

### Paso 1 — instalación
- correr `pnpm install`

### Paso 2 — Prisma
- correr `prisma generate`
- validar que el cliente Prisma se genere correctamente

### Paso 3 — migración inicial
- crear y aplicar la primera migración

### Paso 4 — seed mínima
insertar seed mínima para probar:

- al menos 2 manufacturers
- al menos 3 components
- al menos 2 supplier_offers
- al menos 2 compatibility_rules

### Paso 5 — arranque local
- levantar el servicio `part-resolver`

### Paso 6 — validación de endpoints
probar como mínimo:

- `GET /health`
- `GET /components/search?q=esp32`
- `GET /components/:id`
- `GET /offers/:componentId`
- `POST /verify-offer`
- `GET /compatibility/check`

### Paso 7 — registrar hallazgos
documentar:

- qué funcionó
- qué falló
- qué imports o schemas hubo que corregir
- qué gaps siguen abiertos

---

## Restricciones

Durante esta fase NO se debe:

- integrar APIs reales todavía
- agregar frontend complejo
- cambiar el stack
- reescribir módulos ya existentes por gusto
- introducir infraestructura extra no indispensable

---

## Resultado esperado

Al final de esta fase debe existir evidencia de que:

- el foundation layer compila
- corre localmente
- persiste datos
- responde endpoints
- produce resultados estructurados
- está listo para pasar a integración real de fuentes

---

## Entregables esperados de CASCADE

1. proyecto instalable
2. migración inicial aplicada
3. seed mínima funcional
4. endpoints respondiendo
5. lista de fixes realizados
6. lista de blockers restantes
7. recomendación de siguiente fase