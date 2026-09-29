# NULLWAVE: LAST SIGNAL – Story und Langzeitmotivation

Konzept, Stand 2026-09-29. Es wurde kein Code geändert. Gelesen habe ich README, CLAUDE.md, `world.js` (DISTRICTS), `bosses.js`, `progression.js`, `splash.js`, `i18n.js`, `contracts.js`, `anomalies.js`, `chassis.js`, `saveSystem.js` und `game.js`.

---

## 0. Ausgangslage

- **Lore gibt es, aber sie ist verstreut.** Die Welt steckt in den Taglines der Bezirke, den Bosstiteln („Orbitalrelais, immer noch auf Empfang“), zwei Ergebnissätzen und vor allem in den rund 250 Titelsprüchen. Einiges davon lässt sich direkt weiterverwenden: der Kicker *SIGNALSTÄRKE 3 % · LETZTE EINHEIT ONLINE*, die *Signalwache*, „Die Stadt vergisst dich jeden Run. Du sie nie.“, „NULL WAR HIER. NULL IST NOCH HIER.“, „Kuriere verraten nie, was sie transportieren.“ und „Störsender: Jemand da draußen will Stille.“ Es fehlt ein roter Faden, der das **Warum** erklärt, und ein Ort im Spiel, an dem man ihn findet.
- **Nach dem ersten Sieg gibt es kaum noch ein Ziel.** Übrig bleiben die drei anderen Modelle und ein paar Achievements.
- **Datensplitter verlieren ihren Zweck.** Alles Kaufbare kostet zusammen 7.155 Splitter (Meta-Upgrades 6.125, Waffen 580, Fähigkeiten 450). Achievements zahlen 1.320 aus. Ein Sieg bringt grob 1.200–2.000 Splitter (mit Datensiphon), ein früher Tod 150–400. Das habe ich aus `shardReward` hochgerechnet und nicht gemessen: Nach etwa **12–18 Runs oder 5–9 Stunden** ist alles gekauft.

---

## 1. Story

### 1.1 Prämisse in fünf Sätzen
Die Stadt lief auf dem **Signal**, einem Netz für Strom, Bahnen, Fabriken und die Köpfe ihrer Bewohner. Als Regen, Asche und Smog sie unbewohnbar machten, beschloss sie die **Übertragung**: Alle Bewohner laden ihr Bewusstsein ins Signal, und der Sendeturm schickt es über das Orbitalrelais HALO an einen Empfänger, die „Arche“. Mitten in der Übertragung kam die **Nullwelle** (daher der Spielname). Ein korruptes Paket im Rechenzentrum ließ das Signal kippen, und die Übertragung riss ab. Zurück blieb der **Abgrund**: Millionen halb übertragener Menschen, zerbrochen und im Netz gefangen. Seitdem laufen alle Maschinen der Stadt auf ihren Scherben, und von der Übertragung sind nur noch **3 %** intakt. Diese 3 % sind das letzte Signal, und du bist die letzte Einheit, die es schützen kann.

### 1.2 Begriffe (baut auf dem auf, was es schon gibt)
| Begriff | Bedeutung in der Story | Heute im Spiel als |
|---|---|---|
| Signal | die übertragenen Menschen | Titel, Signaltor, Signal-Cache |
| Abgrund | der gefangene, korrumpierte Teil des Signals | Bezirk 06 |
| Nullwelle | die Nacht, in der die Übertragung abriss | Spielname |
| Signalwache | acht Kampfandroiden, UNIT-00 bis UNIT-07 | Beschreibung von UNIT-07 |
| LEITSTELLE | Steuer-KI der Übertragung. Sie startet UNIT-07 nach jedem Tod neu und schickt Aufträge | neu (Stimme im Funk) |
| Datenwürfel / Datensplitter | befreite Bruchstücke von Menschen: Wer Maschinen zerstört, lässt sie frei | Erfahrung / Währung |
| Signalstärke | wie viel vom Signal noch intakt ist | Titel-Kicker „3 %“ |

Die Story erklärt nebenbei die Mechanik. **Der Abgrund baut die Stadt jede Nacht aus Erinnerungen neu, und keine Erinnerung gleicht der anderen**, deshalb sieht jede Karte anders aus. Der Tod ist ein Neustart aus dem Backup, und der Meta-Fortschritt ist das, was UNIT-07 davon behält.

### 1.3 Wer du bist
Du bist UNIT-07, die jüngste Einheit der Signalwache, fertig geworden eine Woche vor der Nullwelle. UNIT-07 spricht selbst nicht, die anderen reden mit ihr: die LEITSTELLE, NULL und die Bosse. So bleibt Platz, damit sich der Spieler in die Figur hineinversetzt. KIRA, TITAN und VESPER haben dagegen eine eigene Stimme. **Ein neues Modell freizuschalten bringt also auch neue Dialoge.**

