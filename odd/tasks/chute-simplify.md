# Chute simplification (modo manga)

Objective: make the chute weighing form much simpler to load. Branch: `feat/chute-simplify` (on top of `feat/chute-card-deck`, not merged yet). Delivery: ask-on-risk. Test runner: Vitest (`npm test`), typecheck with `npx tsc --noEmit`.

## Specs

- **S1 — Metrics as pills.** "Estos datos entorpecen la carga... no deberían molestar en el medio del identificador de la carabana y el digitalizador de pesos". Agreed: "probemos pills dentro de la tarjeta". Last weight (with its date), expected today and GDP become one row of small pills inside the animal card, below the weighed/pending state; the three large metric tiles go away. Numbers bold and high contrast for sunlight.
- **S2 — Jump by tapping the tag.** "en lugar de tener este input, me imagino poder hacer clic en el número (por ejemplo #101) y que me deje tipear ahí. El comportamiento secuencial del swipe page debe quedar también como otra opción de cambiar de caravana". Agreed points: (1) a drag is a swipe, a tap without moving opens editing; no swipe while editing; (2) matches show as large buttons below the number, inside the card, at most 6; (3) Enter jumps on an exact or single match, otherwise tap one; (4) Escape or tapping outside cancels and keeps the animal; (5) a ✎ icon next to the number; (6) screen readers hear "Cambiar caravana, actual 101", keyboard can activate it; (7) on wide screens Anterior/Siguiente stay alone in a row. The "Ir a caravana" field is removed.
- **S3 — Native keyboard with implied decimal.** "sin guantes, vamos con el teclado nativo"; "Guardar con la tecla ir"; "el último digito que pongamos siempre es el valor decimal (ellos computan solo un decimal), es decir, si escribimos 385 va a escribir 38,5. Para escribir 385 deberíamos tipear 3850". "sacá Limpiar"; no ±0,1 button: "que lo escriban". The 12 keypad keys and Limpiar go away; the weight, −0,5 / +0,5 and Guardar stay. Tapping the weight opens the native numeric keyboard (digits only); display formats live (3 → 0,3; 385 → 38,5; 3850 → 385,0), at most 5 digits. The first digit replaces the suggested weight. The keyboard's Ir key saves and moves on.
- **S4 — Pending only, with a short history to correct.** "El 'Ver pendientes' no tiene mucho sentido y hace engorrosa la UX. Cuando vamos a tipear el numero de caravana deberían aparecer solo los pendientes... lo mismo al hacer el swipe: Si estoy en 102 pero 103 y 104 ya fueron pesados, al hacer swipe, paso al 105." "tendríamos que tener un mini historial con los últimos 3 pesajes, que se puedan editar". Agreed: (1) "Ver pendientes" removed, "Pesados hoy: X de N" stays; (2) swipe, Anterior/Siguiente and the tag search go through pending animals only; "Animal X de N en manga" becomes "Quedan N"; (3) the last 3 weighings of today, newest first, as "#105 · 356,0 kg ✎ Editar", below Guardar; (4) Editar shows that animal marked "Corrigiendo #105" with its saved weight; Guardar corrects and returns to the pending animal; Cancelar returns unchanged; (5) with nothing pending, "✓ Todos los animales pesados hoy" instead of the card, history still available; (6) "mostrala como ya pesado con Corregir": a tag weighed today typed in the search shows as "#103 · ya pesado hoy · Corregir", which works as Editar.
- **S5 — Floating notice.** "Al guardar aparece un alert que desplaza toda la interfaz hacia abajo... Que sea algo que no modifique el layout, me imagino un alert emergente". Agreed: floating at the top (the native keyboard covers the bottom); success closes by itself after about 3 s or on tap; an error stays until closed; screen readers still announce it.
- **S6 — Standards.** SOLID, KISS, DRY; outdoor A11y (sunlight contrast, visible labels, never color alone). Targets stay large, though the native keyboard was accepted (operators work without gloves).

## Tasks

| ID | Specs | Route | Status | Evidence |
|----|-------|-------|--------|----------|
| T1 | S3 | inline | done | RED: weight-input 10 failing (typeInto/prefill missing) → GREEN 14; view tests: implied decimal, Ir key saves, no keypad/Limpiar |
| T2 | S1 | inline | done | View test: pills list "Datos del animal"; short date `formatShortDate` (RED→GREEN) |
| T3 | S4 | inline | done | RED: recentWeighings 2 failing → GREEN; view tests: pending-only swipe/nav, "Quedan N", history newest first, Editar → corrects and returns, Cancelar, all-done state, no "Ver pendientes". Commit 93ced4d (building blocks) |
| T4 | S2 | inline | done | RED: use-swipe tap-vs-drag 1 failing → GREEN (93ced4d); view tests: tag button, Enter exact/single, list ≤6, Escape/blur, weighed tag "Ya pesado hoy · Corregir" |
| T5 | S5 | inline | done | floating-notice.test.tsx: auto close 3 s, error stays, live region fixed; view test: tap closes |
| T6 | all | inline | done | README Modo manga updated; tsc, build, 263 tests passed. Browser (desktop width; window resize did not apply): tag jump to #120, "Quedan 16", 3853 → 385,3; fixed a jump of the save button when the "Sugerido" hint hid. Save not run in the browser (would write to the local DB); covered by tests. |

Route evidence: one screen, the tasks share `chute-view.tsx`; no disjoint parallel units, so no writer delegation.

## Log

- **L1 (2026-12-11)** — "vamos a simplificar mucho más el modo manga, que es el formulario para registrar el peso del animal. Así que te voy a ir pasando las cosas que quiero y andá armando un plan para estos cambios. No toques código antes de comprender 100% lo que busco". Requirements gathered one by one (S1–S5), then: "Listo, eso por ahora... implementemoslo!"
- **L3 (2026-12-11)** — "un PR con las dos cosas". The deck (PR #21) was already merged into main, so PR #22 holds only 93ced4d and 1e9704a. Gentle AI review approved and acknowledged (lineage review-3d9218858eecb44d).
- **L2** — Findings: same-day reweighing already corrects (`dailyHistory`), so Editar is a new weighing; `lastWeighedAt` keeps the time, so the history derives from the overview (survives reloads); the domain already allows one decimal; forgetting the trailing 0 is caught by the implausible-weight prompt.
