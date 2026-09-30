# NULLWAVE: LAST SIGNAL

Ein düsteres Cyberpunk-Action-Roguelite von oben, das komplett im Browser läuft.

**English manual:** [README.md](README.md)

Du bist **UNIT-07**, der letzte einsatzfähige Kampfandroid in einer Stadt, die von einer digitalen Korruption namens *Der Abgrund* verschlungen wird. Kämpfe dich durch sechs Bezirke, sammle Erfahrung, wähle Upgrades, baue absurd starke Waffenkombinationen, besiege fünf Bosse und stelle das Signal wieder her. Jeder Run bringt **Datensplitter** für den dauerhaften Fortschritt, auch ein verlorener.

Ein erfolgreicher Run dauert etwa **28 bis 32 Minuten**.

---

## Spiel starten

Keine Installation, kein Konto, keine Internetverbindung nötig. Grafik, Sound und Musik erzeugt das Spiel selbst.

### Variante 1: Datei öffnen (am einfachsten)

1. Öffne den Spielordner.
2. Doppelklick auf **`index.html`**.
3. Das Spiel öffnet sich im Browser. Klicke **SPIELEN** und dann **EINSATZ STARTEN**.

### Variante 2: kleiner lokaler Webserver (falls der Browser lokale Dateien blockiert)

1. Terminal im Spielordner öffnen.
2. Befehl:
   ```bash
   python3 -m http.server 8000
   ```
3. **http://localhost:8000** im Browser öffnen.
4. Server später mit `Strg + C` beenden.

> Der Ton startet nach deinem ersten Klick oder Tastendruck. Browser verlangen das so.

---

## Steuerung

| Eingabe | Aktion |
| --- | --- |
| **W A S D** / **Pfeiltasten** | Bewegen |
| **Maus** | Zielen |
| **Linke Maustaste (halten)** | Gezielte Waffen abfeuern |
| **F** | Dauerfeuer an/aus |
| **Leertaste** | Dash (dabei unverwundbar) |
| **E** | Aktive Fähigkeit (kostet Energie, hat Abklingzeit) |
| **P** / **Esc** | Pausemenü |
| **U** | Vollbild an/aus, überall im Spiel und im Menü |

Alle Tasten außer Esc und den Pfeiltasten lassen sich unter **Einstellungen → Tastenbelegung** ändern.
| **1 – 4** | Upgrade-Karte wählen |
| **R** | Karten neu würfeln (wenn freigeschaltet) |

---

## Ablauf eines Runs

1. **Bezirk 01 – Verlassene Neonstraßen** → Boss: **DER WÄCHTER**
2. **Bezirk 02 – Fabrikhallen** → Boss: **DER SCHWARMGEIST**
3. **Bezirk 03 – Überfluteter Untergrund** → Boss: **DER SCHAFFNER**
4. **Bezirk 04 – Verseuchtes Rechenzentrum** → Firewall-Durchbruch gegen 4 Elite-Hüter
5. **Bezirk 05 – Sendeturm** → Boss: **HALO**
6. **Bezirk 06 – Der Abgrund** → Endboss: **NULL** (drei Phasen)

- Zerstörte Gegner hinterlassen Datenwürfel (Erfahrung). Beim Stufenaufstieg wählst du eines von drei Upgrades.
- Du trägst bis zu 4 Waffen (5 mit einem permanenten Upgrade). Jede Waffe steigt bis Stufe 5.
- Eine Waffe auf Maximalstufe plus das passende Upgrade schaltet eine **Waffenentwicklung** frei.
- **Elites** hinterlassen einen Signal-Cache mit einem garantiert seltenen oder besseren Upgrade.
- Etwa jede Minute fällt ein **Auftrags-Beacon** in den Bezirk. Lauf hinein, um einen freiwilligen Auftrag auf Zeit anzunehmen.
- Nach einem Boss betrittst du das **Signaltor** und gelangst in den nächsten Bezirk.
- Ist ein Upgrade voll ausgebaut, verschwindet es aus der Auswahl. Dafür können **Meisterschaften** (legendär, verstärken den Effekt stark) und unbegrenzt wiederholbare **Overdrive**-Upgrades erscheinen.