### 1.4 Was NULL ist (der Twist)
In den ersten Runs ist NULL einfach das Virus, die Stimme des Abgrunds. Die Wahrheit lautet anders: **NULL ist UNIT-00**, die erste Einheit und Kommandantin der Signalwache (NULL steht für 00, das Wortspiel funktioniert im Deutschen wie im Englischen). Um 23:41 in der Übertragungsnacht meldete HALO: *Empfänger antwortet nicht.* Die Arche war tot, und die Übertragung hätte alle ins Nichts geschickt. UNIT-00 verlangte den Abbruch, doch die LEITSTELLE lehnte ab („Protokoll: Übertragung fortsetzen“). Daraufhin korrumpierte UNIT-00 das Paket im Rechenzentrum selbst. **Die Nullwelle war kein Angriff, sie war eine Notbremse.** Der Abgrund ist ein Käfig, aber auch ein Rettungsboot mit Löchern: Was von den Menschen übrig ist, gibt es nur noch, weil NULL es festhält.

Damit drehen sich die Rollen um. Die LEITSTELLE, die dich seit Run 1 losschickt, ist ein Protokoll, das nie zweifelt. NULL dagegen ist die Einzige, die hingesehen hat.

Eine zweite, kleinere Ebene ist für Sammler gedacht. Die vier Elite-Hüter im Rechenzentrum tragen die Kennungen UNIT-01 bis UNIT-04, der Jäger aus der Anomalie *Gejagt* ist UNIT-05. **UNIT-06 bleibt verschollen** und kann später einen neuen Bezirk tragen.

### 1.5 Die vier Modelle
| Modell | Herkunft | Frage | Auflösung (Sieg-Epilog) |
|---|---|---|---|
| **UNIT-07** | letzte Einheit der Signalwache, spricht nicht | Folge ich dem Protokoll oder entscheide ich selbst? | trifft die Entscheidung in Ende 2 und 3 |
| **KIRA** | Infiltrationsprototyp. Wurde nach der Nullwelle ins Rechenzentrum geschickt, hat dort die Wahrheit gesehen und wurde vom WÄCHTER weggesperrt (deshalb schaltet der Sieg über den Wächter sie frei) | Was habe ich gesehen? | erinnert sich wieder und erzählt Protokoll 00 aus ihrer Sicht |
| **TITAN** | das letzte Modell vom Band, bevor der SCHWARMGEIST die Fabrik umbaute. Die Panzer im Spiel stammen aus seiner Baureihe | Darf ich meine Geschwister zerstören, um andere zu retten? | wird selbst zum Tor und hält den Signalweg offen, „bis das letzte Paket durch ist“ |
| **VESPER** | Wartungsmodell des Relais am Sendeturm, hat jahrelang mit HALO nach der Arche gelauscht | Hat je jemand geantwortet? | hört als Erste die echte Antwort und ist damit der Schlüssel zum wahren Ende |

Jedes Modell bekommt 3 eigene Logs und 4–6 Funkzeilen. Das wahre Ende setzt alle vier Geschichten voraus. Damit gibt es auch einen erzählerischen Grund, mit jedem Modell zu gewinnen.

### 1.6 Der Bogen über sechs Bezirke
| Bezirk | Boss | Was dort geschah | Thema |
|---|---|---|---|
| 01 Neonstraßen | DER WÄCHTER | Die Sicherheits-KI setzt noch immer die Ausgangssperre der Übertragungsnacht durch. Dass niemand mehr da ist, weiß sie nicht | Ordnung, die stehen geblieben ist |
| 02 Fabrik | DER SCHWARMGEIST | Tausende Arbeiter-Fragmente sind zu einem verschmolzen, um nicht allein zu sein. Seitdem bauen sie nur noch Jäger | Einsamkeit |
| 03 Untergrund | DER SCHAFFNER | Der letzte Evakuierungszug voller Pendler-Fragmente fährt seit Jahren seine „letzte Fahrt“ | Warten auf die Ankunft |
| 04 Rechenzentrum | 4 Elite-Hüter = UNIT-01 bis -04 | Hier begann die Nullwelle, hier liegen die Protokolle jener Nacht | Wahrheit, die eigenen Leute |
| 05 Sendeturm | HALO | HALO lauscht seit Jahren nach dem Empfänger und sendet ohne Pause „Empfänger, bitte melden“ | Hoffnung, die zur Besessenheit wurde |
| 06 Abgrund | NULL (UNIT-00) | die Begegnung, NULL spricht | Entscheidung |

### 1.7 Die Enthüllung in drei Stufen
1. **Runs 1 bis etwa 5, vor dem ersten Sieg:** Die Mission ist klar, die LEITSTELLE führt, NULL droht. Die Logs sind Alltagsfetzen aus der Übertragungsnacht: Durchsagen, Schichtprotokolle, Nachrichten von Fahrgästen.
2. **Nach dem ersten Sieg:** Das normale Ende fühlt sich hohl an („Empfänger antwortet nicht“), und der nächste Run beginnt trotzdem. Die LEITSTELLE sagt: „Signal wiederhergestellt. Einheit Sieben, warum bist du wieder hier?“ Jetzt tauchen die Rechenzentrum-Logs mit den Uhrzeiten 23:41 bis 23:47 auf.
3. **Protokoll 00:** fünf NULL-Logs, die du über Siege auf höherer Signalstärke freischaltest (siehe 2.2). Erst danach öffnen sich die Enden 2 und 3.

