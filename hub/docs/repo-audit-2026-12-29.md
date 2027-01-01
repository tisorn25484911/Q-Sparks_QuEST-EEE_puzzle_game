# Repository status and TODOs — 29 December 2026

> **Since then.** Points 01, 02, 03, 20 and 27 were finished by 1 January 2027, and The Cabinet of Light II is online. They are ticked below, each with a word on how. Everything else stands as it was written on 29 December.

Reviewed commit `69a59fe`. The working tree was clean at the start. This is a repository audit, not a production deployment or a new playtest. Production statements below come from the dated handover; the live website and provider dashboards were not inspected.

**Overall: the four games and the hub are implemented. The remaining work is mainly release, real-player validation, venue readiness, and operational handover. One documented UI defect remains in Cabinet I.**

The checklist distinguishes documented unfinished work from recommendations arising from this audit. Conditional work is not a commitment to add a feature.

## What is implemented

| Area | Present in the repository | Qualification |
|---|---|---|
| Cabinet of Light I, 1.0 | Complete 15-minute game, instruments, hints, clock, save/reset, 3D and fallback, inspector, papers, manual, solution books, slides and film | Script-tested; no recorded fresh-player playtest. Overtime CSS issue below |
| Cabinet of Light II, 1.0 | Complete 40-minute game, four independent benches, lens drawing/testing, notebook, separate saves, hints, 3D and fallback, inspector and supporting materials | Integrated into the hub. Handover says not deployed/enabled in production yet; duration unvalidated |
| Decoherence, 1.2 | Complete 20-minute cooperative game, five-pair evidence, diagnostic stages, hints, checkpoints, practice continuation, 3D and fallback, inspector and supporting materials | No recorded human playtest; accessibility/browser evidence is strongest for the non-3D edition |
| Lost City, 3.1 | Complete 60-minute game, laboratory, hall, keeper's seal, Last Shift, final door, machine costs, hints, overtime, saves, 3D/fallback and supporting materials | Current edition has no recorded human playtest; some older supporting documents remain |
| Entry and game selection | Explore, hosted Festival and Competition; every available game selectable; optional host suggestion; briefings; digital or printed evidence | Cabinet II is controlled by `CABINET_II_ENABLED` |
| Hosted events | Room creation, 1–10 teams, open/approved/code-based admission, readiness, late arrivals, seat transfer, controller handover, shared clock, pause, extensions and end | No real evening with teams recorded |
| Host and projector | Progress overview, raised hands, team detail, announcements, contextual hint previews/broadcasts, projector link and end-of-room standings | One room overview at a time; real projector untested |
| Persistence and rules | PostgreSQL-backed state, server-owned checks/clocks/prices/results, retries and deduplication, earned-content delivery, offline/reconnect handling | Public offline answers still exist in the repo; private variants are required for unseen competition puzzles |
| Hints | Shared ledger for player, host and scheduled hints; stale-step checks; delivery/receipt tracking; optional scheduling | Scheduling exists. Real timing thresholds are not calibrated; Decoherence does not automatically reveal hints |
| Reports | Personal history, room/game grid, stage summaries, two CSV exports, version-separated standings and provisional results | Current reports exist; they are not a future feature |
| Operations | Three reversible migrations, backup/restore scripts, retention/purge endpoint and cron declaration, deployment/rollback guides, variant build support | Production migration 0003, automatic purge execution and remote recovery still need validation according to the handover |
| Automated verification | Hub tests, browser suites, game logic/visual/inspector/bridge tests, repository checks and public-build inspection | Historical browser evidence is documented; this audit did not rerun the full browser suites |

Implementation anchors: [registry and story metadata](../lib/stories.ts), [adapters](../server/rules/index.ts), [rooms](../server/rooms.ts), [play lifecycle](../server/play.ts), [host operations](../server/host.ts), [hint ledger](../server/hints.ts), [reports](../server/reports.ts), [build pipeline](../scripts/build-games.mjs).

## Checks run during this audit

