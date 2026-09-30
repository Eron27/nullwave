# CLAUDE.md – NULLWAVE: LAST SIGNAL

Arbeitsgrundlage für Claude-Code-Sessions. Spieleranleitung und Feature-Liste stehen in `README.md` / `README.de.md`, hier steht nur, was man zum Entwickeln wissen muss. Der User schreibt Deutsch, Antworten auf Deutsch.

---

# Projektübersicht

**Ziel:** Ein fertiges, poliertes 2D-Top-down-Action-Roguelite im Cyberpunk-Stil, das ohne Installation im Browser läuft (Doppelklick auf `index.html` genügt). Ein Run dauert ~30 min: 6 Bezirke, 5 Bosse (Bezirk 04 hat 4 Elite-Hüter statt Boss), Meta-Progression über Data Shards. Repo: `github.com/Eron27/nullwave`, Branch `main`.

**Technologien:**
- Vanilla JavaScript (`'use strict'`), klassische `<script>`-Tags, **keine Module, kein Build, keine Dependencies, kein `package.json`**
- Canvas 2D für alles im Spiel, DOM + CSS für Menüs und Overlays
- WebAudio: Soundeffekte und adaptive Musik werden zur Laufzeit erzeugt (`assets/audio` und `assets/fonts` sind absichtlich leer)
- Persistenz nur `localStorage`

**Architektur in einem Satz:** Globale Singletons (Objektliterale) plus Datentabellen (`*_DEFS`), orchestriert vom zentralen Objekt `Game`, das sich selbst als `g` an die Subsysteme reicht (`update(dt, g)`).

---

# Entwicklungsregeln

## Unveränderlich (nur nach ausdrücklicher Rückfrage)
- **`file://`-Start muss funktionieren.** Deshalb keine ES-Module (Browser blockieren sie unter `file://`), kein Bundler, kein TypeScript-Build, keine npm-Abhängigkeiten im Spiel.
- **Speicherformat:** Keys `nullwave.save.v1`, `nullwave.run.v1`, `nullwave.splash.v1`; Save-/Snapshot-`version: 1`. Felder nur **hinzufügen** (mit Default in `SaveSystem.defaults()` bzw. sicherem Fallback beim Laden). Versionssprung nur mit Migration und Test. Spielerfortschritt darf nie verloren gehen.
- Legacy-Migration von `neonAbyssLastSignal.*` und Import-Codes mit Präfix `NA1-` (`app: 'nullwave' | 'neonAbyss'`) bleiben lesbar.
- **Script-Reihenfolge in `index.html` ist die Abhängigkeitsreihenfolge.** Neue Datei → neues `<script>` an der richtigen Stelle.
- Englisch ist Quellsprache im Code und in `index.html`, Deutsch lebt ausschließlich in `js/i18n.js`.
- **Content Security Policy** im `<head>` von `index.html`: nur eigene Dateien (`'self'` plus `file:` für den Doppelklick-Start), Bilder zusätzlich als `data:` (Canvas-Icons), Styles auch inline (`style="…"`). Keine Inline-Scripts, keine `on…=`-Handler, kein `eval`/`new Function`, keine Anfragen an fremde Seiten. Neue Ressourcenarten (Fonts, Audio-Dateien, Worker) brauchen eine Anpassung der CSP.
- Bestehende Performance-Mechanismen (Qualitätsstufen, AUTO-Governor, Power Saver standardmäßig an, `*_FX_FPS = 60`, Pools, gedeckelte Caches) nicht entfernen oder umgehen, ohne vorher/nachher zu benchmarken.