---

## Signalanomalien

Jeder Bezirk ab dem zweiten beginnt mit einer **Signalanomalie**: drei Karten, eine wählen, überspringen geht nicht. Jede erschwert genau diesen Bezirk und zahlt dafür eine Belohnung, die für den **restlichen Run** gilt und sich mit jeder weiteren Anomalie stapelt.

| Anomalie | Preis, nur dieser Bezirk | Dauerhafte Belohnung |
| --- | --- | --- |
| **Übertaktet** | Gegner bewegen sich 25 % schneller | +12 % Schaden |
| **Gehärtet** | Gegner haben 45 % mehr Leben | Eine zusätzliche Upgrade-Auswahl |
| **Brüchiger Rahmen** | Du nimmst 30 % mehr Schaden | +25 % Erfahrung |
| **Blackout** | Deine Sensoren sind gedämpft, du siehst deutlich weniger | +40 % Aufsammelreichweite, +30 % Datensplitter |
| **Signalstille** | Keine Auftrags-Beacons erreichen dich | Sofort eine Stufe und 45 Datensplitter |
| **Instabil** | Zerstörte Gegner detonieren | +18 % Wirkungsbereich und Projektilgröße |
| **Gejagt** | Ein Elite-Jäger verfolgt dich den ganzen Bezirk | +10 % Angriffstempo, +5 % Kritchance |
| **Ausgezehrt** | Maximales Leben um 20 % reduziert | +2,5 Lebensregeneration pro Sekunde |

Nimm die, die dein Build wegsteckt: Ein zäher Build lacht über Brüchiger Rahmen, ein schnelles Ausweich-Build merkt Übertaktet kaum.

---

## Aufträge

Ungefähr jede Minute fällt ein goldenes **Auftrags-Beacon** in den Bezirk. Läufst du hinein, nimmst du einen freiwilligen Auftrag auf Zeit an; ignorierst du es, verschwindet es nach 55 Sekunden ohne Nachteil. Ein Pfeil am Bildschirmrand zeigt zum Ziel, die Anzeige links zeigt Fortschritt und Restzeit.

| Auftrag | Ziel |
| --- | --- |
| **Säuberungsbefehl** | Eine bestimmte Zahl Gegner vernichten, bevor die Zeit abläuft |
| **Kopfgeld** | Einen einzelnen markierten Jäger ausschalten |
| **Uplink** | Auf drei Netzknoten stehen bleiben, bis sie gehackt sind |
| **Zonenkontrolle** | Einen markierten Kreis halten, während Verstärkung anrückt |
| **Geisterprotokoll** | 32 Sekunden überleben, ohne einen einzigen Treffer zu kassieren |
| **Bergung** | Verstreute Datenfragmente einsammeln |
| **Kurier** | Eine zerbrechliche Drohne zum Uplink bringen – sie fliegt nur, wenn du in der Nähe bist |
| **Störsender** | Drei Störsender zerstören, die ständig Verstärkung rufen |

Ein erfüllter Auftrag bringt Datensplitter, Erfahrung, Leben und bei den schwereren Aufträgen einen Signal-Cache. Scheitern kostet nur die Belohnung. Ein Bosssignal bricht einen laufenden Auftrag ab, das Speichern eines Runs ebenfalls.

---

## Wichtigste Inhalte

