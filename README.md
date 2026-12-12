<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/marca/logos/ganado-logo-horizontal-negativo.svg">
  <img src="docs/marca/logos/ganado-logo-horizontal.svg" alt="GANADO$" height="56">
</picture>

# GANADO$

*Cada kilo, a la vista.*

**Control de peso y gestión económica para el engorde de ganado.** GANADO$ ayuda a quien engorda hacienda a saber cuántos kilos gana cada animal, cuánto cuesta ese engorde y cuándo conviene vender.

> Estado: **prototipo funcional**. Se puede usar y probar, pero todavía no es un producto terminado (ver [Qué falta](#qué-falta-todavía)).

- [Parte 1 — Qué es GANADO$ (lectura general)](#parte-1--qué-es-ganado)
- [Parte 2 — Documentación técnica](#parte-2--documentación-técnica)
- [Parte 3 — Identidad de marca](#parte-3--identidad-de-marca)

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
| **Modo manga** | Cargar el peso de cada animal en segundos. Muestra el peso esperado, permite ajustar de a medio kilo y avisa si un número parece un error de tipeo. Al guardar, pasa solo al siguiente animal pendiente, y los últimos pesajes quedan a mano para corregirlos. |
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

- **Solo pendientes:** la fila de la manga tiene solo los animales que faltan pesar hoy. El deslizamiento de la tarjeta, Anterior/Siguiente y el salto por caravana saltean a los ya pesados.
- **Ir a una caravana:** se toca el número de la tarjeta y se escribe ahí. Enter o tocar afuera salta si hay una coincidencia exacta o una sola (el teclado numérico del iPhone no tiene Enter); con varias, la lista queda abierta para elegir, y si ninguna coincide el campo se marca en rojo. Pasar al campo de peso sin haber elegido cierra la búsqueda, así la tarjeta vuelve a mostrar el animal al que va el peso. Escape, tocar afuera con el campo vacío o tocar un botón (Guardar, ±0,5, Anterior/Siguiente) vuelve sin cambiar de animal, para que Guardar nunca registre una caravana que no se vio. Una caravana ya pesada hoy aparece como "Ya pesado hoy · Corregir".
- **Peso precargado:** el visor arranca con el peso esperado para hoy, redondeado a 0,5 kg y en gris.
  - Se escribe con el teclado numérico del celular, sin coma: hasta **3 dígitos son kilos enteros** y un **4.º dígito es el decimal** (`385` = 385 kg; `3853` = 385,3 kg), hasta 999,9 kg. Debajo de 100 kg con decimal se antepone un 0 (`0855` = 85,5 kg).
  - El primer dígito reemplaza el peso precargado. En Android, la tecla "Ir" del teclado guarda, igual que el botón. El teclado numérico del iPhone no tiene esa tecla, así que al abrirse la pantalla se desplaza para dejar el peso y Guardar justo encima del teclado (`use-keyboard-reveal.ts`, con `visualViewport`).
  - Los botones −0,5 y +0,5 lo ajustan y cuentan como confirmación.
  - Las reglas de edición están en `src/herd/ui/chute/weight-input.ts`, con tests.
- **Corregir:** debajo de Guardar están los últimos 3 pesajes del día. "Editar" abre ese animal con su peso guardado; al guardar, el nuevo pesaje del mismo día reemplaza al anterior y se vuelve al pendiente.
- **Avisos:** el resultado de guardar flota arriba de la pantalla sin mover nada. El de éxito se cierra solo a los 3 segundos; el de error queda hasta que se lo toca.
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
- **Identidad visual:** colores, fuentes, radios y sombras salen solo de los tokens de `src/index.css` (ver [Parte 3](#parte-3--identidad-de-marca)). No se escriben colores hex en componentes ni `text-white`.
- **Idiomas:** el código, los comentarios y los tests van en inglés. La interfaz y este README, en español.
- **Features grandes:** se documentan en `odd/tasks/<feature>.md`, con especificaciones, tareas y bitácora.

### Documentación de referencia

| Archivo | Contenido |
|---------|-----------|
| `docs/ganado-mvp-especificacion-tecnica.md` | Especificación técnica y funcional del MVP |
| `docs/GANADO$ control de peso.pdf` | Documento funcional original |
| `docs/Gestión_Económica_Ganadera.html` | Prototipo de referencia (NotebookLM) |
| `docs/reference/ganado-dashboard-react.jsx` | Primer prototipo en un solo archivo |
| `docs/marca/manual-de-marca.md` | Manual de marca completo: logo, color, tipografía, forma, iconografía y voz |
| `docs/marca/logos/` | Logos en SVG: horizontal, vertical, símbolo, monocromos, ícono de app y favicon |
| `docs/marca/ganado-tokens.json` | Tokens de diseño (colores Día/Noche, tipografía, espaciado, radios, sombras) |
| `docs/marca/colores/` | Muestras de color usadas en este README |

---

## Parte 3 — Identidad de marca

El manual completo está en [`docs/marca/manual-de-marca.md`](docs/marca/manual-de-marca.md). Esta parte es el resumen para quien trabaja en la app.

### Esencia

- **Qué promete:** saber si cada animal paga lo que come.
- **Lema:** *Cada kilo, a la vista.*
- **Personalidad:** campo moderno y sobrio. Una herramienta de trabajo confiable, sin folklore ni jerga de fintech.
- **El nombre:** se escribe **GANADO$**, en mayúsculas y con el `$` pegado. Donde no entra el signo (dominios, paquetes, identificadores) va `ganado`.

### Logo

El símbolo es una **caravana**: la identificación que cada animal lleva en la oreja y la llave de cada registro en la app. Lleva adentro `G$`. El nombre va en Archivo ExtraBold ancho, convertido a trazos.

| Versión | Vista | Archivo | Uso |
|---|---|---|---|
| Horizontal | <img src="docs/marca/logos/ganado-logo-horizontal.svg" height="32" alt=""> | `ganado-logo-horizontal.svg` | Principal: encabezado de la app, web y documentos. |
| Horizontal negativo | <img src="docs/marca/logos/ganado-logo-horizontal-negativo.svg" height="32" alt=""> | `ganado-logo-horizontal-negativo.svg` | Sobre fondos oscuros y en tema Noche. |
| Vertical | <img src="docs/marca/logos/ganado-logo-vertical.svg" height="56" alt=""> | `ganado-logo-vertical.svg` (+ `-negativo`) | Espacios cuadrados: splash, redes. |
| Símbolo | <img src="docs/marca/logos/ganado-simbolo.svg" height="40" alt=""> | `ganado-simbolo.svg` (+ `-negativo`) | Avatar; cuando el nombre ya está presente. |
| Monocromo | <img src="docs/marca/logos/ganado-simbolo-mono-tinta.svg" height="40" alt=""> | `ganado-simbolo-mono-tinta.svg` / `-mono-blanco.svg` | Una tinta: sellos, bordado, grabado. |
| Ícono de app | <img src="docs/marca/logos/ganado-app-icon.svg" height="40" alt=""> | `ganado-app-icon.svg` | PWA, accesos directos (`public/app-icon.svg`). |
| Favicon | <img src="docs/marca/logos/ganado-favicon.svg" height="24" alt=""> | `ganado-favicon.svg` | Menos de 24 px (`public/favicon.svg`). |

**Reglas:**

- Área de resguardo de 1 X por lado, donde X es el diámetro del cuello de la caravana.
- Tamaños mínimos: símbolo de 24 px de alto y horizontal de 120 px de ancho (8 mm y 30 mm en impresión).
- No se deforma, no se recolorea, no se rellena el orificio, no se rota y no se le agregan sombras.
- El nombre no se reescribe con otra fuente ni se separa el `$`.
- Va sobre `campo` o `superficie`, nunca sobre `trigo` ni sobre fotos cargadas.

### Color

Paleta de campo con dos temas: **Día** (por defecto, el de máximo contraste para la manga) y **Noche** (`data-theme="dark"` en `<html>`). Cada muestra tiene Día a la izquierda y Noche a la derecha.

| | Token | Día | Noche | Uso |
|---|---|---|---|---|
| <img src="docs/marca/colores/pastura.svg" alt=""> | `pastura` | `#2D5A3D` | `#8CC19A` | Primario: acción principal, selección, línea de peso. |
| <img src="docs/marca/colores/trigo.svg" alt=""> | `trigo` | `#D4A73E` | `#E2BD5F` | Marca (la caravana). Acentos; nunca texto sobre fondo claro. |
| <img src="docs/marca/colores/cuero.svg" alt=""> | `cuero` | `#8B5A2B` | `#D19A62` | Plata: costos, ración, margen. |
| <img src="docs/marca/colores/campo.svg" alt=""> | `campo` | `#F5F1E8` | `#12150F` | Fondo de página. |
| <img src="docs/marca/colores/superficie.svg" alt=""> | `superficie` | `#FFFFFF` | `#1B1F17` | Tarjetas y paneles. |
| <img src="docs/marca/colores/superficie-hundida.svg" alt=""> | `superficie-hundida` | `#EDE7DA` | `#0D0F0B` | Campos de entrada, visor de peso de la manga. |
| <img src="docs/marca/colores/tinta.svg" alt=""> | `tinta` | `#1E2419` | `#EDE8DC` | Texto principal. |
| <img src="docs/marca/colores/tinta-suave.svg" alt=""> | `tinta-suave` | `#545B4D` | `#A9AE9F` | Texto secundario y unidades. |
| <img src="docs/marca/colores/alambre.svg" alt=""> | `alambre` | `#857F6E` | `#7A8070` | Bordes de controles. |
| <img src="docs/marca/colores/alambre-suave.svg" alt=""> | `alambre-suave` | `#DDD5C4` | `#2E3328` | Divisores y bordes de tarjetas. |
| <img src="docs/marca/colores/foco.svg" alt=""> | `foco` | `#24506F` | `#9CC3E0` | Anillo de foco de teclado. |

**Estados del engorde.** Cada estado tiene indicador, tinta (texto) y fondo, y siempre va con la palabra:

| | Estado | Rango | Indicador (Día / Noche) | Tinta (Día / Noche) | Fondo (Día / Noche) |
|---|---|---|---|---|---|
| <img src="docs/marca/colores/excelente.svg" alt=""> | Excelente | ≥ 100 % de la meta | `#2E7D4F` / `#3E8A59` | `#1A5532` / `#8FD3A4` | `#E3EFE5` / `#1C3324` |
| <img src="docs/marca/colores/en-rango.svg" alt=""> | En rango | 85–100 % | `#5A8AB0` / `#3F739B` | `#24506F` / `#9CC3E0` | `#E4ECF4` / `#1B2B38` |
| <img src="docs/marca/colores/alerta.svg" alt=""> | Alerta | 70–85 % | `#B07612` / `#E0A63A` | `#7A4600` / `#F0BE6A` | `#F8EBD3` / `#3A2B12` |
| <img src="docs/marca/colores/critico.svg" alt=""> | Crítico | < 70 % | `#9C2018` / `#F07A6A` | `#9C2018` / `#F2A096` | `#F7E4E2` / `#3D1D1A` |

Todo texto cumple 4,5:1 y bordes, íconos y marcas de gráfico cumplen 3:1, en los dos temas (WCAG 2.1). Los cuatro indicadores se distinguen también por luminosidad, no solo por tono.

### Tipografía

| Familia | Clase Tailwind | Uso |
|---|---|---|
| **Archivo**, ancho 112 | `font-headline` / `font-display` | Logotipo, títulos, etiquetas en mayúsculas. |
| **Atkinson Hyperlegible Next** | `font-body` / `font-sans` (por defecto) | Toda la interfaz. Diseñada para baja visión: distingue `1 l I` y `0 O`. |
| **Atkinson Hyperlegible Mono** | `font-mono` | Pesos, GDP, montos, caravanas. Cifras de ancho fijo: el peso no "baila" al teclear. |

Se cargan desde Google Fonts en `index.html`. El texto mínimo es de 13 px, y de 16 px en la manga. La unidad va aparte, en `tinta-suave` (`339,5` `kg`).

### Forma y espacio

- **Grilla:** de 4 px.
- **Radios:** `rounded-chip` 6 px, `rounded-control` 10 px (la esquina de la caravana) y `rounded-card` 14 px.
- **Tamaños de toque:** 48 px como mínimo, 64 px en los botones ±0,5 y Guardar de la manga. El peso se escribe con el teclado nativo del celular (se trabaja sin guantes).
- **Sombras:** `shadow-lift` (tarjetas), `shadow-key` (teclas, borde duro que se lee con sol) y `shadow-dialog`.
- **Íconos:** [Tabler](https://tabler.io/icons) outline, de 24 px.

### Voz

Directa, concreta y con voseo rioplatense. Como un buen encargado de campo que sabe de números:

- **Botones:** verbo primero ("Guardar y seguir", "Dar de baja").
- **Errores:** dicen qué pasó y qué hacer, sin culpar ("Ese peso parece alto. ¿Es 339 kg?").
- **Sin signos de exclamación,** sin "exitosamente" y sin "por favor".
- **Plata:** con `$` y espacio (`$ 2.340.000`). Decimales con coma.

### En el código

- **Fuente de verdad:** `src/index.css`. La paleta va en variables de marca (`--pastura`, `--tinta`…) con valores para Día y Noche. `@theme inline` las expone como utilidades de Tailwind.
- **Nombres semánticos:** `surface`, `ink`, `primary`, `positive`, `warning`, `error` se mantienen como alias de la paleta. Para texto sobre rellenos se usan `text-on-primary` y `text-on-error`, nunca `text-white`.
- **Nombres de marca:** `bg-trigo`, `text-cuero`, `bg-en-rango-soft`, etc., disponibles para código nuevo.
- **Fuera de las clases** (Recharts, estilos inline): `var(--token)`, como en `src/shared/ui/chart-colors.ts` y `src/herd/ui/theme.ts`. No se escriben hex en componentes.
- **Modo Noche:** se activa con `document.documentElement.dataset.theme = 'dark'`. La variante `dark:` de Tailwind sigue ese atributo y no la preferencia del sistema, porque en la manga manda Día. Todavía no hay un control en la interfaz para cambiarlo.