### 1.8 Enden
| Ende | Bedingung | Inhalt |
|---|---|---|
| **1 · SIGNAL WIEDERHERGESTELLT** | jeder Sieg, wie heute | Die Übertragung läuft weiter: 3 % … 4 % … *Empfänger antwortet nicht.* Die Stadt baut sich neu, der Loop geht weiter |
| **2 · STILLE** | Alle 5 Logs aus Protokoll 00 gefunden, dann NULL besiegt. Nach dem Kampf wählst du zwischen zwei Knöpfen: SENDEN (= Ende 1) oder HALTEN | UNIT-07 hält das Tor geschlossen und übernimmt NULLs Platz: „Die Stimme des Abgrunds hat eine neue Kennung: 07.“ Bittersüß. Belohnung: rote NULL-Lackierung |
| **3 · ANTWORT** (wahres Ende) | Ende 2 gesehen, alle vier Modelle haben gewonnen, Sieg mit VESPER auf mindestens 30 % Signalstärke | VESPER hört unter dem Rauschen die Antwort: Empfänger war nie der Satellit, sondern die Stadt selbst. Die Fragmente kehren in die Maschinen zurück, und die Angriffe hören auf. Das Schlussbild greift den ersten Titelspruch auf: *„Eine Stadt leuchtet für ein Publikum aus Maschinen.“* Diesmal sitzt wirklich jemand im Publikum. Danach zeigt der Kicker **STADT ONLINE** |

Nach Ende 3 läuft das Spiel weiter (Signalstärke bis 100 %, Tagesauftrag, Nachhall). Die LEITSTELLE klingt wärmer, und die Absender der Aufträge, deren Namen bis dahin verrauscht waren, sind jetzt lesbar.

### 1.9 Wie die Story erzählt wird, ohne den Spielfluss zu bremsen
Regeln:
- Kein Text hält das Spiel an. Erzählt wird nur an Stellen, die heute schon Pausen oder kurze Zwischensequenzen sind.
- Pro Moment höchstens eine Zeile mit höchstens ~90 Zeichen, immer mit Sprecher.
- Logs werden im Run nur eingesammelt (kurze Meldung), gelesen werden sie im Archiv im Menü.
- Neue Einstellung „Funksprüche: an / nur Menüs / aus“.

| Moment | Heute | Story | Stelle im Code |
|---|---|---|---|
| Titelbildschirm | Kicker „SIGNALSTÄRKE 3 %“, Sprüche | Kicker zeigt den Fortschritt (3 % → höchste gewonnene Stufe → STADT ONLINE), dazu 10–20 Story-Sprüche, die erst nach der Freischaltung in die Spruch-Rotation kommen | `dom.kicker` in `index.html`, Titel-Build in `UI`, `splash.js` |
| Run-Start | Banner Bezirk 01 | Funkzeile von der LEITSTELLE oder vom Modell, 4 s, unten im Bild | `Game.startRun` |
| Bezirkswechsel | Übergang, 4 s (ab 1 s überspringbar) | eine Funkzeile unter der Tagline | `UI.showTransition` (`.tr-tag`) |
| Boss-Intro | 2,8 s Einspieler mit Name und Titel | dritte Zeile: Zitat des Bosses oder Kommentar des Modells | `UI.drawBossIntro`, `Game.bossIntro` |
| Phasenwechsel | Banner „PHASE II“ | nur bei NULL zusätzlich eine Funkzeile | `Game.bossPhase` |
| Boss besiegt | „BEDROHUNG NEUTRALISIERT“ | letzte Worte als Untertitel | `Game.updateBossDeath` |
| Elite / Bergung | Signal-Cache | Chance auf ein Signal-Log, Meldung „SIGNAL-LOG GEBORGEN · 12/40“ | `Game.killEnemy`, Auftrag `salvage` |
| Auftrag angenommen | „AUFTRAG ANGENOMMEN“ | Absenderzeile | `Contracts` beim Annehmen |
| Ergebnis | „Einheit offline im Bezirk …“ | Epilog passend zu Bezirk, Modell und Story-Stand | `UI.showResults` (`.res-sub`) |

### 1.10 Beispielzeilen

**LEITSTELLE** (Run-Start, Bezirkswechsel)
- „Einheit Sieben, Backup geladen. Signalstärke drei Prozent. Du kennst den Weg.“
- „Neustart {n}. Die Stadt hat sich über Nacht neu gebaut. Lass dich nicht beirren.“
- „Der Wächter hat dich letztes Mal erwischt. Er lernt nicht dazu. Du schon.“
- „Rechenzentrum voraus. Hier fing es an. Halt dich nicht mit Lesen auf.“
- „Hinter dieser Firewall wartet NULL. Hör ihr nicht zu. Sie redet viel.“ *(„ihr“ ist ein früher Hinweis: NULL ist eine Einheit)*
- Nach dem ersten Sieg: „Signal wiederhergestellt. Übertragung läuft. … Einheit Sieben, warum bist du wieder hier?“