| Check | Result |
|---|---|
| Initial typecheck | Failed because ignored generated files still described three games and lacked Cabinet II modules |
| `npm run games`, followed by `npm run typecheck` | Passed; stale generated output was the cause, not a missing Cabinet II implementation |
| `npm test` | **129 passed, 10 files**. The first attempt was blocked by the sandbox's PostgreSQL shared-memory restriction; the approved retry passed |
| `npm run build` | Passed |
| `npm run inspect` | **19/19 passed**, local files only |
| Cabinet I logic / repository checks | **1,576 / 346 passed** |
| Cabinet II logic / repository checks | **1,815 / 562 passed** |
| Decoherence logic / repository checks | **2,242 / 309 passed** |
| Lost City logic / repository checks | **2,345 / 373 passed** |

Total standalone checks: **7,978 logic checks and 1,590 repository checks**. These do not establish real-world difficulty, graphics performance on other devices, live deployment status, or event readiness. Generated build outputs were refreshed; application source was not changed.

## Prioritized backlog

P1 means before the next release or real event, as specified. P2 means maintenance/operational follow-through. P3 means conditional or optional. Effort is an approximate active-work estimate: S = a few hours, M = roughly 1–2 days, L = several sessions/days; recruiting people, obtaining venue access and waiting for schedules are extra.

### P1 — software and release

- [x] **01. Fix Cabinet I's overtime CSS collision.** The clock gains `.over`, which also defines an absolutely positioned scene overlay. The decision log records Hint/Pause becoming obscured after midnight. Give the overtime state its own class or scope overlay selectors; check the clock, controls and end statistics at multiple widths, then rebuild standalone and hosted copies. This is documented and confirmed in the source, not freshly reproduced visually in this audit. **Owner: developer; effort S.** Evidence: [clock assignment](../../The%20Cabinet%20of%20Light/developer/behind-the-scenes/games/cabinet-of-light/src/game.js), [CSS](../../The%20Cabinet%20of%20Light/developer/behind-the-scenes/games/cabinet-of-light/src/style.css), [decision log, “The clock after midnight”](../../The%20Cabinet%20of%20Light%20II/developer/behind-the-scenes/design-guide/decision-log.md). **Done.** The clock's state after midnight is now called `late`, and the browser suite checks that the clock leaves Hint and Pause free after midnight.

- [x] **02. Make verification work with fresh or stale generated files.** Document or automate `npm run games` before typecheck/tests. The current release checklist runs those checks before the build that generates their prerequisites, and the initial audit reproduced that failure. The files have been refreshed locally, but the workflow still needs correcting. **Audit recommendation; owner: developer; effort S.** Evidence: [package scripts](../package.json), [ignored generated folders](../.gitignore), [release checklist](release.md). **Done.** The release guide runs `npm run games` first.

- [x] **03. Release the current four-game hub and its already-written fixes.** Follow the existing release procedure on a day without live/paused rooms: back up, apply `0003_cabinet_two`, build and inspect, deploy initially with Cabinet II disabled, verify old saves/reports, enable it, and repeat live checks plus a real first-bench smoke test. Verify that completed games reach their results and held Enter/double clicks do not incur repeated charges. The handover says those fixes are still absent online. Once Cabinet II has runs, use the feature switch to disable it; do not roll back to a three-game application. **Requires a release decision; owner: maintainer; effort M.** Evidence: [release procedure](release.md), [handover](handover.md), [migration](../migrations/0003_cabinet_two.up.sql), [feature switch](../server/env.ts). **Done.** On 1 January 2027, in the order of the release guide. An old save opened as it was, one explorer played The Cabinet of Light II online from the title to the ending, and one small room ran with a projector, a hint and a results file. Held keys and double clicks were tried on a local copy only.

- [ ] **04. Create independent staging before the next substantial deployment.** Use separate app/database projects and secrets, then exercise the migration, feature switch and recovery there. The staging guide explicitly says only production exists so far. **Owner: maintainer; effort M.** Evidence: [staging, “Two of everything”](staging.md).

### P1 — real players and event design