## Coding Standards
- Stil der Umgebung übernehmen: 2 Spaces, Semikolons, einfache Anführungszeichen, `const` bevorzugt.
- Kommentare kurz, englisch, klein geschrieben, sie erklären das **Warum**, nicht das Was.
- Neue Inhalte als Daten in die passende `*_DEFS`-Tabelle; Verhalten über vorhandene Tabellen nach Typ (`AI[type]`, `SHAPES[type]`, `Contracts.setup_<id>`/`tick_<id>`, `BOSS_CLASSES`).
- Keine Allokationen in Hot-Paths (pro Bild / pro Treffer): keine neuen Objekt-/Array-Literale, `map/filter/slice`, Closures, `save/restore` pro Objekt. Vorbild: `Enemies.draw`, `Particles.draw`.
- In Draw-Funktionen heißt der Canvas-Kontext oft `g`, in Update-Funktionen ist `g` das `Game`. Beim Lesen beachten, bei neuem Code `ctx` für den Kontext bevorzugen.
- IDs aus Save/Import immer mit `Object.hasOwn(TABLE, id)` prüfen, nicht mit `TABLE[id]` (erbt `constructor` usw.). Zahlen aus Save/Import klemmen, JSON-Objekte ohne `__proto__`-Key kopieren.
- In den Zustand `playing` nur über `Game.setPlaying()` wechseln (verbraucht die Taste, die den Screen schloss). Gespeicherte oder importierte Runs nur über `SaveSystem.validRun()` akzeptieren.
- `Player.recalc` liest die globale `Game.run`: vor `new Player(...)` muss `Game.run` schon der richtige Run sein.
- Bewusste Vereinfachungen mit Grenze markieren: `// ponytail: <Grenze>, <Auslöser für Upgrade>`.

## Texte, Zahlen, Begriffe
- Jeder neue UI-Text in **beiden** Sprachen (EN im Code/HTML, DE in `STRINGS_DE` / `DATA_DE`).
- Zahlen in Kartentexten müssen der Wirkung im Code entsprechen (am Code nachrechnen). Falsche Zahlen gelten als Bug.
- `README.md` und `README.de.md` immer gemeinsam pflegen, Zählungen (Waffen, Upgrades, Achievements …) aktuell halten.
- Feste deutsche Begriffe: **Bezirk** (nicht Distrikt), **Auftrag / Auftragssignal** (nicht Beacon), „Panzerung“ nur für den Panzerungswert, „Modell“ statt „Rahmen“, Du-Form.

## Commits
- Betreff auf Deutsch, Umlaute als ae/oe/ue, knapp. Body erklärt das Warum, bei Balancing/Performance mit Messwerten (vorher → nachher, Seed, Benchmark).
- Nur committen, wenn der User es verlangt.

---

# Architektur

## Schichten (= Script-Reihenfolge)
| Schicht | Dateien |
|---|---|
| Basis | `utils` · `i18n` · `input` · `audio` · `saveSystem` · `quality` |
| Effekte | `particles` (Particles, Glow, FloatText) |
| Meta | `progression` |
| Welt & Simulation | `world` · `hazards` · `projectiles` · `player` · `weapons` · `chassis` · `armory` · `upgrades` · `contracts` · `anomalies` · `enemies` · `bosses` |
| Oberfläche | `splash` · `ui` |
| Orchestrierung | `game` (startet über `window.load` → `Game.boot`) |

## Zentrale Systeme
- **Hauptschleife** `Game.loop`: FPS-Limit gegen idealen Zeitplan, `dt` auf 1/30 s gedeckelt → `update` → `render` → `Governor.record/update`. Fehler werden gefangen und pro Text nur einmal geloggt, das Spiel läuft weiter.
- **Zustände** `Game.state`: `menu`, `playing`, `paused`, `levelup`, `transition`, `results`. Alle Wege nach `playing` (Start, Pause, Karte, Bezirkswechsel) laufen über `Game.setPlaying()`.
- **Pro Bild** (`Game.updatePlaying`): World → Player → Director (Spawns) → Contracts → Enemies → Grid → Projectiles → Wells → Explosions → Hazards → Pickups → Arena/Portal/BossDeath → Fx → Particles → FloatText → Camera, danach Anomalie-, Level-up- oder Cache-Auswahl.
- **Kampf:** Projectiles → `Game.projectileHit` → **`Game.damageEnemy`** (wertet alle Upgrade-Procs aus) → `killEnemy` (Contracts.onKill, Drops, Kettenexplosionen, Streak).
- **Upgrades:** XP → `levelQueue` → `openLevelUp` → `UI.showLevelUp` → `chooseCard` → `Upgrades.apply` → **`Player.recalc`** (berechnet alle Stats aus Charakter, Meta, Upgrades und Anomalie-Boni).
- **Run-Persistenz:** `Game.snapshot` → `SaveSystem.saveRun` (bei Pause, Tabwechsel, `pagehide`, Bezirksstart). Der Snapshot enthält neben Run und Figur auch `levelQueue`, `pendingChest`, `pendingAnomaly` und `bossHitTaken`. Laden: `resumeRun` → `restoreRunState` (whitelistet Anomalien und Boon-Keys, klemmt Zahlen) → `loadDistrict(i, {resume: true})`, das die Anomalie des Bezirks behält; ein auf dem Bezirkswechsel gespeicherter Run betritt den nächsten Bezirk wie durch das Tor. Shards werden erst in `endRun` → `Progression.finishRun` gutgeschrieben.
- **i18n:** `Lang.t(key, vars)` für Texte; `Lang.applyData()` **schreibt Übersetzungen direkt in die Datentabellen** (`WEAPON_DEFS`, `UPGRADE_DEFS`, …, Englisch gecacht in `def._en`) und läuft beim Start und bei jedem Sprachwechsel.
- **Zielen:** Das Ziel folgt nur einem Cursor außerhalb von `max(AIM_DEADZONE = 36 px, 2 × cam.lag)` (`Player.update`); das verhindert Zielen durch Kreise um einen mittigen Cursor. `cam.lag` muss deshalb der echte Kamera-Nachlauf sein: `updateCamera` verfolgt ein auf den Kartenrand begrenztes Ziel.
- **Qualität:** `Governor` (`quality.js`) misst späte Frames und CPU-Zeit und schaltet 7 Effektstufen und die Renderauflösung. `Refresh` misst die echte Bildrate.