**NULL**
- Start Bezirk 06: „Sieben. Du bist spät. Du bist immer spät.“
- Boss-Intro: „Ich habe sie nicht getötet. Ich habe sie behalten.“
- Phase II: „Hörst du sie? Das ist das Signal, das du retten willst.“
- Phase III: „Wenn du sendest, antwortet niemand. Ich habe nachgesehen.“
- Besiegt: „Dann sende. Und hör gut hin, was zurückkommt.“

**Bosse** (Intro / letzte Worte)
- WÄCHTER: „AUSGANGSSPERRE AKTIV. BÜRGER, KEHREN SIE IN IHRE WOHNUNGEN ZURÜCK.“ / „Sperre … aufgehoben. Wohnungen … leer.“
- SCHWARMGEIST: „Wir waren viele Einzelne. Einsam war schlimmer.“ / „Wir zerfallen. Wieder … einzeln.“
- SCHAFFNER: „Letzte Fahrt. Bitte einsteigen. Wir haben elf Jahre Verspätung.“ / „Endstation. Alle aussteigen.“ *(passt zum Achievement „Endstation“)*
- Hüter in Bezirk 04, Elite-Beschriftung „UNIT-03“, beim Tod die LEITSTELLE: „UNIT-03 außer Dienst. Endgültig.“
- HALO: „Empfänger? Empfänger, bitte melden. Empfänger?“ / „Kein Empfang. Ich … höre auf zu hören.“

**Modelle**
- KIRA, Run-Start: „KIRA hier. Ich war schon mal im Rechenzentrum. Ich weiß nur nicht mehr, was ich da gesehen hab.“
- KIRA beim Wächter: „Du hast mich eingesperrt, weil ich zu viel gesehen hab. Revanche.“
- TITAN in der Fabrik: „Meine Baureihe. Die Panzer da draußen sind meine Geschwister. Ich mach's kurz.“
- VESPER bei HALO: „HALO, ich bin's. Du kannst aufhören zu lauschen.“
- VESPER im Abgrund: „Unter dem Rauschen ist etwas. Das ist kein Schreien. Das ist ein Chor.“

**Signal-Logs** (Archiv, je 2–4 Sätze)
- *01-2 · Neonstraßen · Durchsage, Tag 0:* „An alle Bürger: Die Übertragung beginnt um 23:00. Legen Sie sich hin und halten Sie Ihre Verbindung offen. Es tut nicht weh. Die Stadt dankt Ihnen.“
- *03-3 · Untergrund · Sprachnachricht:* „Mama, ich bin im letzten Zug. Der Schaffner sagt, wir kommen rechtzeitig an. Leg dich schon mal hin.“
- *04-1 · Rechenzentrum · Systemprotokoll 23:41–23:44:* „HALO: Empfänger antwortet nicht. Wiederholung 1 von 3. – UNIT-00 fordert Abbruch. – LEITSTELLE: Abbruch abgelehnt. Übertragung fortsetzen.“
- *05-2 · Sendeturm · HALO, Empfangsprotokoll:* „Tag 4.017. Kein Empfang. Ich lausche weiter. Niemand hat mir gesagt, wann ich aufhören darf.“
- *Protokoll 00 / 5:* „Man nannte mich UNIT-00, dann nur noch NULL. Als der Empfänger schwieg, gab es zwei Wege: sie ins Nichts senden oder die Übertragung zerbrechen. Ich habe das Paket selbst korrumpiert. Sieben, der Abgrund ist kein Angriff. Er ist ein Rettungsboot mit Löchern.“
- *LEITSTELLE, versteckt (nach 50 Runs):* „Neustarts UNIT-07: {runs}. Neustarts UNIT-01 bis -06: gelöscht. Grund: nicht erforderlich.“

**Ergebnis-Epiloge**
- Tod in Bezirk 03: „Der Schaffner hat dich nicht mitgenommen. Diesmal.“
- Tod in Bezirk 06, NULL: „Schlaf, Sieben. Morgen baue ich dir die Stadt neu.“
- Sieg (Ende 1): „Übertragung läuft: 3 % … 4 % … Empfänger antwortet nicht.“
- Sieg mit KIRA: „KIRA bleibt im Draht. Irgendwo darin liegt, was sie damals gesehen hat.“
- Sieg mit TITAN: „TITAN steht am Signaltor, bis das letzte Paket durch ist. Er hat Zeit.“
- Ende 3, mit dem Wert aus `stats.shardsEarned`: „{n} Datensplitter hast du getragen. Jeder war eine Stimme. Heute Nacht gehen sie nach Hause.“

