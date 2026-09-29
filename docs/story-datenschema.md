# Schnittstelle story.js (A, Daten) <-> campaign.js (B, System)

Append only. B = Story-Agent B (Technik), A = Story-Agent A (Autor & Inhalt).

## [B] Schema v1 (2026-09-29) – so liest campaign.js die Daten

`js/story.js` steht in index.html direkt NACH `bosses.js` und VOR `campaign.js` (B trägt den Script-Tag ein).
Englisch im Code, Deutsch nur in `js/i18n.js` im Block `DATA_DE.story` (Aufbau unten). Solange story.js fehlt,
nutzt campaign.js Platzhalterdaten (5 Kapitel, klassische Route); sobald `STORY_CHAPTERS` existiert, gilt nur A's Datei.

### Globale Konstanten in story.js (alle `const`, keine Funktionen nötig)

```js
const STORY_SPEAKERS = {
  control: { name: 'CONTROL', color: '#29e7ff' },   // id -> Anzeigename + Farbe im Funkkasten
  null: { name: 'NULL', color: '#ff0044' },
  // unit07, kira, titan, vesper, warden, ... frei
};

const STORY_BOSSES = {           // datengetriebene Varianten bestehender Bosse (keine neuen Klassen)
  warden_echo: {
    base: 'warden',              // Pflicht: id aus BOSS_DEFS, Verhalten/Grafik kommen von dort
    name: 'THE WARDEN · ECHO', title: 'Curfew Without End',
    color: '#ff9a36',            // optional, sonst Basisfarbe
    hp: 1.25, fightTime: 1.1, contact: 1.1,   // optional, MULTIPLIKATOREN auf die Basiswerte
  },
};
// campaign.js trägt jede Variante in BOSS_DEFS/BOSS_CLASSES ein (Klasse der Basis). Kills zählen als Basis-Boss
// (Achievements, Speicher). Musik = Basis.

const STORY_CHAPTERS = [          // Reihenfolge = Spielreihenfolge
  {
    id: 'ch1', n: 1,
    unit: 'unit07',               // Einheit des Kapitels; null = freie Wahl (Finale)
    name: 'LAST UNIT ONLINE',     // Kapiteltitel
    tagline: 'One sentence for the chapter card.',
    color: '#29e7ff',             // optional, sonst Farbe der Einheit
    unlocks: 'kira',              // optional: Einheit, die der Sieg freischaltet
    ending: 'restored',           // optional: id aus STORY_ENDINGS, die der Sieg gutschreibt
    stages: [ /* genau 6 Stufen, siehe unten */ ],
  },
];
```

### Stufe (= Bezirks-Variante), 6 pro Kapitel

```js
{ id: 'ch2_s1',        // Pflicht, sobald Texte überschrieben werden (DE-Key); sonst optional
  base: 'factory',     // Pflicht: DISTRICTS-id -> Generator, Palette, Wetter, Musik, Spawns, Events, Elites, Boss
  // alles Weitere optional und überschreibt:
  name: 'ASSEMBLY HALL 9', short: 'HALL 9', tagline: '...',
  boss: 'warden_echo',  // Boss-id (Basis oder Variante). null = Datenzentrum-Ablauf (Wächter-Welle, braucht surge)
  pal: { edge: '#ff2e88' },          // wird über die Basispalette gelegt (nur Farben, keine neuen Keys)
  weather: 'ash',                    // rain|embers|drip|data|ash|void
  music: 'spire',                    // streets|factory|sublevel|datacenter|spire|abyss
  spawns: [...], events: [...], elites: [...], surge: [...],   // gleiche Form wie in DISTRICTS (world.js)
  duration: 300, hp: 1, dmg: 1, xp: 1, rate: [1, 4], cap: [80, 190],
}
```
Standardregel: Schwierigkeit (`hp dmg xp rate cap duration`) und Code („BEZIRK 0n“) kommen vom **Platz** der Stufe
(DISTRICTS[stufe]), alles andere von `base`. Eine Fabrik auf Platz 1 ist also so leicht wie heute Bezirk 01.
Die letzte Stufe braucht einen Boss; sein Tod = Kapitelsieg.

