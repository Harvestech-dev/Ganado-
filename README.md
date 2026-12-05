# GANADO$

Weight control and economic tracking for feedlot cattle. Functional prototype (React + TypeScript + Vite).

## Scripts

```bash
npm install
npm run dev     # start the app
npm test        # run unit tests (Vitest)
npm run build   # typecheck + production build
```

## Architecture

Screaming + hexagonal: top-level folders are business modules; each module is split in layers.

```
src/
  app/                      # shell + composition root (the only place wiring concrete adapters)
  herd/
    domain/                 # pure business rules: Lot, Animal, Weighing, performance, lot summary
    application/            # use cases, read models and ports (HerdStore repositories, Clock, IdGenerator)
    infrastructure/         # adapters: Dexie (IndexedDB), in-memory (tests), pilot seed data
    ui/                     # React: containers (state) + presentational components
  economics/
    domain/                 # sale simulation: scenarios, break-even daily gain, margin curve
    application/            # simulateSale use case (lot totals, 45-day margin curve)
    ui/                     # simulator screen; example market presets
  shared/ui/                # UI kit shared by modules: Panel, formatting, chart colors
```

Dependency rule: `ui` and `infrastructure` → `application` → `domain`. The domain imports nothing.
Modules never import each other: `src/app` translates herd data into simulator inputs
(`src/app/simulation-subjects.ts`).
Swapping persistence (e.g. an HTTP API) means adding an adapter that implements the `HerdStore` ports,
passing `src/herd/infrastructure/herd-store.contract.test.ts`, and changing `src/app/composition-root.ts` only.

## Domain rules

- Each animal has an append-only history of dated weighings. A second weighing on the same calendar day
  corrects the first one.
- Daily gain (GDP) is measured over the last period (previous → last weighing), in calendar days.
- Status compares that gain against the lot target (default 1 kg/day): ≥100% excellent, ≥85% ok,
  ≥70% warning, below that critical. With only the entry weighing there is not enough data yet.

## Chute weighing

The weight box starts with the animal's expected weight for today (rounded to 0.5 kg), shown in grey as
a suggestion. The first key typed replaces it; the −0,5 / +0,5 buttons adjust it and count as confirming
it. Weights take one decimal with a comma ("341,5"). Editing rules live in
`src/herd/ui/chute/weight-input.ts` and are unit tested.

A weight far from the expected one is probably a typo (3390 instead of 339). The `registerWeighing` use case
refuses it with `ImplausibleWeightError` unless the command says `confirmImplausible`; the chute then asks the
operator to check the scale ("Corregir" / "Guardar igual"). The rule is a swappable policy
(`src/herd/domain/weight-plausibility.ts`): today `maxDeviationFromExpected(lot.maxWeightDeviation)`, the lot's
allowed deviation (15% by default) from the expected weight for today, projected from the weighings before today. Another strategy (e.g. a fixed kg range) is a new function
wired in `src/app/composition-root.ts`. An animal's first weighing has no reference and is not checked.

## Sale simulator

Compares selling today against keeping the animal 15 or 30 more days. The price moves linearly from
today's price to the 30-day estimate (the chart extends that trend to 45 days). Values are net of sale
expenses. The break-even daily gain for waiting `d` days covers the feed **and** the value the current
kilos lose when the price drops:

```
g = (cost·d / (1 − expenses) + weight · (priceToday − priceAtDay)) / (d · priceAtDay)
```

Market presets in `src/economics/ui/presets.ts` are example values, not live quotes.

## Lot settings

The "Configuración" tab lets the administrator change, per lot: the target daily gain (default 1 kg/day, up to
3), the daily ration and health cost per head (default $1800, starting point of the simulator, whose diet
presets stay as what-if alternatives) and the max weighing deviation (default 15%, between 1% and 50%). The
ranges live in `changeLotSettings` (`src/herd/domain/lot.ts`); there are no users or roles yet.

## Offline storage

Data lives in the browser's IndexedDB (database `ganado`). The pilot lot is seeded only when the database
is empty, so weighings survive reloads. To start over, delete the `ganado` database from the browser
dev tools (Application → IndexedDB). Schema changes need a new `version()` with a migration in
`src/herd/infrastructure/dexie/dexie-herd-store.ts`. Version 2 fills the new lot settings with their defaults
on databases created by version 1, keeping every stored value (`dexie-migrations.test.ts`).

The original single-file prototype is kept in `docs/reference/` for reference.