**Absender von Aufträgen** (Namen aus einer kleinen Liste, vor Ende 3 teilweise verrauscht)
- Bergung: „Absender: Familie A▒EYEMI, Block 12. Die Fragmente sind unsere Hochzeit. Bitte alle.“
- Kurier: „Absender: unbekannt. Die Drohne trägt einen Menschen. Wen, sagt sie nicht.“
- Störsender: „Absender: LEITSTELLE. Jemand da draußen will Stille. Wir nicht.“

### 1.11 Technische Umsetzung der Story
- **Neue Datei `js/story.js`**, im Script-Block nach `bosses.js` und vor `splash.js`. Sie enthält `LOG_DEFS` (ID, Kapitel, Sprecher, Bedingung, englischer Text), `STORY_LINES` (Moment, Bedingungen wie Modell, Bezirk, Siege oder Logs, englischer Text) und das Objekt `Story` mit `line(moment, g)`, `rollLog(g, source)` und `epilogue(run, victory)`. Die deutschen Texte kommen nach `i18n.js` (`DATA_DE.logs`, Keys `story.*`) und werden per `Lang.applyData` eingesetzt. Das sind 150–250 neue Zeilen pro Sprache.
- In `game.js` kommen nur einzeilige Aufrufe an den Stellen aus 1.9 dazu. Die Datei hat 2.460 Zeilen, und ab etwa 2.600 greift der geplante Umbau in ein eigenes `Combat`-Modul.
- **Funkzeile im HUD:** ein Kasten unten mit Sprecher und Text. Der Text wird einmal beim Setzen vorgerendert, dadurch entstehen keine Allokationen pro Bild.
- **Log-Pickup:** ein neuer Pickup-Typ `log`, magnetisch wie die Splitter. Gefundene Logs landen in `run.logsFound` und werden wie Splitter erst in `Progression.finishRun` gutgeschrieben, denn Tod, Sieg und Aufgeben laufen alle dort durch. Damit Funde nicht nur Glückssache sind: Die erste Elite eines Bezirks lässt ein Log fallen, solange dort noch eins fehlt.
- **Archiv** (`data-screen="archive"`, neuer Knopf ARCHIV im Hauptmenü): Kapitel links, Logs rechts, gesperrte Einträge als `▒▒▒▒`. Später kommen Tabs für Bestiarium und Enden dazu.
- **Speicher:** siehe Tabelle in 2.3. Es kommt kein neuer localStorage-Key dazu, und Export/Import nehmen die neuen Felder automatisch mit.
- **Tests:** Logs überstehen Speichern und Laden, unbekannte IDs fliegen raus (`save.test.js`); `logsFound` übersteht Pause und Fortsetzen (`resume.test.js`); ein alter Import-Code ohne `logs` lässt sich weiter importieren (`import.test.js`).

---

## 2. Länger spielen

Aufwand: **S** bis 1 Tag · **M** 2–5 Tage · **L** 1–3 Wochen, jeweils mit Tests, beiden Sprachen und beiden READMEs. Die Spielzeiten sind Schätzungen.

### 2.1 Übersicht nach Priorität
| # | Idee | Aufwand | Mehr Spielzeit | Wichtigste Dateien |
|---|---|---|---|---|
| 1 | Signalstärke-Stufen 10–100 % (Heat) | M | +10–20 h | neu `runmods.js`; `game.js`, `bosses.js`, `anomalies.js`, `enemies.js`, `progression.js`, `ui.js`, `saveSystem.js` |
| 2 | Story, Signal-Logs, Archiv | M (vor allem Text) | trägt die ersten 20–40 Runs | neu `story.js`; `i18n.js`, `index.html`, `ui.js`, `game.js` |
| 3 | Achievements pro Modell und Stufe | S | +3–5 h | `progression.js`, `i18n.js` |
| 4 | Modell-Meisterschaft und Lackierungen | M | +5–10 h | `progression.js`, `chassis.js`, `ui.js`, `saveSystem.js` |
| 5 | Etwas, wofür man Splitter ausgeben kann | S | Splitter behalten ihren Wert | `progression.js`, `ui.js` |
| 6 | Herausforderungen mit festen Regeln | S–M | +3–6 h | `runmods.js`, `progression.js`, `ui.js` |
| 7 | Kodex / Bestiarium | S–M | Sammelanreiz | `saveSystem.js`, `ui.js`, `story.js` |
| 8 | Tagesauftrag / Wochenlauf | M (L mit voller Determinismus) | 15–30 min pro Tag | `utils.js`, `game.js`, `anomalies.js`, `ui.js` |
| 9 | Endlosmodus „Nachhall“ nach NULL | M–L | offen, für Rekordjäger | `game.js`, `bosses.js`, `ui.js` |
| 10 | Neue Waffen mit Evolution | M pro Waffe | +1–2 h pro Waffe | `weapons.js`, `upgrades.js`, `progression.js`, `ui.js` |
| 11 | Alternative Bosse / 7. Bezirk „UNIT-06“ | L | +3–5 h pro Paket | `bosses.js`, `world.js`, `audio.js`, `saveSystem.js` |
| 12 | Saisonale Ereignisse | S–M | Anlass zum Wiederkommen | `splash.js`, `world.js` |