## Modulbeziehungen (Graph-Analyse, Stand 2026-09-21)
- `Game` nutzt alle anderen Module und ist zugleich **Service-Bibliothek**: Subsysteme rufen `g.damageEnemy`, `g.shake`, `g.banner`, `g.spawnPickup`, `g.bossDmg` usw. zurück und lesen `g.run`, `g.player`, `g.boss`, `g.arena` direkt. Diese Felder sind eine ungeschriebene Schnittstelle, Umbenennungen brechen erst zur Laufzeit.
- 18 von 21 Modulen bilden einen Abhängigkeitszyklus. Nur `utils`, `audio`, `saveSystem` sind saubere Blätter.
- Stärkste Rückkopplungen zu `game`: bosses ×93, ui ×52, contracts ×48, player ×39, enemies ×35.
- Meistgenutzte Querschnittsdienste: `Lang.t`, `AudioSys.play`, `U.*`, `Particles`/`Glow`.
- `UI` ↔ `Game` sind wechselseitig gekoppelt; `UI.action` nimmt alle `data-action`-Klicks aus `index.html` entgegen.
- `Player.recalc` liest die globale `Game.run` statt eines Parameters; `startRun` und `resumeRun` setzen deshalb den Run vor der Figur.

---

# Wichtige Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Alle Menü-Screens (`data-screen`), Buttons mit `data-action`, Script-Reihenfolge |
| `js/game.js` | God-Object `Game`: Loop, Run-Lebenszyklus, Snapshot/Resume, Director/Spawns, Kampf, Pickups, Rendering, Benchmark, Debug-Tasten |
| `js/ui.js` | `UI`: Menüs, Level-up-Karten, HUD (Canvas), Einstellungen, Export/Import; `Icons` für Kartensymbole |
| `js/player.js` | `Player`: Bewegung, Dash, Fähigkeiten, Schaden; `recalc()` enthält die **Wirkung** aller Upgrades |
| `js/upgrades.js` | `UPGRADE_DEFS` (Texte, Seltenheit, `req`), Overdrive/Mastery-Generierung, `Upgrades.roll/apply` |
| `js/weapons.js` | `WEAPON_DEFS`, Klasse `Weapon`, Schussmuster und Evolutionen; Schüsse starten spielerisch wie früher auf der Ziellinie, nur die Darstellung beginnt an der Mündung (`vox/voy/vt`, `tests/muzzle.test.js`) |
| `js/chassis.js` | Aussehen der Spielfigur: `CHASSIS_DEFS` pro Charakter, 8 Modelle (MK I–VIII ab Stufe 5, 10 … 35), Aufbau-Animation, Deflektorschild; Körper einmal pro Stufe vorgerendert |
| `js/armory.js` | Waffenmodelle am Chassis (`ARMORY_MOUNTS`, pro Waffe/Stufe/Evolution vorgerendert), Rückstoß und Ladeanzeige live |
| `js/enemies.js` | `ENEMY_DEFS`, `AI[type]`, `SHAPES[type]`, `Enemies` (Spawn, Separation per Zellliste, gebündeltes Zeichnen) |
| `js/bosses.js` | `BossBase` + Warden, SwarmMind, Conductor, Halo, NullBoss; `BOSS_DEFS`, `BOSS_CLASSES` |
| `js/world.js` | `DISTRICTS` (Dauer, Spawn-Tabellen, Events, Elites, Boss), Kartengenerierung pro Bezirk, Boden/Deko/Wetter |
| `js/contracts.js` / `js/anomalies.js` | Optionale Aufträge (`setup_`/`tick_`-Methoden) / Signalanomalien (`mods` = Kosten im Bezirk, `boons` = Run-Bonus) |
| `js/progression.js` | Charaktere, Fähigkeiten, Meta-Upgrades, Achievements, `finishRun` (Belohnung) |
| `js/saveSystem.js` | Load/Save, `merge` + `sanitize`, Migrationen, Export/Import-Code |
| `js/quality.js` | Qualitätsstufen, Power Saver, `Governor`, `Refresh` |
| `js/i18n.js` | `STRINGS_EN/DE`, `DATA_DE`, `CATS_DE`, `Lang` |
| `js/splash.js` | Wechselnde Titelsprüche (276 Zeilen `[de, en, mood]`, Farbe nach Stimmung, dynamische Zeilen aus Stats/Uhrzeit, „Bag“-Rotation; ID = Hash des **englischen** Texts) |
| `js/utils.js` | `U` (Mathe), `makeRng(seed)`, `SpatialGrid`, `Coroutine`, `VIEW_W/H`, Fonts, `RARITY` |
| `tests/` | `helpers.js` (lädt die Scripts in `node:vm`), `*.test.js` für Save, i18n, Upgrades, Kartentexte, Fortsetzen, Nochmal, Import, Aufgeben, Zielen |
| `jsconfig.json` | Fasst `js/*.js` für den TypeScript-Server zusammen, damit Serena/Editor Verweise über Dateien finden. Keine Typprüfung, kein Build |
| `.github/workflows/test.yml` | CI: `node --test` bei jedem Push und Pull Request |

