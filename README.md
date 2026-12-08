# GANADO$

**Control de peso y gestión económica para el engorde de ganado.** GANADO$ ayuda a quien engorda hacienda a saber cuántos kilos gana cada animal, cuánto cuesta ese engorde y cuándo conviene vender.

> Estado: **prototipo funcional**. Se puede usar y probar, pero todavía no es un producto terminado (ver [Qué falta](#qué-falta-todavía)).

- [Parte 1 — Qué es GANADO$ (lectura general)](#parte-1--qué-es-ganado)
- [Parte 2 — Documentación técnica](#parte-2--documentación-técnica)

---

## Parte 1 — Qué es GANADO$

### El problema

En un feedlot (engorde a corral), los animales se pesan periódicamente en la manga. Muchas veces esos pesos se anotan en papel y nadie llega a analizarlos a tiempo. Así es difícil responder tres preguntas que definen si el negocio gana o pierde plata:

1. ¿Cuántos kilos está ganando realmente cada animal por día?
2. ¿Cuánto cuesta producir cada uno de esos kilos?
3. ¿Conviene vender hoy o seguir engordando unos días más?

### La solución

GANADO$ reemplaza la planilla de papel por una aplicación que funciona en el celular o la tablet, directamente en la manga, y convierte esos pesos en información para decidir.

| Pantalla | Para qué sirve |
|----------|----------------|
| **Modo manga** | Cargar el peso de cada animal en segundos. Muestra el peso esperado, permite ajustar de a medio kilo y avisa si un número parece un error de tipeo. Al guardar, pasa solo al siguiente animal. |
| **Rodeo** | Ver y buscar los animales del lote (por caravana o RFID), dar de alta uno nuevo, consultar su ficha con todas sus pesadas, corregir sus datos y darlo de baja por venta, muerte o transferencia sin perder su historia. |
| **Dashboard** | Ver el estado del lote: peso promedio, ganancia diaria, animales que necesitan atención y gráficos de evolución. |
| **Simulador** | Comparar vender hoy contra esperar 15 o 30 días, según el engorde, el costo de alimentación y los precios. Indica qué opción deja más margen. |
| **Configuración** | Definir los valores de cada lote: la meta de engorde diario, el costo diario de alimentación y cuánto puede desviarse un peso antes de pedir confirmación. |

### Pensado para el campo

- **Funciona sin señal.** Los datos se guardan en el propio dispositivo, así que se puede trabajar en la manga sin internet.
- **Se usa con guantes y a pleno sol.** Tiene botones grandes, números legibles y colores con buen contraste. El estado de un animal nunca se indica solo con un color: siempre va acompañado de texto.
- **Evita errores de carga.** Si un peso está muy lejos de lo esperado (por ejemplo, 3390 kg en lugar de 339 kg), pide confirmarlo antes de guardar.

### Cómo se mide el engorde

- **GDP (ganancia diaria de peso):** los kilos que ganó un animal entre sus dos últimas pesadas, divididos por los días que pasaron entre ellas.
- **Estado de cada animal:** compara su GDP con la meta del lote.

| Estado | Logra… |
|--------|--------|
| Excelente | el 100% de la meta o más |
| En rango | entre el 85% y el 100% |
| Alerta | entre el 70% y el 85% |
| Crítico | menos del 70% |

### Qué falta todavía

- **Los precios del simulador son valores de ejemplo**, no cotizaciones reales de mercado. Antes de usarlo para decidir una venta hay que conectarlo a una fuente de precios.
- **Cada dispositivo guarda sus propios datos.** Todavía no se sincronizan entre equipos ni hay una copia en la nube.
- **No hay usuarios ni permisos:** cualquiera que abra la aplicación puede cambiar la configuración.
- **La conexión con balanzas electrónicas** y otros dispositivos está prevista para una etapa posterior.

### Glosario

| Término | Significado |
|---------|-------------|
| Feedlot | Sistema de engorde a corral, con alimentación controlada. |
| Manga | Pasillo donde se encierra a los animales para pesarlos o revisarlos de a uno. |
| Caravana | Identificación numerada que lleva el animal en la oreja. |
| RFID | Caravana electrónica que se lee con un lector, sin mirar el número. |
| Lote | Grupo de animales que se engordan juntos. |
| GDP | Ganancia diaria de peso, en kg por día. |

---

## Parte 2 — Documentación técnica

### Inicio rápido

Requisitos de Node.js:
- para levantar y compilar la aplicación, 20.19 o superior (o 22.12+), como pide Vite;
- para correr los tests, 22.22.2+ o 24.15+, como pide jsdom. Con versiones anteriores, `npm install` muestra un aviso de motor (`EBADENGINE`).

```bash
npm install
npm run dev     # levanta la aplicación en http://localhost:5173
npm test        # tests unitarios y de pantalla (Vitest)
npm run build   # chequeo de tipos + build de producción
```

La primera vez, la aplicación carga un lote piloto de 30 animales de ejemplo.

### Stack

| Capa | Tecnología |
|------|------------|
| UI | React 19, TypeScript, Tailwind CSS 4, Recharts |
| Build | Vite |
| Persistencia local (offline) | Dexie sobre IndexedDB |
| Tests | Vitest, fake-indexeddb, Testing Library + jsdom (pantallas) |
| Backend (previsto, no iniciado) | Node.js + TypeScript (NestJS o Fastify), PostgreSQL 16+, Prisma o Drizzle, Redis — ver `docs/ganado-mvp-especificacion-tecnica.md` |

### Arquitectura

Arquitectura hexagonal con carpetas que nombran el negocio (*screaming architecture*): cada módulo de primer nivel es un área del negocio, dividida en capas.

```
src/
  app/              # shell y composition root: único lugar que conoce los adaptadores concretos
  herd/             # rodeo: lotes, animales, pesadas, rendimiento
    domain/         # reglas de negocio puras, sin dependencias
    application/    # casos de uso, modelos de lectura y puertos (repositorios, reloj, ids)
    infrastructure/ # adaptadores: Dexie (IndexedDB), en memoria (tests), datos piloto
    ui/             # React: contenedores (estado) y componentes de presentación
  economics/        # simulación de venta
    domain/ · application/ · ui/
  shared/ui/        # componentes y formatos compartidos entre módulos
```

**Reglas de dependencia**

- `ui` e `infrastructure` → `application` → `domain`. El dominio no importa nada.
- Los módulos no se importan entre sí. `src/app/simulation-subjects.ts` traduce los datos del rodeo al formato del simulador.
- Para cambiar la persistencia (por ejemplo, por una API HTTP) hay que:
  1. escribir un adaptador que implemente los puertos de `HerdStore`;
  2. pasar el test de contrato `src/herd/infrastructure/herd-store.contract.test.ts`;
  3. cambiar solo `src/app/composition-root.ts`.

### Reglas de dominio

- **Pesadas de solo agregar:** cada animal tiene un historial de pesadas fechadas que nunca se editan. Una segunda pesada del mismo día calendario corrige a la primera. Esto permitirá sincronizar dispositivos sin conflictos.
- **GDP del período:** se calcula entre la penúltima y la última pesada, en días calendario.
- **Estado:** se compara la GDP con la meta del lote (ver la tabla de la Parte 1). Si un animal solo tiene la pesada de ingreso, todavía no hay datos suficientes.
- **Curvas de peso:** se dibujan solo con pesadas reales, sin puntos interpolados.

### Modo manga

- **Peso precargado:** el visor arranca con el peso esperado para hoy, redondeado a 0,5 kg y en gris.
  - La primera tecla lo reemplaza.
  - Los botones −0,5 y +0,5 lo ajustan y cuentan como confirmación.
  - Se acepta un decimal con coma ("341,5").
  - Las reglas de edición están en `src/herd/ui/chute/weight-input.ts`, con tests.
- **Pesos poco probables:** el caso de uso `registerWeighing` rechaza un peso que se aleja demasiado del esperado (`ImplausibleWeightError`), salvo que el comando incluya `confirmImplausible`.
  - Es una política intercambiable (`src/herd/domain/weight-plausibility.ts`). Hoy se usa `maxDeviationFromExpected(lot.maxWeightDeviation)`: 15% por defecto, configurable por lote.
  - Otra estrategia, como un rango fijo de kilos, es otra función conectada en `src/app/composition-root.ts`.
  - La primera pesada de un animal no se valida, porque no hay referencia.
- **Pantallas angostas:** el número del visor se dimensiona con *container queries*, así entra entre los botones ±0,5 en cualquier ancho.

### Simulador de venta

- **Qué compara:** vender hoy contra mantener 15 o 30 días.
- **Precio:** se mueve de forma lineal entre el precio de hoy y el estimado a 30 días. La gráfica extiende esa tendencia hasta 45 días.
- **Montos:** son netos de gastos de venta.
- **GDP de equilibrio:** la ganancia diaria mínima para que esperar `d` días empate con vender hoy. Cubre la alimentación **y** la pérdida de valor de los kilos actuales si baja el precio:

```
g = (costo·d / (1 − gastos) + peso · (precioHoy − precioEnDía)) / (d · precioEnDía)
```

- **Precios de ejemplo:** están en `src/economics/ui/presets.ts` y no son cotizaciones reales.

### Rodeo (alta, ficha, edición y baja)

| Operación | Regla |
|-----------|-------|
| Alta | Caravana, sexo y peso de ingreso son obligatorios; RFID, raza y origen o proveedor son opcionales. El peso de ingreso queda como la primera pesada, fechada el día de ingreso, así nunca existe un animal sin pesadas. |
| Unicidad | La caravana no se repite entre animales **activos** (se puede reutilizar después de una baja). El RFID es único para siempre, ignorando espacios. Lo valida el dominio (`src/herd/domain/animal.ts`). |
| Ficha | Datos del animal, curva de peso y tabla de pesadas (real, esperado y desvío). Los animales dados de baja también tienen ficha, solo de consulta, con el motivo y la fecha de la baja. |
| Corrección | Caravana, RFID, raza, sexo y origen. La fecha y el peso de ingreso no se editan: son su primera pesada. Un animal cargado sin sexo puede seguir "sin dato"; uno con sexo cargado no puede volver a "sin dato". |
| Baja | Motivo (venta, muerte o transferencia) y fecha, entre su última pesada y hoy. En una venta, el peso de salida opcional se guarda como su última pesada. El animal sale de la manga y de los indicadores, pero su historial queda en "Bajas". |
| Eliminar | Solo para errores de carga: un animal activo sin ninguna pesada aparte de la de ingreso. Borra el animal y su pesada de ingreso. |

Los casos de uso están en `src/herd/application/` (`register-animal`, `update-animal`, `register-animal-exit`, `delete-animal`).

### Configuración del lote

| Valor | Por defecto | Rango válido |
|-------|-------------|--------------|
| Meta de GDP | 1 kg/día | mayor a 0, hasta 3 |
| Costo diario de ración y sanidad | $1800 por cabeza | 0 o más |
| Desvío máximo de pesaje | 15% | entre 1% y 50% |

Los rangos se validan en `changeLotSettings` (`src/herd/domain/lot.ts`). El simulador arranca con el costo del lote, y los botones por dieta quedan como alternativas para comparar.

### Almacenamiento offline

- **Dónde:** IndexedDB del navegador, en la base `ganado`. El lote piloto se carga solo si la base está vacía.
- **Todo o nada:** la pesada en la manga, el alta, la corrección, la baja y el borrado corren cada uno en una transacción (`HerdStore.atomically`). Si una escritura falla, no queda nada a medias, y dos cambios no se pisan: por ejemplo, una pesada no se pierde si alguien borra o da de baja al animal en ese momento.
- **Para empezar de cero:** borrar la base desde las herramientas de desarrollo del navegador (Application → IndexedDB).
- **Cambios de esquema:** requieren una nueva `version()` con su migración en `src/herd/infrastructure/dexie/dexie-herd-store.ts`.
  - La versión 2 completa la configuración de los lotes creados con la versión 1, sin tocar los valores guardados.
  - La versión 3 marca como "sin dato" el sexo de los animales cargados antes de registrarlo, sin inventar valores.
  - Ambas están cubiertas por `dexie-migrations.test.ts`.

### Convenciones

- **Tests primero:** se escribe el test, se lo ve fallar y recién después se implementa.
- **Tests de pantalla:** archivos `*.test.tsx` que empiezan con `// @vitest-environment jsdom`.
  - Arman la app con `assembleAppContainer` sobre el almacén en memoria, como en `src/app/App.test.tsx`.
  - Buscan los elementos por rol y nombre accesible, igual que un lector de pantalla.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`…), en ramas por feature.
- **Principios:** SOLID, KISS y DRY.
- **Accesibilidad para uso al aire libre:**
  - contraste legible a pleno sol;
  - botones de 48 px o más;
  - etiquetas visibles y errores junto a cada campo;
  - nunca transmitir información solo con color.
- **Idiomas:** el código, los comentarios y los tests van en inglés. La interfaz y este README, en español.
- **Features grandes:** se documentan en `odd/tasks/<feature>.md`, con especificaciones, tareas y bitácora.

### Documentación de referencia

| Archivo | Contenido |
|---------|-----------|
| `docs/ganado-mvp-especificacion-tecnica.md` | Especificación técnica y funcional del MVP |
| `docs/GANADO$ control de peso.pdf` | Documento funcional original |
| `docs/Gestión_Económica_Ganadera.html` | Prototipo de referencia (NotebookLM) |
| `docs/reference/ganado-dashboard-react.jsx` | Primer prototipo en un solo archivo |
