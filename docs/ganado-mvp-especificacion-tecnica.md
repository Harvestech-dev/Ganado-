# GANADO$ — Documento de Especificación Técnica y Funcional (MVP v1.0)

**Versión:** 1.0  
**Fecha:** Diciembre 2026  
**Proyecto:** GANADO$ — Sistema de Inteligencia Económica Ganadera  
**Destinatario:** Equipo de Desarrollo (Engineering & Product)

---

## 1. Visión General del Producto y Objetivos

### 1.1 Contexto y Propósito
**GANADO$** es una plataforma de inteligencia económica y productiva para el sector ganadero (con foco inicial en feedlots y engorde a corral). A diferencia de las herramientas tradicionales de pesaje o software de gestión operativa que solo registran kilos o tareas de manejo, GANADO$ transforma los datos de crecimiento físico y costo de ración en **decisiones financieras en tiempo real**.

El objetivo primario del sistema es responder tres preguntas estratégicas para el productor:
1. ¿Cuántos kilos reales está ganando cada animal y cuál es su Ganancia Diaria Promedio (GDP)?
2. ¿Cuánto costó producir cada kilo ganado considerando la ración y los costos operativos?
3. ¿Cuál es la ventana óptima de venta (margen económico máximo) al cruzar la masa corporal con las cotizaciones del mercado en vivo?

### 1.2 Estrategia del MVP v1.0
Para acelerar el tiempo de salida al mercado y validar la hipótesis comercial sin depender inicialmente de integraciones de hardware complejas, el **MVP v1.0** se centrará en:
* **Digitalización de manga ("Modo Planilla Rápida"):** Reemplazar la planilla de papel con una interfaz táctil ultra-agilizada, accesible en smartphones/tablets en condiciones extremas de campo.
* **Procesamiento productivo y alertas:** Medición de GDP real vs. esperada y detección automática de animales improductivos.
* **Motor económico y simulador:** Asignación de costos de alimentación y cruce con cotizaciones de mercado en tiempo real (*De Campo a Campo*) para simular márgenes de venta.
* **Arquitectura extensible (Offline-First & Hardware-Ready):** Estructura preparada para incorporar la ingesta automática desde balanzas electrónicas (archivos CSV/XML o conexión serie) y cámaras de visión artificial en etapas posteriores.

---

## 2. Requerimientos Funcionales del MVP

### 2.1 Módulo 1: Modo Manga / Planilla Rápida (Carga en Campo)
Dado que el operador trabaja en mangas con presencia de polvo, barro, guantes y luz solar directa:
* **Interfaz táctil de alta visibilidad:** Tipografías grandes, botones de alto contraste y keypad numérico gigante para el ingreso de kilos.
* **Flujo de ingreso en un toque:**
  1. Identificación rápida del animal (caravana visual / número de orejera).
  2. Ingreso del peso actual en kg.
  3. Confirmación táctil con respuesta visual inmediata (feedback verde/alerta).
  4. **Auto-avance:** El sistema registra la pesada y salta automáticamente a la siguiente caravana en fila.
* **Soporte Offline-First:** Los registros se guardan en el almacenamiento local del dispositivo (IndexedDB / LocalStorage) y se sincronizan automáticamente al recuperar señal celular/Wi-Fi.
* **Ficha rápida de manga:** Visualización contextual del peso anterior, días desde la última pesada, peso esperado y variación de kilos durante la carga.

### 2.2 Módulo 2: Gestión de Rodeo y Fichas Individuales
* **Registro de Animales:** Caravana visual (obligatorio), caravana RFID / electrónica (opcional/preparado), sexo, raza, fecha de ingreso, peso inicial y lote asignado.
* **Historial de Pesadas:** Registro inmutable de cada pesada conteniendo fecha, hora, peso en kg, origen del dato (*Carga Manual MVP*, *Importación CSV Balanza*, *Cámaras IA*), usuario operador y estado de validación.
* **Gestión de Lotes:** Agrupación y transferencia de animales entre corrales/lotes de engorde.