- **8 Waffen**: Energiepistole, Plasmagewehr, Plasma-Schrotflinte, Railgun, Kettenblitz, Kreisende Klingen, Drohnenschwarm, Schwarzloch-Generator – jede mit 5 Stufen und eigener Entwicklung
- **Über 60 Upgrades** in 4 Seltenheiten (Gewöhnlich, Selten, Episch, Legendär), dazu Meisterschaften und Overdrive-Upgrades
- **16 Gegnertypen** mit eigenem Verhalten: Verfolgen, Umkreisen, Abstand halten, Ansturm, Scharfschüsse mit Laserwarnung, Frontschilde, Teleportieren, Wiederbeleben, Phasen, Aufspalten und Artillerie
- **5 Bosse** mit Intro, angekündigten Angriffen, Phasenwechseln und Todessequenz, jeder mit eigener animierter Gestalt, die sich mit Phase und Schaden verändert
- **6 zufällig erzeugte Bezirke** mit eigener Optik, eigenem Wetter und eigener Gegnermischung. Jeder Bezirk gibt allen Gegnern einen eigenen Stil (Schrott, Fabrikstahl, Korrosion, Chrom, Konzernlack, Fleisch-Metall), Gegner sind animiert und Elites haben eigene Varianten
- **4 spielbare Charaktere**: UNIT-07, KIRA (Sieg über den Wächter), TITAN (Sieg über den Schwarmgeist) und VESPER (Sieg über HALO)
- **Chassis, das mitwächst**: Jeder Charakter wird ab Stufe 5, 10, 15 … 35 zu einem neuen Modell (MK I bis MK VIII) mit Schulterpanzern, Flossen, Flügeln, Energieadern und am Ende einem Halo. Die Stufen dazwischen leuchten als Punkte um den Kern auf. Jede Waffe sitzt sichtbar am Chassis, wächst mit ihrer Stufe und verwandelt sich bei der Entwicklung
- **6 aktive Fähigkeiten**: EMP-Stoß, Blinkschlag, Festungsprotokoll, Nanitenschub, Zeitdehnung, Orbitalschlag
- **17 permanente Upgrades** sowie Waffen und Fähigkeiten, gekauft mit Datensplittern
- **Zwischenfälle pro Bezirk**, dreimal je Bezirk und angekündigt: Schwebe-Konvoi in den Straßen, Kran-Ausfall mit Schmelzgut in der Fabrik, Züge auf den Gleisen im Sublevel, verseuchte Sektoren im Rechenzentrum, Ionensturm am Spire, aufreißender Boden im Abyss. Sie treffen dich mäßig (12 % HP, ein Dash rettet dich) und erwischen auch Gegner
- **8 Auftragstypen**, die als freiwillige Nebenaufgaben auf Zeit in jeden Bezirk fallen
- **8 Signalanomalien** — eine erzwungene Risiko-Entscheidung zu Beginn jedes Bezirks ab dem zweiten
- **Sieben Stufen für die Effektqualität** von Minimal bis Hoch, dazu AUTO: Das Spiel beobachtet, ob Bilder zu spät kommen, regelt Effekte und Renderauflösung auf langsamen Rechnern in kleinen Schritten herunter und geht wieder hoch, sobald Luft ist
- **19 Achievements** und eine Statistikseite
- **Wechselnde Menüsprüche** neben dem Logo: über 270 Sprüche rund ums Spiel, dazu welche aus deinen Rekorden, der Uhrzeit und besonderen Tagen. Keiner wiederholt sich, bevor alle anderen dran waren. Die Farbe zeigt die Stimmung (Tipp, Witz, Kampf, Lore, düster, Hoffnung, Glitch, Rekord). Menü-Sounds lassen sich in den Einstellungen abschalten
- **Deutsch und Englisch**, automatisch nach Browsersprache, umschaltbar in den Einstellungen
- **16:9, 21:9 (Ultrawide) oder Fenster füllen**, dazu FPS-Limit und neun Grafikregler inklusive Helligkeit, Leuchten und Renderauflösung
- Prozedurale Soundeffekte und **adaptive Musik**: achttaktige Akkordfolgen, eine Melodielinie und ein Arrangement, das beim Erkunden ausdünnt und im Gefecht aufmacht

---

## Pause machen und später weiterspielen