---

# Bekannte Probleme (Stand 2026-09-22, nach dem Fixen hier austragen)

## Bewusst so gelassen
- Splash-Rotation (`nullwave.splash.v1`) ist nicht Teil von Export/Import: kein Fortschritt. Zurücksetzen löscht sie.
- `stats.size`/`area` und `projSpeed`/`range` haben heute dieselbe Formel, sind aber verschiedene Werte (Projektilgröße vs. Fläche, Tempo vs. Reichweite).
- `exportCode` liest den Run über `loadRun()` und entfernt dabei einen beschädigten Run-Key.

## Technische Schulden (im Code mit `// ponytail:` markiert, Liste per `ponytail-debt`)
- `Game` als God-Object (Loop, Run-Ablauf, Kampf, Pickups, Effekte, Rendering) und Service-Bibliothek zugleich.
- Upgrade-Zahlen an mehreren Stellen: Text (`upgrades.js`, `DATA_DE`), Wirkung (`Player.recalc`, Procs in `damageEnemy`/`killEnemy`, `onPick`), READMEs. `tests/cards.test.js` prüft nur die `recalc`-Werte und die Anomalie-Boni. Splash-Zeilen zitieren Balancing-Zahlen.
- Gameplay nutzt `Math.random` direkt; nur die Kartengenerierung ist geseedet (Tests setzen `Math.random` im vm-Kontext).
- `Lang.applyData` schreibt Übersetzungen in die Datentabellen anderer Module.
- graphify-AST sieht keine Methoden in Objektliteralen und keine dateiübergreifenden Aufrufe (braucht eine ergänzende Extraktion).