### 2.3 Módulo 3: Engine de Análisis Productivo (GDP & Alertas)
* **Cálculo de Ganancia Diaria Promedio (GDP):**
  $$\text{GDP} = \frac{\text{Peso Actual} - \text{Peso Anterior}}{\text{Días transcurridos entre pesadas}}$$
* **Indicadores y Alertas de Desvío:**
  * Categorización automática según GDP alcanzada respecto al objetivo del lote (ej. rango 0.500 kg/día a 1.000 kg/día):
    * **Excelente / Óptimo:** GDP $\ge 0.900$ kg/día.
    * **Aceptable:** $0.700\text{ kg/día} \le \text{GDP} < 0.900\text{ kg/día}$.
    * **Alerta:** $0.500\text{ kg/día} \le \text{GDP} < 0.700\text{ kg/día}$.
    * **Crítico / Descarte:** GDP $< 0.500$ kg/día (animales que consumen ración sin convertir kilos eficientemente).

### 2.4 Módulo 4: Gestión de Costos y Alimentación
* **Registro de Costo de Dieta:** Definición del costo diario por animal o costo por kg de ración distribuida en el lote.
* **Cálculo de Costo por Kilo Producido:**
  $$\text{Costo por Kilo Ganado} = \frac{\text{Costo Total de Alimentación y Sanidad Acumulado}}{\text{Kilos Ganados Totales}}$$

### 2.5 Módulo 5: Dashboard e Inteligencia Económica
* **Métricas Principales (KPIs):** Total de animales activos, peso promedio del rodeo, GDP promedio global, kilos totales ganados y cantidad de animales en estado de alerta.
* **Simulador de Punto Óptimo de Venta:**
  * Ingesta de referencia de cotizaciones de mercado por kilo vivo (integrado conceptualmente con *De Campo a Campo* por categoría: ternero, novillito, vaquillona).
  * Comparativa de escenario: **Vender Hoy** vs. **Mantener 15 Días** vs. **Mantener 30 Días**.
  * Proyección del valor bruto del animal, costo proyectado de ración y **margen neto proyectado**.

---

## 3. Modelo de Datos y Entidades Principales

El modelo debe implementarse con arquitectura **Multi-tenant (Multiestablecimiento)** desde la base de datos:

```
+-------------------+       +-------------------+       +-------------------+
|   Establecimiento |1     *|       Lote        |1     *|      Animal       |
|-------------------|-------|-------------------|-------|-------------------|
| id (PK)           |       | id (PK)           |       | id (PK)           |
| nombre            |       | establecimiento_id|       | establecimiento_id|
| ubicacion         |       | nombre            |       | lote_id (FK)      |
| fecha_creacion    |       | objetivo_gdp      |       | caravana_visual   |
+-------------------+       +-------------------+       | rfid_code (opt)   |
                                                        | sexo / raza       |
                                                        | fecha_ingreso     |
                                                        | peso_inicial      |
                                                        +-------------------+
                                                                  | 1
                                                                  |
                                                                  | *
                                                        +-------------------+
                                                        |      Pesada       |
                                                        |-------------------|
                                                        | id (PK)           |
                                                        | animal_id (FK)    |
                                                        | fecha_pesada      |
                                                        | peso_kg           |
                                                        | origen_pesada     |
                                                        | operador_id       |
                                                        +-------------------+
```

### Entidades Adicionales:
* **Dieta_Costo:** `id`, `lote_id`, `fecha_desde`, `costo_diario_por_animal`.
* **Cotizacion_Mercado:** `id`, `categoria`, `peso_min`, `peso_max`, `precio_kilo_vivo`, `fuente` (De Campo a Campo), `fecha_actualizacion`.

---

## 4. Stack Tecnológico Propuesto

### 4.1 Frontend & PWA Mobile (Interfaz de Manga y Dashboard)
* **Framework:** **React 18+ / Next.js 14+ (App Router)** o **Vite + React (TypeScript)**.
* **Styling & UI:** **Tailwind CSS** (para diseño utilitario responsivo, botones gigantes táctiles y componentes de alto contraste).
* **Gestión de Estado & Cache Offline:** **TanStack Query (React Query)** + **Dexie.js (IndexedDB wrapper)** para sincronización de datos sin conexión.
* **Iconografía & Gráficos:** **Lucide React** + **Recharts / Chart.js** para curvas de evolución de peso y distribuciones.