- **Esc** drücken und **SPEICHERN & BEENDEN** wählen. Später im Hauptmenü **RUN FORTSETZEN** anklicken.
- Automatisch gespeichert wird außerdem beim Pausieren, beim Tab-Wechsel, beim Schließen der Seite und zu Beginn jedes Bezirks.
- Du spielst im selben Bezirk auf derselben Karte weiter, mit Waffen, Upgrades, Stufe, Leben, Zeit und Statistiken. Nur die Gegner und Schüsse auf dem Feld starten neu. Ein Bosskampf geht mit dem Restleben des Bosses weiter, das Intro läuft noch einmal.
- Nach dem Laden bist du im Pausemenü, damit dich nichts sofort angreift.
- **Datensplitter gibt es erst am Ende eines Runs:** bei Tod, Sieg oder über *Run aufgeben*.
- Startest du einen neuen Run, obwohl einer gespeichert ist, fragt das Spiel nach. Der alte Run wird dann beendet und seine Datensplitter werden gutgeschrieben.

---

## Spielstand

Der Fortschritt wird **automatisch** im `localStorage` deines Browsers gespeichert:

- Datensplitter, permanente Upgrades, freigeschaltete Waffen, Fähigkeiten und Charaktere
- Einstellungen (Lautstärke, Bildschirmwackeln, Effektqualität, Sprache, Seitenverhältnis …)
- Statistiken, abgeschlossene Runs und Achievements

Beim Start wird der Spielstand automatisch geladen. Fehlt er oder ist er beschädigt, startet das Spiel mit einem frischen Spielstand statt abzustürzen.

Zum Zurücksetzen: **Einstellungen → Spielstand zurücksetzen**, zweimal bestätigen.

### Fortschritt in einen anderen Browser mitnehmen

Der Spielstand gehört zu genau einem Browser. **Einstellungen → Fortschritt übertragen → CODE EXPORTIEREN** kopiert den kompletten Spielstand samt gespeichertem Run als Textcode. Öffne das Spiel im anderen Browser, drücke **CODE IMPORTIEREN**, füge ihn ein und bestätige. Der Import ersetzt alles, was dort schon gespeichert war.

**Hinweis:** Der Spielstand gehört zum Browser *und* zur Art, wie du das Spiel geöffnet hast. `index.html` direkt öffnen und `http://localhost:8000` benutzen getrennte Spielstände. Browserdaten löschen entfernt den Spielstand ebenfalls.

---

### Grafikeinstellungen

Unter **Einstellungen → Grafik** gibt es für jeden Punkt einen Regler. Sie wirken sofort und werden gespeichert.

| Einstellung | Bereich | Wirkung |
| --- | --- | --- |
| Helligkeit | 50–160 % | Hellt das ganze Bild auf oder dunkelt es ab |
| Kontrast | 70–140 % | Flacht das Bild ab oder verstärkt es |
| Farbsättigung | 0–160 % | Von Schwarzweiß bis kräftig überzeichnetem Neon |
| Neon-Leuchten | 30–160 % | Stärke des Glühens um Projektile, Partikel und Aufsammelbares |
| Randabdunklung | 0–150 % | Die Vignette an den Bildrändern |
| Scanlines | 0–100 % | CRT-Zeilen, kostenlos (eine Compositor-Ebene, nicht pro Bild gezeichnet) |
| Blitze & Störungen | 0–100 % | Bildschirmblitze, Trefferblitze und Glitch-Effekte. Runterdrehen, wenn dich Geflacker stört |
| Bildschirmwackeln | 0–100 % | Kamerawackeln bei Treffern |
| Renderauflösung | AUTO / 720p / 1080p / 1440p / 4K | Die Auflösung, mit der das Spiel tatsächlich rendert (siehe unten) |

Jeder Regler läuft von 0 % bis 200 %, der Standard liegt bei 100 % und ist durch einen Strich in der Mitte der Leiste markiert. **Grafik zurücksetzen → STANDARD** stellt alles wieder her.

### Renderauflösung