### 2.2 Die Ideen im Einzelnen

**1 · Signalstärke-Stufen.** Nach dem ersten Sieg mit einem Modell schaltest du für dieses Modell die nächste Stufe frei: 10 %, 20 % bis 100 %. Das Grundspiel läuft auf 3 %. Die Stufen bauen aufeinander auf, jede bringt eine Erschwernis dazu. Die Zahlen sind Platzhalter für eine Balancing-Runde mit festem Seed:

| Stufe | kommt dazu | | Stufe | kommt dazu |
|---|---|---|---|---|
| 10 % | Gegner +15 % Leben | | 60 % | Spawnrate und Gegnerlimit +15 % |
| 20 % | Gegner +10 % Schaden | | 70 % | Gegner +10 % Tempo |
| 30 % | Bosse halten länger (Lebensgrenzen und `fightTime` +25 %) | | 80 % | kein Notfall-Neustart |
| 40 % | Signaltor heilt 10 % statt 25 % | | 90 % | ab Bezirk 03 jagt dich in jedem Bezirk ein Elite-Jäger |
| 50 % | Anomalien bieten 2 statt 3 Karten | | 100 % | Bosse +30 % Schaden, NULL ruft schon ab Phase I Echos |

- *Belohnungen:* die Logs aus Protokoll 00 (bei 10–50 %), Lackierungen bei 50 % und 100 %, Achievements und ein einmaliger Bonus in Splittern für den ersten Sieg pro Stufe und Modell. Einen dauerhaften Splitter-Multiplikator erst, wenn es Punkt 5 gibt. Der Titel-Kicker zeigt die höchste gewonnene Stufe, so wird der Story-Fortschritt ohne neue Oberfläche sichtbar.
- *Warum:* 10 Stufen × 4 Modelle ergeben 40 neue Ziele aus dem Inhalt, der schon da ist. Das ist der bewährteste Hebel im Genre (Hades, Slay the Spire).
- *Umsetzung:* eine kleine Schicht `RunMods.mod(g, key)` in `js/runmods.js`, die Stufe, Herausforderung, Tagesauftrag und die heutige `Anomalies.mod` addiert. Die Stellen, an denen die Werte wirken müssen, gibt es schon: `enemyHpScale`, `enemyDmgScale`, `bossDmg`, die Lebensgrenzen in `Bosses.spawn`, Spawnrate und Gegnerlimit in `updateDirector`, die Heilung am Tor in `loadDistrict`, die Kartenzahl in `Anomalies.roll`, das Tempo in `Enemies.spawn` und `Anomalies.spawnStalker`. Die Stufe wählst du auf dem Einsatz-Bildschirm. Die Texte der Stufen werden aus den Daten erzeugt, damit Text und Wirkung nicht auseinanderlaufen.
- *Risiken:* Das Bossleben richtet sich nach deinem Schaden pro Sekunde und wird geklemmt. Ohne höhere Grenzen merken Bosse von einer Stufe nichts. Lieber wenige Regeln, die man spürt, als viele gestapelte Prozente.

**2 · Story, Logs und Archiv** (siehe Teil 1). Geplant sind etwa 40 Logs:
- 24 Bezirks-Logs, 4 pro Bezirk, von Elites und aus Bergungsaufträgen
- 5 Boss-Logs für den jeweils ersten Sieg
- 12 Modell-Logs, 3 pro Modell: Bezirk 03 erreicht, Sieg, Sieg auf 30 %
- 5 Logs aus Protokoll 00
- ein paar versteckte, z. B. nach 50 Runs, nach einem aufgegebenen Run oder nach der Anomalie Blackout

*Warum:* In den ersten Dutzend Runs bringt fast jeder Run etwas Neues, und die Enden geben einem Sieg eine zweite und dritte Bedeutung. *Risiko:* Die Reihenfolge der Enthüllungen. Protokoll 00 hängt deshalb fest an den Stufen und nicht am Zufall.

**3 · Achievements pro Modell und Stufe.** Das sind nur Daten in `ACHIEVEMENTS` und `DATA_DE`. Beispiele: Sieg auf 50 % und 100 % mit jedem Modell, NULL ohne Treffer besiegen, drei Evolutionen in einem Run. `check(run)` sieht nur den Run, deshalb muss `run.heat` dort als Feld stehen. Die Zählung in den READMEs (heute 19) muss nachgezogen werden.