### 4.2 Backend & APIs
* **Runtime / Framework:** **Node.js (TypeScript)** con **NestJS** o **Fastify** (arquitectura limpia, orientada a microservicios/módulos).
* **Alternativa para Data Science / Visión Futura:** **Python (FastAPI)** como backend de analítica y gateway de modelos ML.
* **ORM:** **Prisma ORM** o **Drizzle ORM** (para type-safety estricto sobre PostgreSQL).

### 4.3 Base de Datos e Infraestructura Cloud
* **Base de Datos Relacional:** **PostgreSQL 16+** (gestión de transacciones, multi-tenancy, índices de búsqueda rápida por caravana).
* **Caché & Sincronización:** **Redis** (para almacenamiento de cotizaciones de mercado en tiempo real y sesiones).
* **Hosting / Deploy:** **Vercel / Render / AWS ECS** + **Supabase / Neon DB** para la base de datos PostgreSQL administrada.

### 4.4 Evolución Futura: Hardware & Visión Artificial (Roadmap v2.0+)
* **Integración con Balanzas (Hook, Tru-Test, Gallagher):**
  * Parser backend para archivos **CSV, XML y XLSX** exportados por balanzas o apps móviles (ej. Hook H1).
  * Microservicio local (Gateway Python/Node) en mini-PC o dispositivo móvil para escucha de puertos serie **RS-232 / USB / Bluetooth SPP**.
* **Integración con Cámaras RGB (Visión Artificial en Manga):**
  * Hardware Edge: **Mini PC industrial / NVIDIA Jetson Orin Nano** instalada en la estructura de la manga.
  * Pipeline de IA: **Python (OpenCV + PyTorch / YOLOv8)** para detección de silueta del animal en vista superior y lateral, estimación de volumen corporal e inferencia de peso.

---

## 5. Plan de Desarrollo (Hoja de Ruta de 8 Semanas)

```
[Semana 1-2] Arquitectura Base & UI Modo Manga (PWA Offline)
[Semana 3-4] Modulo de Rodeo, Historial de Pesadas & Cálculo GDP
[Semana 5-6] Modulo Económico, Costos Ración & Cotizaciones Mercado
[Semana 7-8] Dashboard de Decisiones, Importador CSV Balanzas & Piloto 30 Terneros
```

* **Semanas 1-2:** Configuración de repositorio TypeScript, base de datos PostgreSQL, ABM de Establecimientos/Lotes/Animales y construcción del frontend táctil de manga con soporte offline.
* **Semanas 3-4:** Registro de pesadas, cálculo de GDP en tiempo real, alertas de animales improductivos y vista de ficha individual.
* **Semanas 5-6:** Carga de estructuras de costos de ración, ingesta/scraping de cotizaciones de *De Campo a Campo*, y desarrollo del simulador de escenarios de venta (Vender hoy vs. +15d vs. +30d).
* **Semanas 7-8:** Tablero de control ejecutivo, desarrollo del módulo importador de planillas CSV/Excel para Balanzas Hook, pruebas de usabilidad y despliegue del piloto con 30 terneros.

---

## 6. Preguntas Clave para el Equipo de Desarrollo y Cliente

Para cerrar los detalles de implementación antes del sprint inicial, se requiere definir:
1. **Dispositivos en manga:** ¿El operador utilizará teléfonos Android/iOS personales o tablets rugerizadas del establecimiento? (Determina requerimientos de pantalla y PWA).
2. **Frecuencia de actualización de precios:** ¿Se ingresarán manualmente las cotizaciones de referencia de *De Campo a Campo* por el administrador o se implementará un scraper automático nocturno?
3. **Formato exacto de exportación de balanza:** Obtener un archivo `.csv` o `.xlsx` real exportado por el equipo disponible para escribir las pruebas unitarias del parser de ingesta.