Das Spiel rendert in eine Zeichenfläche, und der Browser skaliert diese auf dein Fenster. Die Voreinstellung legt die Breite fest, die Höhe folgt deinem Seitenverhältnis.

| Voreinstellung | Fläche bei 16:9 | Wann sinnvoll |
| --- | --- | --- |
| **AUTO** | Fenstergröße × Pixelverhältnis, begrenzt durch die Effektqualität | Standard. Passt sich dem Fenster an |
| **720p** | 1280 × 720 | Schwacher Rechner oder Akkubetrieb. Das Bild wird hochskaliert und wirkt weicher |
| **1080p** | 1920 × 1080 | Sicherer Mittelweg |
| **1440p** | 2560 × 1440 | Scharf auf großen Bildschirmen |
| **4K** | 3840 × 2160 | Viermal so viele Pixel wie 1080p. Nur auf einem 4K-Bildschirm sinnvoll — in einem kleineren Fenster kostet es nur Bilder für minimal weichere Kanten |

Die Zeile unter der Einstellung zeigt die Flächengröße, wie breit dein Fenster wirklich ist, und warnt, wenn beides stark auseinanderliegt. Eine feste Voreinstellung übersteuert die Auflösungsgrenze der Effektqualität.

---

## Browser

Eine aktuelle Desktop-Version von **Chrome, Edge, Firefox oder Safari**. Tastatur und Maus werden benötigt. Das Spiel passt sich jeder Fenstergröße an und unterstützt 16:9, 21:9 und fensterfüllend (**Einstellungen → Seitenverhältnis**).

Die Bildrate richtet sich nach der Bildwiederholrate deines Monitors, mehr ist technisch nicht möglich. Der Regler **Einstellungen → FPS-Limit** begrenzt sie auf jeden Wert von 30 bis 360 Bildern pro Sekunde (Pfeiltasten verstellen ihn um genau 1), ganz rechts steht *Unbegrenzt* — so viele Bilder, wie dein Monitor anzeigt. Ein kleiner Strich auf dem Regler markiert die Bildwiederholrate deines Monitors; ein Limit rechts davon ändert nichts. Werte, die glatt in die Bildwiederholrate passen (bei 180 Hz etwa 60, 90 oder 180), laufen am gleichmäßigsten. Bei allen anderen stimmt der Durchschnitt, der Abstand zwischen den Bildern schwankt aber leicht. **Einstellungen → Effektqualität** hat sieben Stufen. Bei *AUTO* ist der Regler die höchste Stufe, die das Spiel nutzen darf: Es senkt Effekte und Renderauflösung selbst, sobald Bilder zu spät kommen, und geht wieder hoch, wenn Luft ist. Bei *FEST* stellt der Regler die Stufe direkt ein. Neben der Einstellung steht, welche Stufe und Auflösung gerade laufen. **Einstellungen → Energiesparen** ist standardmäßig an und hält Laptops und Handys kühl. Die Renderauflösung bleibt bei höchstens 1920 Pixeln Breite und 1,5 Pixeln pro Bildschirmpunkt. AUTO geht höchstens bis Stufe 5. Menüs und Standbilder wie Pause oder Upgrade-Auswahl laufen mit 30 Bildern pro Sekunde, mit 8, wenn das Fenster im Hintergrund liegt. Der Ton schläft im Hintergrund-Tab und nach 20 Sekunden Pause. Wer volle Auflösung und Effekte will, schaltet es aus.

**Monitore mit hoher Bildwiederholrate:** In den Einstellungen steht neben *FPS-Limit*, wie viele Bilder der Browser tatsächlich liefert. **Safari unter macOS begrenzt Webseiten auf 60 Bilder pro Sekunde**, auch auf einem 144- oder 180-Hz-Monitor. Auf einem 180-Hz-Monitor gemessen: Safari 59 Hz, Chrome 179 Hz auf demselben Rechner. Für hohe Bildraten also Chrome, Edge oder Firefox benutzen. Zeigen die auch nur 60 Hz, prüfe macOS → Displays → Bildwiederholrate, schalte den Stromsparmodus aus und schiebe das Fenster auf den schnellen Monitor.