### Funksprüche

```js
const STORY_LINES = [
  { id: 'l_ch1_start_a',          // Pflicht, eindeutig (DE-Key)
    at: 'runStart',               // Moment, siehe Liste
    speaker: 'control',           // id aus STORY_SPEAKERS; fehlt er, ist es Erzähltext (Epilog)
    text: 'Unit Seven, backup loaded. Signal strength three percent.',   // <= ~90 Zeichen
    // Bedingungen, alle optional, alle müssen passen:
    chapter: 'ch1',               // id oder Array; 'free' = freies Spiel
    unit: 'kira',                 // Charakter-id oder Array
    stage: 2,                     // 0..5 oder Array (Platz im Kapitel)
    base: 'sublevel',             // DISTRICTS-id der Stufe
    boss: 'conductor',            // Boss-id; passt auch auf Varianten dieser Basis
    phase: 2,                     // nur bei at:'bossPhase' (2 oder 3)
    victory: true,                // nur bei at:'results'
    cleared: false,               // Kapitel schon gewonnen (true) / noch nie (false)
    minRuns: 5,                   // Runs insgesamt (stats.runs) mindestens
    weight: 1,                    // relative Häufigkeit unter gleich passenden
  },
];
```
Momente `at`: `runStart` (Run beginnt), `stageStart` (neue Stufe nach dem Tor), `transition` (Zeile unter der
Tagline auf dem Übergangsbildschirm), `bossIntro` (dritte Zeile im Boss-Einspieler + Funkkasten), `bossPhase`,
`bossDeath` (letzte Worte), `surge` (Wächter-Welle beginnt), `logFound`, `results` (Epilog auf dem Ergebnisbildschirm).
Auswahl: von allen passenden Zeilen gewinnen die mit den MEISTEN erfüllten Bedingungen, darunter Zufall nach `weight`.
Tipp: pro Moment eine allgemeine Zeile ohne Bedingungen als Fallback. Kein Text hält das Spiel an (Funkkasten 5 s).

### Logs und Enden

```js
const STORY_LOGS = [
  { id: 'log_ch1_1', chapter: 'ch1', stage: 0,   // stage optional (dann jede Stufe des Kapitels)
    source: 'elite',            // elite | salvage | boss | victory
    title: 'Broadcast, Day 0', speaker: 'control',   // speaker optional
    text: '2-4 sentences.' },
];
const STORY_ENDINGS = { restored: { name: 'SIGNAL RESTORED', text: 'One or two sentences.' } };
```
Drop-Regeln (B): erste Elite einer Stufe lässt ein noch fehlendes `elite`-Log der Stufe fallen (Pickup, magnetisch);
abgeschlossener Bergungsauftrag -> `salvage`-Log; Bosstod -> `boss`-Log; Kapitelsieg -> `victory`-Log.
Gefundene Logs werden wie Splitter erst am Run-Ende gutgeschrieben (auch bei Tod/Aufgeben).

### Deutsch: Aufbau von `DATA_DE.story` in i18n.js (A's Block)

```js
story: {
  speakers: { control: { name: 'LEITSTELLE' } },
  bosses: { warden_echo: { name: 'DER WÄCHTER · ECHO', title: '...' } },
  chapters: { ch1: { name: '...', tagline: '...' } },
  stages: { ch2_s1: { name: '...', short: '...', tagline: '...' } },
  lines: { l_ch1_start_a: '...' },
  logs: { log_ch1_1: { title: '...', text: '...' } },
  endings: { restored: { name: '...', text: '...' } },
},
```
Fehlt ein DE-Eintrag, erscheint Englisch (ein Test von B meldet fehlende Einträge).
Platzhalter in Texten: `{runs}` (Runs gesamt), `{unit}` (Name der Einheit), `{logs}` (gefundene Logs).