- [ ] **05. Playtest Cabinet I with fresh beginners.** Record stage/drawer times, hints, wrong entries, ordering of the first three benches, and participation away from the keyboard. Watch whether its late discovery is understandable from the evidence. Adjust the particular clue/paper/control implicated by observations before changing puzzle difficulty. **Owner: game lead/facilitator; effort M.** Evidence: [handoff](../../The%20Cabinet%20of%20Light/developer/behind-the-scenes/games/cabinet-of-light/HANDOFF.md), [manual's playtest sheet](../../The%20Cabinet%20of%20Light/organiser/manual/latex/cabinet-of-light-organiser-manual.tex).

- [ ] **06. Playtest Cabinet II with three fresh teams of ten.** Its 40-minute clock is provisional. Record every bench, failed marks, lens iterations, which measurements players use, handwriting legibility and participation. The vision proposes retaining 40 minutes if at least two teams finish without being told an answer; otherwise identify the bottleneck first. Pay particular attention to the lens bench and whether it takes over 15 minutes. **Owner: game lead/facilitator; effort L.** Evidence: [vision's next steps](../../VISION.md), [manual](../../The%20Cabinet%20of%20Light%20II/organiser/manual/latex/cabinet-of-light-ii-organiser-manual.tex).

- [ ] **07. Playtest Decoherence with at least three beginner crews of ten.** Measure the intended 16–18-minute median, completion within 20 minutes without rescue, and participation by at least eight people. Record reasoning at the workstation/bridge, repair/retest, and final recommendation. Also validate a screen-only run with actual players. **Owner: game lead/facilitator; effort L.** Evidence: [verification and blank playtest record](../../Decoherence/developer/Decoherence-Verification.md).

- [ ] **08. Playtest the current Lost City edition.** Record the laboratory hurdles, averaging, evidence/precision costs, language-input friction, keeper's search, Last Shift reconstruction, use of shelf evidence, sample purchases, hint cost, and overtime. Observe repeated guessing and distraction from the graphics. Tune wording and evidence visibility before changing prices, noise parameters or the clock. The handoff gives specific interventions for each observed failure. **Owner: game lead/facilitator; effort L.** Evidence: [current risks and playtest record, before the historical sections](../../The%20Lost%20City/developer/behind-the-scenes/games/lost-city/HANDOFF.md).

- [ ] **09. Replace planned stage and hint timings with observations.** Update every affected `game.json` and `event-hub/event.json`; synchronize game source, stage sheets, hints, manuals, slides and solution books, and rerun their checks. The current schedules are implemented but their thresholds are guesses. **Owner: game lead/developer; effort M, after 05–08.** Evidence: [vision](../../VISION.md), [event registry](../../The%20Lost%20City/developer/behind-the-scenes/event-hub/event.json).

- [ ] **10. Rehearse the whole itinerary, including briefings, paper handouts, transitions, resets and debriefs.** Try one game from each era in sequence. If offering all four, time that format separately: their mission clocks total 135 minutes, so a 75-minute Festival does not promise completion of all four. Choose and publish the event format using measured duration. **Owner: event lead; effort L.** Evidence: [vision](../../VISION.md), [host guide](host-guide.md).

- [ ] **11. Set consistent event rules for external aids and overtime.** In particular decide whether phones/dictionaries are permitted in Lost City, whether late finishes count, and how interrupted/provisional runs are treated. Communicate the same policy to all teams before play. **Owner: event lead; effort S.** Evidence: [Lost City handoff](../../The%20Lost%20City/developer/behind-the-scenes/games/lost-city/HANDOFF.md), [host guide](host-guide.md).

- [ ] **12. Run a real venue dress rehearsal.** Use ten physical team laptops, a host and projector on the hall's Wi-Fi for the intended event duration. Include help requests, different hints in one broadcast, pause/resume, reconnect, laptop transfer, end-of-room results, exports and sign-out. Record p95 update/hint latency (target under 3 seconds), lost/stale hints, duplicate charges and checkpoint/report discrepancies. This is the main remaining event-readiness gate. **Owner: event lead, volunteers and developer; effort L.** Evidence: [rehearsal gaps](rehearsal.md), [host guide](host-guide.md).

### P1 — devices and physical materials

- [ ] **13. Complete the real browser/device matrix.** Test actual Safari, Firefox, Edge/Windows and tablets/touch as relevant to the event, including live 3D and fallback, keyboard, zoom and reduced motion. Existing Chrome-on-one-Mac, WebKit-engine and non-3D runs do not cover this matrix. **Owner: QA/volunteers; effort M.** Evidence: all four game handoffs and [hub limits](handover.md).

- [ ] **14. Measure graphics and startup on weaker venue laptops.** Check cold asset loading, transitions, the first live 3D frame and sustained responsiveness, including battery-saving mode. Establish when to use `?no3d`, and pre-open heavy scenes before teams arrive. **Owner: QA/event technician; effort M.** Evidence: [Decoherence limits](../../Decoherence/developer/Decoherence-Verification.md), [Lost City risks](../../The%20Lost%20City/developer/behind-the-scenes/games/lost-city/HANDOFF.md), [vision's performance checks](../../VISION.md).

- [ ] **15. Check the actual projector from the back row.** Read the join code/QR, status/results, handwriting, graphs, small digits and captions at the intended resolution and lighting. **Owner: event technician; effort S.** Evidence: [rehearsal gaps](rehearsal.md) and game handoffs.

- [ ] **16. Physically print and assemble the player kits.** Check full-scale dimensions, clipping, small text, grayscale contrast, cutting/folding of Decoherence packets, and page release order for every game. Current rendered/PDF checks are not printer checks. **Owner: materials lead; effort M.** Evidence: game handoffs, [Decoherence verification](../../Decoherence/developer/Decoherence-Verification.md), [host guide](host-guide.md).

- [ ] **17. Play the slide decks in the actual presentation application.** Open them in PowerPoint, and Keynote if that is what the venue uses; run every slide and embedded film; check captions, fonts, notes and audience/staff boundaries. Check Lost City's two native coordinator charts specifically. **Owner: presenter; effort S–M.** Evidence: game handoffs and [Decoherence verification](../../Decoherence/developer/Decoherence-Verification.md).

- [ ] **18. Listen to the existing briefing films on the venue system.** Cabinet I and Decoherence explicitly say the audio was measured rather than listened to. Check balance and timing in the room and rehearse the caption/transcript fallback. **Owner: presenter/event technician; effort S.** Evidence: [Cabinet I handoff](../../The%20Cabinet%20of%20Light/developer/behind-the-scenes/games/cabinet-of-light/HANDOFF.md), [Decoherence verification](../../Decoherence/developer/Decoherence-Verification.md).

- [ ] **19. Rehearse the offline contingency and optional local-LAN hub.** Prepare the standalone files on event machines, practise reset/sign-out and the switch to unranked offline play, and verify staff inspectors never appear on a shared screen. If the local hub is the backup, test actual cross-device connectivity and the venue firewall; that setup has only been tried on one laptop. **Owner: event technician/host; effort M.** Evidence: [host guide, outage procedure](host-guide.md).

### P1/P2 — operating the service

- [x] **20. Verify that retention cleanup runs automatically.** Inspect a new scheduler-created `hub.purges` row the following morning; confirm the configured secret and schedule. Manual cleanup worked online, but automatic execution has not been observed. **P1; owner: maintainer; effort S plus overnight wait.** Evidence: [handover](handover.md), [staging checks](staging.md), [cron declaration](../vercel.json). **Done.** The live database has a row for every night from 26 to 31 December, written at 19:00 UTC by the scheduler.

- [ ] **21. Measure the first visit after at least an idle hour and rehearse waking the service before an event.** Measure page and database readiness, then repeat a short rehearsal from venue Wi-Fi. **P1; owner: maintainer/event technician; effort S plus idle time.** Evidence: [staging's open questions](staging.md).

- [ ] **22. Validate backup, restore and recovery against hosted infrastructure.** The tool and laptop restore are tested. Practise restoring into a separate empty hosted database, verify migrations/saves/results, and assign someone to keep private backups and export reports after events. Apply the documented backup-retention policy. **P1 before relying on remote recovery; owner: maintainer; effort M.** Evidence: [release recovery procedures](release.md), [handover migration status](handover.md).

- [ ] **23. Run a full-duration four-game automated rehearsal.** Both simulated clients and ten real browser contexts should exercise all four games for the intended window, including failures and reconciled exports. Only six-minute four-game runs are recorded; the previous 75-minute runs used three games. `TEN` and `WALK` tests are opt-in, so the ordinary browser command is not a long soak test. **P2, before claiming four-game endurance validation; owner: developer; effort M plus runtime.** Evidence: [rehearsals](rehearsal.md), [ten-browser test](../tests/e2e/ten.spec.ts), [slow walks](../tests/e2e/walk.spec.ts).

- [ ] **24. Reconcile provider usage with measured events and confirm the hosting plan suits the club.** Compare Vercel/Supabase dashboards with the repository's estimates, including four-game traffic and database egress. Recheck applicable provider terms/quotas when doing this task; this audit did not verify current terms. **P2, before capacity promises; owner: maintainer/committee; effort S.** Evidence: [usage estimates](rehearsal.md), [hosting questions](staging.md).

- [ ] **25. Validate multiple simultaneous rooms during an authorized real event before promising that capacity.** Local synthetic results do not prove production capacity. Follow the provider constraints in the operational guide; do not treat large production load tests as an already-authorized task. **Conditional P2; owner: maintainer/event lead; effort L.** Evidence: [internet rehearsal limits](rehearsal.md).

- [ ] **26. Transfer service ownership to a shared committee address and complete handover.** Assign responsible owners for accounts, secrets, hosting-code changes, billing/usage review, releases, backups and the next committee's access. **P2; owner: committee/maintainer; effort M.** Evidence: [handover next steps](handover.md), [staging guide](staging.md).

### P2 — documentation and development workflow

- [x] **27. Refresh stale documentation against the current source and actual deployment.** Cabinet I's manual still calls the existing event hub and scheduled hints “future”; its standalone ranking wording should be distinguished from hosted rankings. Lost City's handoff explicitly identifies an older review, facilitator book and result cards. Update or clearly label legacy material. Refresh production-status statements after deployment and reconcile stale test counts. Cabinet II's decision log also says the server repeat window is 1.5 seconds, while `again.ts` uses 500 ms. **Owner: maintainer/content lead; effort M.** Evidence: [Cabinet I manual](../../The%20Cabinet%20of%20Light/organiser/manual/latex/cabinet-of-light-organiser-manual.tex), [Lost City handoff](../../The%20Lost%20City/developer/behind-the-scenes/games/lost-city/HANDOFF.md), [decision log](../../The%20Cabinet%20of%20Light%20II/developer/behind-the-scenes/design-guide/decision-log.md), [repeat guard](../server/rules/again.ts). **Done.** Cabinet I's manual, the production statements, the test counts and the repeat window are corrected. Lost City's old review, facilitator book and result cards are not in this repository.

- [ ] **28. Update the host demo film when onboarding materials are refreshed.** The README correctly says it shows the earlier three-game, manual-admission flow. A replacement should demonstrate four games, default open admission and the current host controls. **Audit recommendation, not a blocker; owner: documentation lead; effort M.** Evidence: [README](../../README.md).

- [ ] **29. Add repeatable CI verification.** No tracked `.github` workflow was found. Automate generation, typecheck, hub tests, game/repository checks, build and artifact inspection; keep longer browser/rehearsal jobs separate and deployments explicitly controlled. This would catch stale-generation failures and make the documented checks reproducible. **Audit recommendation; owner: developer; effort M.** Evidence: [package scripts](../package.json), [release checklist](release.md).

### Conditional/P3 — decisions, not launch blockers

- [ ] **30. Author private puzzle variants if prizes or unseen competitive puzzles are required.** The mechanism is built and tested with an invented Decoherence variant; no real event variants exist. Keep them private, align all evidence/papers/hints with the revised puzzles, inspect the public bundle and playtest them. The current mechanism keeps public-edition pictures, so answers embedded in artwork require additional work. **Priority becomes P1 for a prize event; owner: game designers/developer; effort L.** Evidence: [private-variant procedure](release.md).

- [ ] **31. Enable real email-linked history only if wanted.** Configure a mail sender, auth settings and templates, then test real delivery, cross-device ownership and deletion. The existing code is deliberately disabled in production and tested using pretend mail. **Owner: maintainer; effort M.** Evidence: [staging, “No mails”](staging.md).

- [ ] **32. Decide whether Decoherence needs an explicit narrative link to the other eras.** The handoff raises this as an unresolved editorial choice; the game is already self-contained. **Owner: story lead; effort S.** Evidence: [Decoherence handoff, “Not done”](../../Decoherence/developer/behind-the-scenes/games/decoherence/HANDOFF.md).

- [ ] **33. Revisit Cabinet II's shared numeric mark only during an authorized puzzle revision.** A mark overlaps with Cabinet I, although the complete codes differ. The handoff records it and the brief constrained changing it. Synchronize the full puzzle/material set if changed. **Owner: game designer; effort M.** Evidence: [Cabinet II handoff](../../The%20Cabinet%20of%20Light%20II/developer/behind-the-scenes/games/cabinet-of-light-ii/HANDOFF.md).

- [ ] **34. Decide whether omitted Cabinet II presentation variants are still required.** The decision log records a requested audience-only deck, PDF, lightweight film and briefing stills, but delivers one deck plus film, silent film, captions and transcript instead. Treat this as a documented scope decision to confirm, not missing gameplay. **Owner: presenter/content lead; effort M if requested.** Evidence: [decision log, “Slides”](../../The%20Cabinet%20of%20Light%20II/developer/behind-the-scenes/design-guide/decision-log.md).

- [ ] **35. Add an alternate readable presentation of handwriting if playtests show a need.** Cabinet II intentionally omits a duplicate typed copy. Test it with users first; add a toggle or equivalent accessible presentation if necessary. **Owner: designer/developer; effort S–M.** Evidence: [decision log, “Her handwriting”](../../The%20Cabinet%20of%20Light%20II/developer/behind-the-scenes/design-guide/decision-log.md).

- [ ] **36. Revisit Decoherence voice performances only if that original creative requirement is retained.** The verification note says the plan requested two actors; the delivered film uses captions and no voices. This is a conscious present limitation, not an unfinished game engine. **Owner: creative lead; effort M–L.** Evidence: [verification, “Known limits”](../../Decoherence/developer/Decoherence-Verification.md).

- [ ] **37. Reconsider access-management limits only if operating needs change.** Hosts intentionally share one code; individuals cannot be revoked separately. Explorer recovery codes are stable and cannot individually be revoked. A future requirement for separate host accounts or recovery-code rotation would need new implementation; it is not an uncompleted part of the agreed current workflow. **Audit recommendation; owner: product lead/developer; effort M–L.** Evidence: [handover limits and decisions](handover.md).

## Deliberately outside the current backlog

The handover explicitly defers individual-student analytics, public/global rankings, live video, open chat and AI coaching. Realtime transport is also conditional on measured need: the current two-second polling is implemented and tested. A combined multi-room dashboard is not present, but the current host workflow uses separate room views. These should not be reported as half-built promises.

Cabinet II's silent gameplay, overtime ending, compact selection card and self-contained story are documented design decisions. They do not need replacement simply because an earlier brief asked for different presentation.

## Suggested order

1. Correct the overtime UI and verification prerequisites; refresh the relevant instructions.
2. Prepare staging and the controlled release of the already-implemented fourth game and fixes.
3. Run fresh-player tests and the full venue rehearsal; calibrate timings and materials from the observations.
4. Confirm cleanup, recovery, service ownership and measured capacity before the public event.
5. Take on private variants or other conditional items only when the event format requires them.