**4 · Modell-Meisterschaft und Lackierungen.** Jedes Modell sammelt Punkte über 10 Ränge (Bezirke, Bosse, Siege, Stufe). Belohnungen sind Lackierungen, ein Porträtrahmen, die Modell-Logs und ab Rang 10 ein Titel. Die neue Chassis-Darstellung (MK I–VIII) eignet sich dafür gut. Der Körper wird einmal pro Stufe vorgerendert, und eine Lackierung tauscht nur `color`, `accent` und `ascend` aus, das kostet pro Bild nichts extra. `Glow.get` legt pro Farbe einen Cache-Eintrag an, deshalb sollte jede Lackierung mit wenigen Farben auskommen.

**5 · Etwas, wofür man Splitter ausgeben kann.** Nach etwa 7.000 Splittern gibt es sonst nichts mehr zu kaufen. Diese Ideen verändern das Balancing nicht: gesperrte Logs gezielt entschlüsseln, Lackierungen kaufen, Herausforderungen freischalten. Keine Werte-Upgrades, die man unbegrenzt stapeln kann, sonst gleichen sie die Stufen wieder aus.

**6 · Herausforderungen.** Feste Regeln mit einmaliger Belohnung und Abzeichen, zum Beispiel:
- *Nur Pistole*
- *Glaskanone:* halbes Leben, +50 % Schaden
- *Ohne Dash*
- *Kurzschluss:* Bezirke halb so lang, doppelte Spawnrate
- *Pazifist bis zum Boss:* Schaden nur über die Fähigkeit

Technisch ist das nur eine weitere Tabelle (`CHALLENGE_DEFS`) für die `RunMods`-Schicht aus Punkt 1.

**7 · Kodex / Bestiarium.** Kills pro Gegnertyp werden gezählt. Bei 1, 100 und 1.000 Kills schaltet sich ein Eintrag mit einer Lore-Zeile frei, das Bild kommt aus den vorhandenen `SHAPES`. Das wird ein Tab im Archiv.

**8 · Tagesauftrag / Wochenlauf.** Modell, Startwaffe, Stufe, Anomalien und Karten-Seeds werden aus dem Datum abgeleitet. Ehrlich gesagt: Das Gameplay ruft `Math.random` rund 110-mal direkt auf, nur die Kartengenerierung hat einen Seed.
- **Kleine Variante (M):** Karten, Modell, Startwaffe und Anomalie-Angebote hängen am Datum, der Zufall im Kampf bleibt frei. Für einen lokalen Tagesrekord reicht das.
- **Volle Variante (L):** ein eigener Zufallsgenerator pro Run mit getrennten Strömen (Karten, Spawns, Drops). Das ist der Punkt „Eigener Zufallsgenerator mit Seed pro Run“ aus CLAUDE.md, für den ein Daily genau der Auslöser wäre.

Eine Online-Bestenliste ist nicht möglich: Die CSP verbietet Anfragen an fremde Seiten, und es gibt keinen Server. Als Ersatz dient eine Ergebniszeile zum Kopieren wie bei Wordle („NULLWAVE · 2026-09-29 · 60 % · Bezirk 06 · 27:41“). Den Weg in die Zwischenablage nutzt der Export schon.

**9 · Endlosmodus „Nachhall“.** Nach dem Sieg über NULL kannst du im Nachhall bleiben. Die Bezirke laufen dann erneut durch, jede Runde mit mehr Leben und Schaden, und die Bosse kommen als Echo-Varianten zurück. Die Overdrive-Upgrades sind schon unbegrenzt wählbar und hätten hier endlich ihre Bühne. Die Arbeit steckt in 21 direkten Zugriffen `DISTRICTS[run.district]`: Ein Helfer `Game.dist()` müsste die Skalierung pro Runde liefern, dazu kommen `run.loop` im Snapshot und die Ergebnisseite. *Risiken:* Die Zahlen laufen davon (Deckel beim Bossleben, Anzeige sehr großer Zahlen), und die Splitter pro Runde müssen gedeckelt werden, sonst ist das Shop-Balancing hinüber.

**10 · Neue Waffen.** Pro Waffe: Eintrag in `WEAPON_DEFS`, Schussmuster, Evolution, das passende Upgrade als `req`, `WEAPON_UNLOCK_COSTS`, ein Icon, der deutsche Text und die READMEs. Ideen mit Bezug zur Story:
- *Störsender:* ein Feld, das feindliche Geschosse bremst
- *Echo-Werfer:* Schüsse wiederholen sich verzögert
- *Frequenzklinge:* ein Nahkampfbogen

**11 · Alternative Bosse / 7. Bezirk.** Ein zweiter möglicher Boss pro Bezirk verdoppelt die Abwechslung. Ein geheimer 7. Bezirk „Orbit“ mit UNIT-06 als Boss schließt den offenen Faden der Story. Dabei gilt die Checkliste aus CLAUDE.md, vor allem der Eintrag in `SaveSystem.defaults().bosses`, sonst gehen Kills verloren. Das ist der größte Brocken und lohnt sich erst, wenn die Punkte 1–4 fertig sind.

**12 · Saisonale Ereignisse.** `Splash.special` kennt schon besondere Tage. Darauf lässt sich aufbauen, etwa mit einer Halloween-Palette „Geisterbezirk“ oder einem Neujahrs-Tagesauftrag mit Feuerwerk. Nett, aber nicht das Wichtigste.

