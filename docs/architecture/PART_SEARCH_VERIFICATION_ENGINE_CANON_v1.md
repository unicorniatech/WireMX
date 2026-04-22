# Part Search & Verification Engine — Canon v1.0

## 1. Propósito

Construir un motor confiable que permita a la plataforma convertir una necesidad expresada en lenguaje natural en una selección de componentes, enlaces de compra verificados, equivalencias, referencias CAD y evidencia técnica reciente **sin alucinaciones**.

El motor no debe “inventar”:

- partes
- SKU
- URLs
- precios
- stock
- compatibilidades
- instrucciones técnicas críticas

Su función es entregar una **verdad operativa verificable** que luego el LLM pueda explicar en es-MX.

---

# 2. Principios no negociables

### La evidencia manda

Ninguna pieza se muestra como “comprable” sin fuente verificable.

### El LLM no elige la verdad

El LLM interpreta, resume y explica; el motor estructurado resuelve.

### Toda recomendación debe llevar frescura

Cada oferta, URL o disponibilidad debe registrar fecha/hora de última verificación.

### Compatibilidad crítica = reglas deterministas

Voltaje, corriente, interfaces, encapsulado, temperatura, potencia y requerimientos de drivers no se resuelven solo con embeddings.

### Separar claramente tipos de verdad

No es lo mismo una fuente comercial que una fuente CAD o una fuente comunitaria.

### Mostrar confianza explícita al usuario

Cada resultado debe incluir:

- score
- origen
- estado de verificación

---

# 3. Objetivos del motor

El motor debe resolver:

- qué componente exacto conviene
- dónde comprarlo
- con qué confianza
- qué alternativas existen
- si es compatible con el resto del sistema
- si existe referencia CAD/3D útil
- si existe evidencia documental para ensamblaje
- si el dato es reciente

---

# 4. Tipos de fuente

## 4.1 Fuente comercial

Usada para:

- precio
- moneda
- proveedor
- disponibilidad
- URL de compra
- fabricante
- MPN
- tiempos estimados

Ejemplos iniciales:

- DigiKey
- Mouser
- Mercado Libre

---

## 4.2 Fuente técnica CAD

Usada para:

- símbolo
- footprint
- 3D model
- paquete
- metadatos de integración en EDA

Ejemplos iniciales:

- SnapMagic
- Ultra Librarian

---

## 4.3 Fuente comunitaria/mecánica

Usada para:

- cajas
- soportes
- brackets
- adaptadores
- montajes imprimibles
- referencias STL/OBJ/STEP comunitarias

Ejemplo inicial:

- Thingiverse

---

## 4.4 Fuente documental

Usada para:

- datasheets
- pinouts
- guías oficiales
- application notes
- wiring notes
- seguridad

---

# 5. Arquitectura general

## 5.1 Query Understanding Layer

Recibe entrada natural del usuario y extrae:

- intención
- tipo de proyecto
- restricciones
- presupuesto
- región
- nivel técnico
- componentes ya existentes
- restricciones físicas

Ejemplo:
