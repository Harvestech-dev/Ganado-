# GANADO$ — Manual de marca

> v1.0 · Diciembre 2026. Copia en el repo del manual publicado como Design System. Logos en [`logos/`](logos/), tokens en [`ganado-tokens.json`](ganado-tokens.json), implementación en [`src/index.css`](../../src/index.css).

<picture><source media="(prefers-color-scheme: dark)" srcset="logos/ganado-logo-horizontal-negativo.svg"><img src="logos/ganado-logo-horizontal.svg" alt="GANADO$" height="64"></picture>

## Índice

- [Introducción](#introducción)
- [Logo](#logo)
- [Color](#color)
- [Tipografía](#tipografía)
- [Espacio y forma](#espacio-y-forma)
- [Iconografía e imagen](#iconografía-e-imagen)
- [Voz y tono](#voz-y-tono)

## Introducción

**Cada kilo, a la vista.** GANADO$ es la app que convierte las pesadas de la manga en una decisión: seguir engordando a un animal o venderlo. Este manual define cómo se ve, cómo suena y cómo se construye la marca, desde el logo hasta el teclado de carga.

> Versión 1.0 · Diciembre 2026 · Reemplaza la paleta turquesa del prototipo (`src/index.css`). Ver [Migración desde el prototipo](#migración-desde-el-prototipo).

### Esencia

| | |
|---|---|
| **Qué es** | Control de crecimiento y margen por animal, para feedlot y engorde a campo. |
| **Para quién** | El productor que decide la venta, y el que carga los pesos en la manga con guantes, polvo y sol de frente. |
| **Promesa** | Saber si cada animal paga lo que come. |
| **Personalidad** | Campo moderno y sobrio: una herramienta de trabajo confiable, sin folklore ni jerga de fintech. |
| **El nombre** | GANADO lleva la hacienda y lo ganado: los kilos y la plata. El `$` sostiene la segunda lectura y siempre se escribe pegado: **GANADO$**. |

### Principios de diseño

1. **Primero la manga.** Cada decisión visual se prueba en el peor caso: celular con guantes, a pleno sol y sin señal. Si funciona ahí, funciona en el escritorio. Los controles miden 48 px como mínimo (`toque-minimo`), y 64 px en la manga (`toque-manga`).
2. **El número manda.** Pesos, GDP y márgenes van en `mono`, con cifras de ancho fijo, para que `339,5` no salte mientras se escribe. Las unidades van en `tinta-suave` y un paso más chico.
3. **El estado nunca va solo en color.** Excelente, En rango, Alerta y Crítico siempre llevan la palabra. El color refuerza y el texto informa.
4. **Sobrio, no rústico.** La identidad toma del campo los materiales (la pastura, el trigo, el cuero y la caravana) y no la decoración. No se usan texturas de madera, tipografías western, vacas ilustradas ni fotos de atardecer como fondo.
5. **Dos temas de verdad.** *Día* (`light`) es el modo de manga, el de máximo contraste con sol. *Noche* (`dark`) sirve para la oficina y para pesar al amanecer. Ningún color se usa en un tema si no está definido para el otro.

### Resumen rápido

- **Logo:** la caravana amarilla con `G$`, con el nombre en Archivo ancho. Detalle en *Logo*.
- **Color:** `pastura` es el primario, `trigo` es la marca y `cuero` marca la plata y los costos. Neutros cálidos (`campo`, `tinta`, `alambre`). Detalle en *Color*.
- **Tipografía:** Archivo para la marca y los títulos, Atkinson Hyperlegible Next para la interfaz y Atkinson Hyperlegible Mono para los números. Detalle en *Tipografía*.
- **Forma:** grilla de 4 px y esquinas de 10 px tomadas de la caravana. Detalle en *Espacio y forma*.
- **Voz:** voseo rioplatense, directa, con números concretos. Detalle en *Voz y tono*.

### Cómo usar este sistema

- Los tokens están en [`ganado-tokens.json`](ganado-tokens.json). En la app, `src/index.css` declara cada color como `--<nombre>` en `:root` (Día) y `[data-theme="dark"]` (Noche).
- Las fuentes se cargan desde Google Fonts: `https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..900&family=Atkinson+Hyperlegible+Next:wght@400;500;700&family=Atkinson+Hyperlegible+Mono:wght@400;500;700&display=swap`.
- Los logos están en [`logos/`](logos/). No los redibujes ni los vuelvas a componer con texto vivo: el wordmark está convertido a trazos.
- El Design System publicado tiene fichas visuales del uso correcto e incorrecto del logo y de las piezas base de la app (botón, badge de estado, KPI, peso de manga).

### Migración desde el prototipo

Correspondencia de los tokens de `src/index.css` (Tailwind `@theme`) con este sistema:

| Prototipo | GANADO$ 1.0 |
|---|---|
| `--color-surface-low` | `campo` |
| `--color-surface` | `superficie` |
| `--color-surface-container` / `-high` | `superficie-hundida` |
| `--color-ink` / `-muted` | `tinta` / `tinta-suave` |
| `--color-outline` / `-soft` | `alambre` / `alambre-suave` |
| `--color-primary` (+ hover, soft, ink) | `pastura`, `pastura-hover`, `pastura-suave` |
| `--color-positive*` | `excelente-tinta` (texto y relleno), `excelente-fondo` |
| `--color-warning-ink` | `alerta-tinta` |
| `--color-error`, `--color-error-soft` | `critico`, `critico-fondo` |
| `--font-headline` (Figtree) | `--font-display` (Archivo) |
| `--font-body` (Atkinson Hyperlegible) | `--font-sans` (Atkinson Hyperlegible Next) |
| — | `--font-mono` (nuevo, para cifras) |
| `--radius-control` / `--radius-card` | `radio-control` (10 px) / `radio-tarjeta` (14 px) |
| `--shadow-lift` / `--shadow-key` | `sombra-tarjeta` / `sombra-tecla` |

**Implementación:** la app conserva los nombres semánticos de Tailwind (`bg-surface`, `text-ink`, `bg-primary`…) como alias de estos tokens, así que no hizo falta reescribir las clases. Además, suma `on-primary`, `on-error`, `warning`, `trigo`, `cuero` y `en-rango`, y la fuente `font-mono` para cifras.

El estado *En rango* tenía un azul violáceo (`#5c5fb0`) en los gráficos. Ahora pasa a `en-rango`, un azul acero que se distingue del verde también por luminosidad.

## Logo

### El símbolo: la caravana

La caravana es la identificación que cada animal lleva en la oreja. Es lo primero que se mira en la manga y es la llave de cada registro en la app: por eso es el símbolo. Lleva adentro `G$`, la inicial y el signo que resume la pregunta del producto: cuánto gana este animal.

- **Forma:** cuello redondo con orificio, hombros en diagonal y cuerpo rectangular con esquinas de 12 unidades sobre 120 (10 %). De ahí sale `radio-control`.
- **Color:** relleno `trigo` (#D4A73E), como la caravana amarilla real, con `G$` en `tinta` (#1E2419).
- **Orificio:** siempre calado, transparente. No se rellena con blanco: tiene que dejar ver el fondo.

### El logotipo

`GANADO$` va en **Archivo ExtraBold (800) con ancho 112**, en mayúsculas, con un espaciado de +1,5 unidades cada 62. El `$` toma `pastura` en Día y `pastura` de Noche (#8CC19A) en oscuro; el resto va en `tinta`. El wordmark se entrega en trazos: no se reescribe con la fuente.

### Versiones

| Versión | Archivo | Cuándo |
|---|---|---|
| Horizontal | `ganado-logo-horizontal.svg` | La versión principal: encabezados, web, documentos y presentaciones. |
| Horizontal negativo | `ganado-logo-horizontal-negativo.svg` | Sobre `campo` de Noche o fondos oscuros. |
| Vertical | `ganado-logo-vertical.svg` / `-negativo` | Espacios cuadrados: splash de la app, redes, gorras y carteles. |
| Símbolo | `ganado-simbolo.svg` / `-negativo` | Avatar, marca de agua en reportes y cuando el nombre ya está presente. |
| Monocromo | `ganado-simbolo-mono-tinta.svg` / `-mono-blanco` | Impresión a una tinta, sellos, bordados, grabado láser sobre caravanas reales. |
| Wordmark | `ganado-wordmark.svg` | Solo cuando el símbolo ya aparece cerca (por ejemplo, el título de la app junto al ícono). |
| Ícono de app | `ganado-app-icon.svg` | Fondo `pastura` y caravana `trigo`. Para instalación PWA, tiendas y accesos directos. |
| Favicon | `ganado-favicon.svg` | Por debajo de 24 px: la caravana sin letras, con dos líneas de planilla. |

### Área de resguardo

La unidad **X** es el diámetro del cuello de la caravana (≈ 25 % del alto del símbolo). Alrededor del logo queda libre un margen de **1 X** por lado. Ningún texto, borde ni imagen entra en esa zona. En la versión horizontal, la separación entre símbolo y nombre ya está fijada en el archivo: no se toca.

### Tamaños mínimos

| Versión | Pantalla | Impresión |
|---|---|---|
| Símbolo con `G$` | 24 px de alto | 8 mm |
| Horizontal | 120 px de ancho | 30 mm |
| Vertical | 96 px de ancho | 22 mm |
| Por debajo del mínimo | usar `ganado-favicon.svg` (hasta 16 px) | — |

### Fondos permitidos

- **Día:** sobre `campo`, `superficie` o `trigo-suave`, con la versión a color.
- **Noche:** sobre `campo` o `superficie` de Noche, con la versión negativa.
- **Sobre `pastura`:** solo el símbolo a color (como en el ícono de app) o el monocromo blanco. El logotipo en `tinta` no va sobre `pastura`.
- **Sobre fotos:** solo en zonas planas y oscuras, con el monocromo blanco, o con el horizontal a color dentro de una placa `superficie` con `radio-tarjeta`.

### Usos incorrectos

La ficha *LogoMalUso* del Design System los muestra uno por uno:

1. Deformar las proporciones (estirar o achatar).
2. Recolorear la caravana con colores fuera de la paleta, o poner `G$` en blanco sobre `trigo`.
3. Rellenar el orificio de la caravana.
4. Rotar o inclinar el logo.
5. Escribir el nombre con otra fuente, en minúsculas o separar el `$` (`Ganado $`, `GANADO S`).
6. Agregar sombras, contornos, degradados o efectos 3D.
7. Ponerlo sobre fondos que no tienen contraste (por ejemplo, el logo a color sobre `trigo` o sobre una foto cargada).
8. Reordenar las piezas (nombre a la izquierda, símbolo a la derecha) o cambiar la separación entre ellas.

### Escritura del nombre en texto

En texto corrido se escribe **GANADO$**: mayúsculas y `$` pegado. Si el contexto técnico no admite el signo (dominios, nombres de paquete o identificadores), se usa `ganado`. No se usan "Ganado$", "Ganados" ni "GANADO S".

## Color

La paleta sale del campo santafesino, pero se usa con disciplina de herramienta. Cinco familias:

| Familia | Tokens | Rol |
|---|---|---|
| **Pastura** | `pastura`, `pastura-hover`, `pastura-suave`, `sobre-pastura` | Primario de la interfaz: la acción principal, la selección y la línea de peso. |
| **Trigo** | `trigo`, `trigo-suave`, `sobre-trigo` | La marca: la caravana. Se usa para acentos y resaltados, nunca como texto sobre fondo claro (1,98:1). |
| **Cuero** | `cuero` | Plata: costos, ración, margen. Es el único acento que también puede ir como texto. |
| **Tierra** (neutros) | `campo`, `superficie`, `superficie-hundida`, `superficie-elevada`, `tinta`, `tinta-suave`, `alambre`, `alambre-suave` | Fondos, texto y bordes. Neutros cálidos, nunca grises fríos. |
| **Estados** | `excelente`, `en-rango`, `alerta`, `critico` (+ `-tinta` y `-fondo`) | El semáforo del engorde. Se usan solo para estados, nunca como decoración. |

### Proporción

En una pantalla típica: alrededor del 75 % neutros (`campo` y `superficie`), 15 % `tinta`, menos del 7 % `pastura` y menos del 3 % `trigo` y `cuero`. Los estados aparecen solo donde hay un animal que informar.

### Día y Noche

| Token | Día | Noche |
|---|---|---|
| `campo` | #F5F1E8 | #12150F |
| `superficie` | #FFFFFF | #1B1F17 |
| `tinta` | #1E2419 | #EDE8DC |
| `pastura` | #2D5A3D | #8CC19A |
| `trigo` | #D4A73E | #E2BD5F |
| `cuero` | #8B5A2B | #D19A62 |

En Noche, `pastura` se aclara y el texto sobre un relleno pastura pasa a oscuro (`sobre-pastura` = #12150F). En Noche no se pone `trigo` sobre `pastura` (1,1:1): el ícono de app es la única excepción, porque tiene colores fijos.

### Estados del engorde

Cada estado compara la GDP del animal con la meta del lote:

| Estado | Rango | Indicador | Badge (texto / fondo) |
|---|---|---|---|
| Excelente | ≥ 100 % de la meta | `excelente` | `excelente-tinta` / `excelente-fondo` |
| En rango | 85–100 % | `en-rango` | `en-rango-tinta` / `en-rango-fondo` |
| Alerta | 70–85 % | `alerta` | `alerta-tinta` / `alerta-fondo` |
| Crítico | < 70 % | `critico` | `critico-tinta` / `critico-fondo` |

Los cuatro indicadores se distinguen también por luminosidad. En Día, Crítico es el más oscuro y Excelente queda claramente separado de él, porque rojo y verde es el par que más se confunde con daltonismo. En Noche, Alerta es el más claro. Igual, el estado **siempre** lleva la palabra.

### Contraste verificado (WCAG 2.1)

| Par | Día | Noche |
|---|---|---|
| `tinta` sobre `campo` | 14,1 | 15,1 |
| `tinta-suave` sobre `campo` | 6,3 | 8,1 |
| `pastura` sobre `superficie` | 8,0 | 8,1 |
| `sobre-pastura` sobre `pastura` | 8,0 | 9,0 |
| `cuero` sobre `campo` | 5,2 | 7,5 |
| `alerta-tinta` sobre `alerta-fondo` | 6,6 | 8,0 |
| `critico-tinta` sobre `critico-fondo` | 6,5 | 7,4 |
| `alambre` (borde de control) sobre `superficie` | 4,0 | 4,1 |
| Indicadores de estado sobre `superficie` | ≥ 3,7 | ≥ 3,3 |

Todo texto cumple 4,5:1. Bordes, íconos y marcas de gráfico cumplen 3:1.

### Gráficos

- La línea de peso real va en `pastura`, 3 px. La proyección o meta va en `tinta-suave`, punteada.
- La serie de costo va en `cuero`.
- Las barras de GDP por animal toman el color de su estado y llevan etiqueta de valor.
- Grillas en `alambre-suave`, ejes y rótulos en `tinta-suave` con el estilo `dato-chico`.

## Tipografía

Tres familias, cada una con un trabajo. Las tres son libres (SIL Open Font License) y están en Google Fonts.

| Familia | Token | Trabajo | Por qué |
|---|---|---|---|
| **Archivo** (ancho 112) | `--font-display` | Logotipo, títulos y piezas de marca. | Es una grotesca de origen periodístico, robusta y ancha. Tiene voz propia sin caer en lo rústico. El eje de ancho permite apretar en celular sin cambiar de fuente. |
| **Atkinson Hyperlegible Next** | `--font-sans` | Toda la interfaz y el texto corrido. | Está diseñada para baja visión: distingue `1 l I`, `0 O` y `5 S`. Es la de mejor lectura con sol, polvo y apuro. Es la evolución de la que ya usaba el prototipo. |
| **Atkinson Hyperlegible Mono** | `--font-mono` | Pesos, GDP, montos, caravanas y ejes. | Las cifras tienen ancho fijo, así las columnas alinean y el peso no "baila" mientras se teclea. Tiene la misma legibilidad de la familia. |

### Escala

| Estilo | Familia | Tamaño / interlínea | Peso | Uso |
|---|---|---|---|---|
| `display` | Display | 48 / 52 | 800 | Portadas y pantallas vacías. |
| `titulo-1` | Display | 32 / 38 | 800 | Título de pantalla. |
| `titulo-2` | Display | 24 / 30 | 700 | Sección o tarjeta grande. |
| `titulo-3` | Display | 20 / 26 | 700 | Tarjeta y diálogo. |
| `sobretitulo` | Display | 13 / 16 | 700, +8 % de espaciado, mayúsculas | Etiqueta de KPI. |
| `cuerpo-grande` | Texto | 18 / 28 | 400 | Modo manga y avisos. |
| `cuerpo` | Texto | 16 / 24 | 400 | Por defecto. |
| `etiqueta` | Texto | 14 / 20 | 700 | Botones y labels. |
| `chico` | Texto | 13 / 18 | 400 | Ayudas y metadatos. |
| `peso-manga` | Datos | 64 / 68 | 500 | El peso que se está cargando. |
| `kpi` | Datos | 32 / 36 | 500 | Valor de KPI. |
| `dato` | Datos | 16 / 24 | 500 | Tablas. |
| `dato-chico` | Datos | 13 / 18 | 500 | Ejes y listas. |

### Reglas

- **Títulos en Archivo con `font-stretch: 112%`.** En pantallas de menos de 360 px, se bajan a 100 %.
- **Formato de números argentino:** coma decimal y punto de miles (`1.250,5 kg`, `$ 2.340.000`). La GDP lleva siempre 2 decimales (`1,12 kg/d`) y el peso 1 decimal (`339,5 kg`).
- **Unidad separada del número,** en `tinta-suave`, un paso más chica: `339,5` `kg`.
- **Mínimo 13 px** para cualquier texto, y 16 px para todo lo que se lee en la manga.
- **Mayúsculas** solo en `sobretitulo` y en el logotipo. Los botones van en oración ("Guardar y seguir").
- No se usan cursivas en la interfaz: Atkinson se lee mejor recta.

## Espacio y forma

### Grilla

Todo mide múltiplos de 4 px. La escala va de `espacio-1` (4) a `espacio-8` (64).

- **Celular:** margen lateral `espacio-4` (16 px), una columna y padding de tarjeta de 16 px.
- **Tablet en la manga** (uso apaisado): dos columnas, con la ficha del animal a la izquierda y el teclado a la derecha, separadas por `espacio-5`.
- **Escritorio:** contenido de 1200 px como máximo, 12 columnas y separación de 24 px.

### Esquinas

Las esquinas salen de la caravana: el cuerpo tiene esquinas de 10 % del ancho.

| Token | Valor | Dónde |
|---|---|---|
| `radio-chico` | 6 px | Badges y chips. |
| `radio-control` | 10 px | Botones, inputs y teclas. |
| `radio-tarjeta` | 14 px | Tarjetas y diálogos. |
| `radio-pildora` | 999 px | Segmentados y toggles. |
| `radio-icono` | 22 % | Ícono de app. |

### Elevación

Se usa poca. Las tarjetas se separan del `campo` por color y una sombra suave (`sombra-tarjeta`). En Noche, la separación la hace el color de la superficie. Las teclas de manga llevan `sombra-tecla`: un borde inferior duro que con sol se lee mejor que cualquier sombra difusa.

### Tamaños de toque

- `toque-minimo` (48 px) para cualquier control.
- `toque-manga` (64 px) para las teclas numéricas y el botón **Guardar y seguir**. Entre teclas queda un espacio de `espacio-3`, para no errarle con guantes.

## Iconografía e imagen

### Íconos

- **Set:** [Tabler Icons](https://tabler.io/icons) en versión outline (MIT). Su trazo de 2 px y las esquinas redondeadas acompañan a la caravana.
- **Tamaño:** `icono` (24 px) en la interfaz y 20 px dentro de botones. El trazo queda en 2 px; no se escala el grosor.
- **Color:** heredan el texto (`tinta` o `tinta-suave`). En estados toman el indicador del estado. Nunca van en `trigo` sobre fondo claro.
- **Siempre con texto** en la navegación y en acciones destructivas. El ícono solo se admite en acciones universales (cerrar, buscar) y siempre con `aria-label`.

| Concepto | Ícono Tabler |
|---|---|
| Modo manga | `scale` |
| Rodeo | `list-search` |
| Dashboard | `chart-line` |
| Simulador | `calculator` |
| Configuración | `adjustments` |
| Caravana / animal | `tag` |
| Baja del animal | `logout` |
| Sin conexión | `cloud-off` |

### Fotografía

- **Sí:** fotos reales de trabajo: la manga, la balanza, una mano con guante tomando nota, el corral con luz de mañana. Color natural, sin filtros.
- **No:** postales de atardecer, animales de banco de imágenes posando, gente de traje en el campo, drones sobre campos de soja.
- La foto nunca lleva texto encima, salvo que vaya sobre una placa `superficie`.

### Ilustración

No hay ilustraciones de personajes. En pantallas vacías se usa el símbolo (la caravana) en monocromo `alambre-suave` a 96 px, con un título y una acción.

## Voz y tono

GANADO$ habla como un buen encargado de campo que sabe de números: directo, concreto y con respeto por el tiempo del otro.

### Rasgos

| Somos | No somos |
|---|---|
| Directos: "La 0342 ganó 0,61 kg/d, debajo de la meta." | Vagos: "Algunos animales podrían requerir atención." |
| Concretos: números con unidad. | Exagerados: "¡Optimizá tu rentabilidad al máximo!" |
| De campo: caravana, manga, lote, rodeo, GDP. | Fintech: "insights", "performance", "ROI". |
| Rioplatenses: voseo ("Confirmá el peso"). | Neutros de traducción: "Confirme el peso", "Confirma el peso". |
| Calmos ante el error: "Ese peso parece alto. ¿Es 339 kg?" | Culposos: "¡Error! Valor inválido." |

### Reglas de escritura

- **Voseo siempre:** pesá, guardá, confirmá, elegí.
- **Botones con verbo primero,** de 1 a 3 palabras: "Guardar y seguir", "Dar de baja", "Simular venta".
- **Los errores dicen qué pasó y qué hacer,** sin culpar: "No hay señal. Los pesos se guardan en este equipo."
- **Sin signos de exclamación** en la interfaz. Tampoco "exitosamente" ni "por favor".
- **El estado del animal se nombra igual en todos lados:** Excelente, En rango, Alerta, Crítico. Con mayúscula inicial.
- **La plata en pesos argentinos** con `$` y un espacio antes del número (`$ 2.340.000`). Si hay riesgo de confusión, se aclara la moneda.

### Ejemplos

| Situación | Texto |
|---|---|
| Peso guardado (manga) | "Guardado. Sigue la 0343." |
| Peso fuera de rango | "339 kg esperados, cargaste 3390. ¿Lo confirmás?" |
| Animal en Crítico | "Crítico · gana 0,48 kg/d, el 44 % de la meta." |
| Recomendación del simulador | "Vender hoy deja $ 48.200 más que esperar 30 días." |
| Pantalla vacía del rodeo | "Todavía no hay animales en este lote." Botón: "Dar de alta" |
| Sin conexión | "Sin señal. Todo se guarda en el equipo." |