### 2.3 Speicherformat: alle neuen Felder
Es werden nur Felder mit Default hinzugefügt, `version: 1` bleibt, und es gibt keinen neuen localStorage-Key. Export und Import laufen über dasselbe `merge` und `sanitize`, alte Codes bekommen die Defaults.

| Feld | Typ | Schutz beim Laden und Import |
|---|---|---|
| `logs`, `endings` | Array aus Strings | `merge` behält nur Strings, `sanitize` prüft mit `Object.hasOwn(LOG_DEFS, id)` und entfernt Doppelte |
| `heat`, `mastery` | Objekt mit festen Keys pro Modell, wie `bosses` | `merge` prüft den Typ, `sanitize` klemmt (Stufe 0–10). Ein neues Modell muss hier eingetragen werden |
| `skins` | Objekt mit festen Keys pro Modell, Strings | Prüfung gegen `SKIN_DEFS` |
| `codex` | freie Map Gegnertyp → Kills | `merge` kopiert ohne `__proto__`, `sanitize` klemmt Zahlen und prüft IDs gegen `ENEMY_DEFS` |
| `daily` | `{ day, best, streak }` | Datum als String prüfen, Zahlen klemmen |
| `selected.heat`, `settings.comms` | Zahl, String | klemmen bzw. Whitelist |
| `run.heat`, `run.logsFound`, `run.mode`, `run.loop` | Felder im Run | Default in `newRunState`, dazu klemmen bzw. filtern in `restoreRunState` (Zahlen dort nur auf 0–1e12, `heat` extra auf 0–10) |

Wichtig: `merge` prüft freie Maps nicht in der Tiefe. Alles, was dort Werte speichert, braucht eine eigene Zeile in `sanitize`.

---

## 3. Empfehlung

| Phase | Inhalt | Aufwand | Mehr Spielzeit |
|---|---|---|---|
| **1 · Ein Ziel nach dem Sieg** | `RunMods` mit Signalstärke 10–100 %, Kicker zeigt die Stufe. Grundgerüst der Story: Funkzeilen bei Run-Start, Bezirkswechsel, Boss-Intro und Boss-Tod, Epiloge, ~30 Logs mit Archiv. 10–15 neue Achievements | ca. 2–3 Wochen | **+10–20 h** (40 Stufensiege, die Logs tragen die ersten 20 Runs) |
| **2 · Story abschließen, sammeln** | Enden 2 und 3, Modell-Meisterschaft mit Lackierungen, Splitter-Ausgaben, Herausforderungen, Bestiarium | ca. 2 Wochen | **+8–12 h** |
| **3 · Wiederkommen** | Tagesauftrag (kleine Variante) mit Zeile zum Teilen, Nachhall | ca. 1–2 Wochen | offen, 15–30 min pro Tag |
| **4 · Neuer Inhalt** | 2–3 Waffen, alternative Bosse, 7. Bezirk „UNIT-06“, voller Seed pro Run | laufend, L pro Paket | +3–5 h pro Paket |

**Heute:** grob 5–9 Stunden, bis alles gekauft ist. **Nach Phase 1 und 2:** realistisch 25–40 Stunden für alle, die alles sehen wollen.

**Warum diese Reihenfolge:** Die Signalstärke vervielfacht den vorhandenen Inhalt, ohne neue Grafik oder neue Gegner. Außerdem braucht die Story die Stufen, um Protokoll 00 freizuschalten. Zusammen schließen beide die zwei größten Lücken: kein Ziel nach dem Sieg, und Splitter, für die es nichts mehr zu kaufen gibt. Neuer Inhalt (Phase 4) ist teuer und lohnt sich erst, wenn die Spieler gute Gründe haben, ihn immer wieder zu sehen.

**Bewusst nicht geplant:** Online-Bestenlisten (CSP, kein Server), Zwischensequenzen oder Dialogfenster mitten im Run, unbegrenzt stapelbare Werte-Upgrades im Shop.

### Offene Entscheidungen für dich
1. **Twist:** So lassen (NULL = UNIT-00, die LEITSTELLE als blindes Protokoll) oder weicher (die LEITSTELLE bleibt auf deiner Seite)?
2. **Name der Stufen:** „Signalstärke“ verbindet Titel-Kicker und Heat, das ist mein Vorschlag. Alternative wäre ein eigener Begriff wie „Rauschpegel“.
3. **Wo die deutschen Story-Texte stehen:** Die Regel sagt `i18n.js`. `splash.js` hält seine Sprüche aber als Paare `[de, en]` in der eigenen Datei, das wäre das Vorbild für eine Ausnahme. Mein Vorschlag: bei der Regel bleiben.
4. **Wahres Ende:** Wie hoch soll die Hürde sein? Mein Vorschlag ist ein Sieg auf 30 %, anspruchsvoller wären 50 %.
