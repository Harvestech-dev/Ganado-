# Animal CRUD (cabezas de ganado)

Objective: create, read, edit and remove animals of the lot without losing their history. Branch: `feat/animal-crud` (rebased on `main` at b6f5fa6; local, not pushed). Delivery: ask-on-risk → stacked PRs to main (user choice, L8): PR 1 `feat/animal-crud-01-domain` (8994816, ab13fc0), PR 2 `feat/animal-crud-02-rodeo` (fb7c68d), PR 3 `feat/animal-crud-03-record` (d46a888 onward). Test runner: Vitest (`npm test`).

## Specs

- **S1 — Alta.** The user asked for a CRUD of cattle heads ("quiero que pensemos en CRUD de cabezas de ganado"). At registration the animal records caravana (tag), RFID (optional), raza (optional) and, as agreed: "sexo, fecha de ingreso y origen o proveedor". Sex is required for new animals; origin is optional free text. The entry weight is required and is stored as the animal's first weighing, dated on the entry date, so an animal never exists without weighings.
- **S2 — Validation.** Tag required (trimmed, at most 12 characters); RFID, when given, has 15 digits (spaces allowed); entry date not in the future; entry weight positive. Assumption: the tag is unique among active animals (it may be reused after an exit); the RFID is unique among all animals, active or not. The domain enforces it, not the screen.
- **S3 — Consulta.** A "Rodeo" tab lists active animals with a search by caravana or RFID, and a ficha per animal: its data, its weighing history and its weight curve. Exited animals are listed apart.
- **S4 — Modificación.** Tag, RFID, breed, sex and origin can be corrected, with the same validation and uniqueness (excluding the animal itself). Entry date and weight are not editable (they are the first weighing; weighings stay append-only).
- **S5 — Baja.** Exit with reason (venta, muerte, transferencia) and date, not before its last weighing day nor in the future; for a sale an optional exit weight is stored as a weighing on that date. An exited animal leaves the chute, the dashboard and the lot figures, but its history is kept. It cannot exit twice.
- **S6 — Eliminar.** Real deletion only for a loading mistake: an active animal with no weighing besides the entry one. It removes the animal and its entry weighing.
- **S7 — Existing data.** Animals stored before this feature get sex "sin dato" (null) and no origin through a Dexie migration; nothing else changes. Existing screens keep working.
- **S8 — Standards.** SOLID, KISS, DRY; outdoor A11y (sunlight contrast, ≥48px targets, visible labels, errors next to fields, never color alone).

## Tasks

| ID | Specs | Route | Status | Evidence |
|----|-------|-------|--------|----------|
| T1 | S1, S2, S4, S5, S6 | inline | done | RED: 14 failing (createAnimal is not a function) → GREEN: animal.test.ts 15 passed; suite 112 passed |
| T2 | S1, S3–S6 | inline | done | RED: missing modules → GREEN: animal-use-cases.test.ts 13 passed; suite 125 passed. Also: exited animals cannot be weighed (S5 'leaves the chute'). |
| T3 | S1, S6, S7 | inline | done | RED: v3 migration test failing → GREEN: contract (findAll, add/save/remove, removeByAnimal) on in-memory + Dexie, v3 sex→null; suite 132 passed. Seed animals are male (novillitos). |
| T4 | S1, S3, S8 | inline | done (browser check in T6) | RED: date/search/form helpers missing → GREEN 12 tests; suite 144 passed. DRY: shared TextField/ChoiceField (settings refactored), withRefresh in useHerd, formatDate. |
| T5 | S3–S6, S8 | inline | done | RED: exit reason + exit form → GREEN; suite 149 passed. Browser (real DB): v3 migration shows 'Sexo sin dato'; empty/duplicate errors focused; register #999 → record → edit → delete; back to 30/30; no overflow at 360px. Exit not run in browser (would leave permanent test data); covered by tests. DRY: useForm hook, WeightCurvePlot extracted. |
| T6 | all | inline | done | README (Part 1 Rodeo row, Part 2 rules + v3 migration); typecheck, 149 tests, build OK. Risk: item 1 (guarded deletion of stored data + v3 migration) → independent verifier. |

Route evidence: one understood feature with sequential dependencies (T2 needs T1, T4–T5 need T2–T3); no parallel units, so no writer delegation.

## Log

- **L1 (2026-12-05, user):** "en el documento de especificaciones téctnicas esta! Vamos a usar Node.js con PostgreSQL [...] De todas formas no quiero avanzar con eso aún... quiero que pensemos en CRUD de cabezas de ganado antes"
- **L2 (2026-12-05, user):** "sí, vamos con eso: sexo, fecha de ingreso y origen o proveedor" — accepts the proposal (alta with entry weighing, ficha, edit, baja with reason instead of plain delete, delete only for loading mistakes, Rodeo tab).
- **L3:** Entry date is not stored on the animal: it is the date of the entry weighing (single source of truth). Exit weight is a weighing, not a field.
- **L4 (2026-12-05, user):** "subimos toda la carpeta a github? Este es el repo creado: https://github.com/Harvestech-dev/Ganado-.git" → "sí, subilo así". Pushed `main` (5b7bbb6, `entregables/` ignored). Feature continues on `feat/animal-crud`; T1 code is part of the initial commit.
- **L5 (2026-12-06):** README rewritten in Spanish and pushed to `main` (b6f5fa6); feature branch rebased on it. Engram mirror pending: Engram now sees two projects (`ganado$`, `ganado-`) and needs the user to choose.
- L6 (2026-12-06): Independent verifier: S1–S5, S7, S8 pass; S6 fail (B1: canDelete counted weighing days, so a same-day chute weighing was deleted with the animal). Fix: count records (RED use-case test → GREEN, suite 150). Advisories kept for later: exited animals have no record screen; exit weight can predate the last weighing; non-transactional two-step writes; silent delete failure in the UI; editing an old animal forces choosing sex.
- L7 (2026-12-06, user): "el nombre real es ganado$, github le puso ganado- porque no podía escribir $" — Engram project is `ganado$`; mirror saved there.
- L8 (2026-12-06, user): "sí, subila y abrí el PR"; ~1,900 changed lines, so asked for a chain strategy → "3 PRs encadenados". Slice boundaries checked alone: ab13fc0 132 tests, fb7c68d 144 tests, typecheck clean.
- L9 (2026-12-06, user): "hagamos las mejoras chicas, empezando por la ficha de bajas". Follow-ups on `feat/herd-follow-ups`: exited animal record; delete failure feedback; unknown sex may stay unknown on edit; S5 tightened (exit not before the last weighing, sale weight of a past day dated at its last moment so it counts as the last weight).