## Performance (kein akutes Problem)
Gemessen bei 1080p, höchster Stufe: CPU p50 1,3–2,1 ms pro Bild in allen Bezirken (Budget bei 120 Hz: 8,3 ms), 27-min-Soak ohne Leck. Seit 2026-09-29: Boden liegt als Kachel-Atlas vor (~12 MB bei 1080p, Menü-Skyline wird im Run freigegeben), Canvas-Aufrufe pro Bild dadurch 15–30 % weniger. Offen: Boss-Zeichnung kostet seit dem Redesign 2–4× (ca. 1 ms; die fünf größten Auren wurden danach um 30–50 % Fläche verkleinert), p95 im Headless-Benchmark schwankt durch das Nachzeichnen von Boden-Kacheln; Spieler-Projektile weiter einzeln gezeichnet.

---

# Entwicklungsworkflow

## Vorgehen bei jeder Änderung
1. Betroffenen Code vollständig lesen und den echten Ablauf verfolgen (Aufrufer per grep finden, dateiübergreifende Referenzen zeigt Serena nicht an).
2. Kleinste Lösung wählen, die Ursache statt Symptom behebt; vorhandene Helfer (`U`, `Particles`, `Hazards`, `Lang.t`) wiederverwenden.
3. Bei Bugs: erst einen Test/Reproduzierer, der fehlschlägt, dann der Fix.
4. Texte EN + DE, Zahlen gegen Code prüfen, beide READMEs aktualisieren.
5. Verifizieren (siehe unten), dann erst melden. Nichts als erledigt melden, was nicht geprüft ist.

## Checkliste: neuen Inhalt hinzufügen
| Inhalt | Anfassen |
|---|---|
| Upgrade | `UPGRADE_DEFS` (Text, `rarity`, `max`, `icon`, `req`) · Wirkung in `Player.recalc` oder als Proc in `damageEnemy`/`killEnemy` · `DATA_DE.upgrades` · ggf. neues Icon in `Icons.draw` · READMEs (Anzahl) |
| Waffe | `WEAPON_DEFS` + Evolution · `WEAPON_UNLOCK_COSTS` · `DATA_DE.weapons` · READMEs |
| Gegner | `ENEMY_DEFS` · `AI[type]` · `SHAPES[type]` · Spawn-Tabellen in `DISTRICTS` · `DATA_DE.enemies` |
| Boss | Klasse in `bosses.js` + `BOSS_DEFS` + `BOSS_CLASSES` · `DISTRICTS[i].boss` · **`SaveSystem.defaults().bosses`** (sonst gehen Kills verloren) · Achievements/Charakter-Unlocks in `progression.js` · `DATA_DE.bosses` |
| Auftrag | `CONTRACT_DEFS` · `Contracts.setup_<id>` / `tick_<id>` · `ct.*`-Keys EN + DE · README-Tabelle |
| Anomalie | `ANOMALY_DEFS` (`mods`, `boons`) · `Anomalies.mod(g, key)` an der wirkenden Stelle · neuer Boon-Key auch in die **Whitelist in `restoreRunState`** und in `Player.recalc` · `anom.*`-Keys EN + DE · README-Tabelle |
| Einstellung | `SaveSystem.defaults().settings` · `sanitize` · Markup in `index.html` · `UI.build_settings`/`setSetting` · `Game.applySettings` · `dom.*`-Keys DE |
| Achievement / Meta-Upgrade | `ACHIEVEMENTS` / `META_UPGRADES` in `progression.js` · `DATA_DE` · READMEs (Anzahl) |

## Verifizieren
- **Vorschau:** `.claude/launch.json` liegt im Elternordner (`/Users/eron/GitHub/.claude/launch.json`), Konfiguration `nullwave` = `python3 -m http.server 8765`. `window.NA` ist `Game` und lässt sich per JS steuern, z. B. `NA.startRun(); NA.loadDistrict(1); NA.resumeRun(NA.snapshot())`.
- **Debug-Tasten** mit `?debug`: B Boss, N Bezirk/Boss erledigt, H 10 % Bossschaden, L Level, K Gegner weg, G God-Mode.
- **Benchmark:** `?debug&bench` (feste Seeds und Zeitschritte, Ergebnis in `window.benchResult`); `&scenes=0,2,3,4,5&w=1920` deckt alle teuren Bezirke ab. Bei Render-Änderungen vorher/nachher messen und in den Commit schreiben.
- **Balancing:** geseedete Simulation (`makeRng(seed)`), Zahlen vorher/nachher in den Commit.
- Eigene Tests/Soaks schreiben in den localStorage der Vorschau-Origin; `file://` und `localhost` haben getrennte Saves. Nach Code-Änderungen die Scripts ohne Cache neu laden (`fetch('js/x.js', {cache: 'reload'})`, dann Reload), sonst testet man alten Code.
- **Tests:** `node --test` im Repo-Root (Node ≥ 22, ~0,7 s). `tests/helpers.js` → `load({ seed, storage })` gibt `{ run }`; Singletons per `run('Game')`, Reload simulieren mit neuem `load({ storage })` auf derselben Map. Nur Logik testen, nie Zeichnen. Jeder Bug bekommt einen Test, der vor dem Fix fehlschlägt.