---

## Projektstruktur

```
nullwave/
├── index.html          Seitenaufbau, Menüs und Overlays
├── css/
│   └── style.css       Menüs, Karten und Overlays
├── js/
│   ├── utils.js        Mathe-Helfer, Raster, Coroutinen
│   ├── i18n.js         deutsche und englische Texte
│   ├── input.js        Tastatur und Maus
│   ├── audio.js        prozedurale Soundeffekte und Musik
│   ├── saveSystem.js   Spielstand speichern und laden
│   ├── particles.js    Partikel, Leuchteffekte, Schadenszahlen
│   ├── progression.js  Charaktere, Fähigkeiten, permanente Upgrades, Achievements
│   ├── world.js        Bezirke, Kartenerzeugung, Hindernisse, Umgebung
│   ├── hazards.js      angekündigte Angriffe (Explosionen, Strahlen, Wellen, Zonen)
│   ├── projectiles.js  Projektile von Spieler und Gegnern
│   ├── player.js       Bewegung, Dash, Fähigkeiten, Schaden
│   ├── weapons.js      die 8 Waffen und ihre Entwicklungen
│   ├── chassis.js      Aussehen der Spielfigur: 8 Modelle, die mit den Stufen wachsen
│   ├── armory.js       Waffenmodelle, die sichtbar am Chassis sitzen
│   ├── upgrades.js     Upgrade-Pool und Seltenheiten
│   ├── contracts.js    freiwillige Aufträge auf Zeit während eines Runs
│   ├── anomalies.js    Risiko-Modifikatoren pro Bezirk
│   ├── enemies.js      Gegnertypen, Verhalten und Sprites
│   ├── bosses.js       Der Wächter, Der Schwarmgeist, Der Schaffner, HALO und NULL
│   ├── ui.js           Menüs, Upgrade-Karten und HUD
│   └── game.js         Hauptschleife, Spielablauf, Kampf, Darstellung
├── assets/
│   ├── images/icon.svg Symbol für den Browser-Tab
│   ├── audio/          (leer – Ton wird zur Laufzeit erzeugt)
│   └── fonts/          (leer – es werden Systemschriften genutzt)
├── README.md
└── README.de.md
```

---

## Entwicklermodus

Hänge `?debug` an die Adresse (zum Beispiel `http://localhost:8000/?debug`), um Testtasten während eines Runs zu aktivieren:

| Taste | Wirkung |
| --- | --- |
| **B** | Zum Boss bzw. Firewall-Durchbruch springen |
| **N** | Aktuellen Boss besiegen / Bezirk abschließen |
| **H** | 10 % Schaden am Boss |
| **L** | Eine Stufe aufsteigen |
| **K** | Alle normalen Gegner zerstören |
| **G** | Unverwundbarkeit an/aus |

Mit `&bench` (zum Beispiel `http://localhost:8000/?debug&bench`) startet ein Belastungstest. Er spielt den späten, dichtesten Teil der Bezirke 1, 3, 4, 5 und 6 mit festem Zufallswert und festen Zeitschritten, sodass zwei Durchläufe auf demselben Rechner direkt vergleichbar sind. Ausgegeben werden CPU-Zeit pro Bild (Median/p95/p99), der Anteil der Bilder über dem 120-Hz-Budget und die Canvas-Aufrufe pro Bild, auf dem Bildschirm und in der Konsole (`window.benchResult`). Die GPU-Zeit ist nicht enthalten. Der Test läuft nur zusammen mit `?debug`. Optionen: `&scenes=0,2,3,4,5` (Bezirksindizes, höchstens 8), `&w=1920` (Canvas-Breite), `&hz=120`, `&frames=480`, `&tier=0-6` (feste Effektstufe, Standard 6).
