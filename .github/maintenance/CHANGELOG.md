# Changelog

## 1.3.14 — Auto-Cards turn coordination

- Keeps typed actions in the story while Auto-Cards scans for titles and processes memories. Automatic card generation and memory compression use a later Continue.
- Queues the automatic card announcement when private generation starts. Auto-Cards still shows its normal progress and completion messages.

## 1.3.13 — SAL + Inner Self review fixes

- Follow-up: hide failed planning previews from combined-package story history; reset the Optimized Context diagnostic when the flag is absent; safeguard explicitly labelled numbered player notes and ambiguous numbered blocks. Add longer typed-play and diagnostic regressions.

- Auto-Cards now reads the story and updates normally on typed turns. Only private Auto-Cards work that would replace a typed player action is postponed. Previously every typed turn paused Auto-Cards completely, so players who rarely pressed Continue got no new cards.
- In the combined package, `/sal status` shows how many possibilities exist instead of listing them. Status text is saved in story history, and Inner Self could treat an NPC named only in a possibility as present in the story. SAL-only status still lists the arc.
- Beat removal now deletes only the oldest numbered possibility. Notes written into the `Current Story Arc` card are kept, and SAL no longer rewrites a manual card with its own header.
- `/sal status` reports AI Dungeon's Optimized Context setting when the platform exposes it. Optimized Context is unsupported. Keep it disabled.
- 160 local tests passed across both packages on Node.js 24.12.0. Live AI Dungeon acceptance remains pending, including Auto-Cards generation during extended typed play.

## 1.3.12 — reliability update (draft)

- Reject duplicate or trivial generated possibilities and preserve the existing arc when fewer than five usable unique ideas remain.
- Prefer numbered line boundaries over inline markers; avoid interpreting clock times or decimals as list numbers and omit common closing remarks.
- Apply the existing player-first rules at context injection, even after manual Story Card edits; retain existing saved cards and pacing.
- Add regression coverage for both packages. Live AI Dungeon acceptance remains outstanding.

## 1.3.11 — combined coordination update (2026-11-01)

- Integrates the reviewed v1.3.9 release candidate into v1.3.10 without losing player-priority guidance placement, compact notices, or saved-arc pacing.
- Keeps Inner Self NPC thought-and-story calls narrative: NPC memories can update while SAL guidance remains present and SAL counts the visible story turn.
- Defers private Auto-Cards work for typed actions and isolates SAL planning/status calls from NPC memory updates.
- Reserves story context before optional guidance; restores a trimmed Recent Story heading after retained memory and tolerates stale memory-length metadata when the heading is present.
- Preserves arc pacing on existing v1.3.10 adventures and on failed saves; only confirmed removal writes advance the beat counter.
- Labels SAL possibilities as future options rather than completed events or shared NPC knowledge.
- Retains the release candidate's persistence rollback, parser bounds, settings validation, stop/disable handling, vendor memory fixes, documentation, and CI.
- Adds 29 integration regressions to the inherited 106-test suite; 135 local tests pass. Live AI Dungeon acceptance testing remains outstanding.

## 1.3.10 — player-action priority

- Moved optional guidance before Recent Story so the latest player action stays after the arc guidance.
- Added compact refresh notices and preserved the Recent Story heading during long-context trimming.
- Based beat removal on the saved arc's turn and extended pacing for partial arcs.

## 1.3.9 — release candidate (not yet tagged)

### Fixed

- Separated queued SAL planning from Output capture so a due planning event cannot consume a model response before the private planning prompt runs.
- Cancels queued, active, and deferred SAL planning when SAL is disabled.
- Rolls SAL state back when a `Current Story Arc` write fails, preventing state/card desynchronization.
- Rejects non-string JSON values during arc parsing.
- Preserves room for the newest base/player context when injected SAL guidance is larger than the available context window.
- Prevents multiline parser normalization from treating a trailing word such as `idea` on one line as the label for the next numbered item.
- Correctly treats Inner Self “thought + story continuation” output as a normal narrative turn.
- Protects typed player actions from enabled Auto-Cards private work by postponing the background event for one turn.
- Narrows a bundled Auto-Cards memory-cleanup expression that could discard valid prose through the final colon.

- Stops arc-item removal while disabled and ignores invisible thought-only outputs when counting story turns.
- Recognizes zero-width Continue input; keeps Input nonempty for Phoenix.
- Repairs malformed SAL state and defensively handles malformed imported card fields.
- Verifies fallback card writes instead of claiming success when a helper does nothing; rediscovers newly created cards by key.
- Cancels a stopped refresh for a full interval and prevents capture from partially clipped planning prompts.
- Preserves longer Auto-Cards delays and its forced-install flag; exempts explicit `/ac` commands.
- Corrects a second Auto-Cards memory bug caused by conditional-operator precedence.
- Preserves settings comments and validates whole assignment values; adds optional debug logging and generated-data limits.

### Added

- Node regression/integration test harness with no runtime dependencies.
- GitHub Actions CI for pull requests, `main`, and release branches.
- Minimal, beginner, and advanced installation examples.
- Troubleshooting, architecture, contribution, and AI Dungeon live-test documentation.

### Changed

- Synchronized SAL version markers across the standalone package.
- Expanded the root and package READMEs for public installation and recovery.

## 1.3.8

- Persisted SAL arcs through live Story Card objects.
- Added/expanded Story Card recovery and planning diagnostics.
- Improved acceptance of partial 5–8-item arc results and avoided rapid automatic retry loops.