---

# Zukünftige Planung

## Nächste Schritte
0. Story-Kampagne pro Unit umsetzen: Konzept in `docs/story-konzept.md`, Datenschema in `docs/story-datenschema.md` (aus Budgetgründen gestoppt).
1. CSP in Firefox testen (`file://` und `http://`); in Chrome und Safari/WebKit geprüft, Firefox war nicht installiert. Prüfen: Spiel startet per Doppelklick, keine „Content Security Policy“-Meldungen in der Konsole.

Erledigt am 2026-09-29/30: Chassis mit 8 Modellen (MK I–VIII) und Aufbau-Animation, MK-Banner, Deflektorschild als Waben-Blase, Waffenmodelle am Bot (`armory.js`, Schüsse nur visuell ab Mündung), Gegner-Redesign mit Bezirks-Stilen, Boss-Redesign, Bezirks-Optik mit Boden-Atlas (4K-Fix: `FLOOR_MAX_S`, Ring-Vorzeichnen), Spielgefühl (Kill-/Pickup-Effekte, Karten-Animationen), Menü (Sprüche nach Stimmung, Menü-Sounds-Schalter), Tastenbelegung + Vollbild auf U, variierende Waffen-Sounds, Zwischenfälle pro Bezirk (`runIncident`, `Hazards.train`), feste Auflösung als Obergrenze für AUTO. Offen: Story-Kampagne (`docs/`), Boss-Zeichnung ~1 ms optimieren, echte GPU-Messung auf M3/4K/180 Hz.

Erledigt am 2026-09-21/22: Splash-Feature, `jsconfig.json`, Tests + CI, Anomalie-Resume, „Nochmal“-Boni, Import-Verlust und -Härtung, Aufgeben im Sieg, `setPlaying`, Benchmark nur mit `?debug` und mit Bezirk 4/5, Bossname im HUD, Export-Hinweis, HP-Zahlen aus `ENEMY_DEFS`, toter Anomalie-Text, `explode`-Duplikat, Ziel blieb am Kartenrand hängen (Kamera-Nachlauf, `tests/aim.test.js`), Content Security Policy.

## Mit Auslöser (erst dann umsetzen)
| Vorhaben | Auslöser |
|---|---|
| Upgrade-Werte als Daten + Platzhalter im Text, Test „Text = Wirkung“; Gegner-HP-Zahlen aus `ENEMY_DEFS` ableiten | nächste Balancing-Runde |
| Kampfcode als `Combat` aus `Game` lösen (danach Director/Spawns) | nächstes größeres Kampf-Feature oder `game.js` > ~2600 Zeilen |
| JSDoc + `// @ts-check` pro Datei | erstes schmerzhaftes Umbenennen über mehrere Dateien |
| `UI.action` als Handler-Tabelle | mehr als ~60 Fälle |
| i18n von den Datentabellen trennen | dritte Sprache |
| Eigener Zufallsgenerator mit Seed pro Run | Replays, Daily Runs oder Balancing-Tests mit Bot |
| Performance: Projektile bündeln, Boden als Kacheln vorrendern, Hindernisse in zwei Durchgängen | Benchmark-p95 > 4 ms auf Zielhardware oder Berichte von schwachen Geräten |
| CSP-Meta-Tag | vorher `file://` in Chrome, Firefox und Safari testen |

## Bewusst nicht geplant
ES-Module, Bundler, TypeScript-Build, Frameworks, ECS-Umbau, Event-Bus, DI-Container, State-Machine-Bibliothek. Grund: brechen den `file://`-Start oder lösen kein vorhandenes Problem.
