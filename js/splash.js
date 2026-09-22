'use strict';
// title screen splash lines, the yellow tilted text beside the logo. a different one shows on every visit, and a line
// only comes back once every other line was shown. some are built from the player's own records, the clock or the date

// [german, english]
const SPLASH_LINES = [
  ['Eine Stadt leuchtet für ein Publikum aus Maschinen.', 'A whole city glowing for an audience of machines.'],
  ['Regen auf Chrom, und keiner hört ihn mehr.', 'Rain on chrome, and nobody left to hear it.'],
  ['NEONSTRASSEN: Parken ist jetzt gratis.', 'NEON STREETS: parking is free now.'],
  ['Die FABRIK kennt keine Pause und keine Gnade.', 'No breaks in the FACTORY. No mercy either.'],
  ['Qualitätskontrolle bestanden: noch ein Jäger.', 'Quality control approved another hunter.'],
  ['FABRIK: Funkenflug statt Feierabend.', 'FACTORY: all sparks, no closing time.'],
  ['Achtung, Stufe. Achtung, Wasser. Achtung, Egel.', 'Mind the step. Mind the water. Mind the Leech.'],
  ['Im UNTERGRUND haben Pfützen große Pläne.', 'The SUBLEVEL has puddles with ambitions.'],
  ['Unten überlebten die Bahnsteige ihre Fahrgäste.', 'Down here, platforms outlived the passengers.'],
  ['Serverschränke summen etwas Böses.', 'Server racks, humming something wicked.'],
  ['RECHENZENTRUM: kein Boss, nur vier wütende Elites.', 'DATA CENTER: no boss, just four angry elites.'],
  ['Ein Paket kippt. Dann noch eins. Hallo, Abgrund.', 'A packet corrupts. Then another. Hello, Abyss.'],
  ['SENDETURM: Top-Empfang, grauenhafte Nachbarn.', 'Great reception on THE SPIRE. Awful neighbours.'],
  ['Asche rieselt auf den SENDETURM wie Rauschen.', 'Ash falls on THE SPIRE like slow static.'],
  ['Kein Grundriss im ABGRUND, nur Risse.', 'No floor plan in THE ABYSS, only rifts.'],
  ['Im ABGRUND ruckelt sogar die Dunkelheit.', 'Even the darkness stutters in THE ABYSS.'],
  ['Monolithen im ABGRUND. Wer hat die bestellt?', 'Monoliths in THE ABYSS. Who ordered monoliths?'],
  ['Krabbler laufen nie geradeaus. Aus Prinzip.', 'Crawlers never walk straight. On principle.'],
  ['Ein Schwarmbot ist süß. Vierzig sind Wetter.', 'One Swarm Bot is cute. Forty is weather.'],
  ['Drohnen zielen dahin, wo du gleich sein wirst.', 'Drones aim where you will be, not where you are.'],
  ['Panzer stampfen zuerst. Fragen stellen sie nie.', 'Tanks stomp first and ask questions never.'],
  ['Bomber lösen nur Hinfahrt. Endstation: du.', 'Bombers: a one-way ticket, and you are the stop.'],
  ['Kumpel oder nicht: Bomber sprengen alle mit.', 'Friendly fire? Bombers never heard of it.'],
  ['Der Laser eines Scharfschützen ist kein Kompliment.', 'A Sniper\'s laser on you is not a compliment.'],
  ['Schildeinheiten halten sich für mutige Türen.', 'Shield Units think they are very brave doors.'],
  ['Teleporter kommen ungebeten. Und mit Kugeln.', 'Teleporters: uninvited, and they bring bullets.'],
  ['Elite-Nekrodrohnen holen zwei zurück. Streber.', 'Elite Necro Drones bring back two. Overachievers.'],
  ['Nekrodrohnen nennen das Recycling.', 'Necro Drones call it recycling.'],
  ['Elite-Jäger malen erst eine Linie. Dann rennen sie.', 'Elite Hunters draw a line first. Then they run it.'],
  ['Oranger Kreis am Boden? Die Mörsereinheit grüßt.', 'Orange circle under you? Mortar Unit says hi.'],
  ['Splitter sterben allein und kommen zu dritt.', 'Splitters die as one and come back as three.'],
  ['Glitch-Phantome flackern weg, sobald du zielst.', 'Glitch Wraiths flicker out right when you aim.'],
  ['Ein Egel will kuscheln. Dash, das hasst er.', 'A Leech wants a hug. Dash, it hates that.'],
  ['Wachtürme bestrafen jeden, der stillsteht.', 'Sentry Turrets punish standing still.'],
  ['Ein Heuler brüllt, und alle drehen auf.', 'A Howler screams and the whole crowd speeds up.'],
  ['Schildpylonen: drei Leibwächter, null Beine.', 'Shield Pylons: three bodyguards, zero legs.'],
  ['Null-Echo: eine NULL-Kopie mit Ablaufdatum.', 'Null Echo: a NULL copy with an expiry date.'],
  ['Null-Echos hinterlassen zwölf Kugeln zum Abschied.', 'Null Echoes leave twelve bullets as a goodbye.'],
  ['Keine Maschine hier bekam je den Stopp-Befehl.', 'No machine here ever got the order to stop.'],
  ['Krabbler schicken ist die Fürsorge der Stadt.', 'Sending Crawlers is the city\'s way of caring.'],
  ['Tief drinnen will jeder Panzer ein Schwarmbot sein.', 'Deep down, every Tank wants to be a Swarm Bot.'],
  ['Ein Wachturm blinzelt nie. Seit Jahren nicht.', 'A Sentry Turret has not blinked in years.'],
  ['Maschinen schlafen nicht. Sie lauern im Leerlauf.', 'Machines do not sleep. They idle. Menacingly.'],
  ['Glitch-Phantome: Gerüchte mit Kontaktschaden.', 'Glitch Wraiths: rumours with contact damage.'],
  ['Schwarmbots haben keine Namen, nur Nummern.', 'Swarm Bots have no names, only numbers.'],
  ['Anleitungen liest hier keine einzige Maschine.', 'Not one machine here has read its manual.'],
  ['DER WÄCHTER rammt Wände. Die Wände gewinnen.', 'THE WARDEN charges walls. Walls win.'],
  ['Laser: ja. Humor: nein. Das ist DER WÄCHTER.', 'Lasers, yes. Humour, no. That is THE WARDEN.'],
  ['Frag DEN WÄCHTER, was er bewacht. Vergessen.', 'Ask THE WARDEN what it guards. It forgot.'],
  ['SCHWARM-ÜBERLASTUNG: Kollektiv mit Kopfweh.', 'HIVE OVERLOAD: a hive mind with a headache.'],
  ['DER SCHWARMGEIST: viele Stimmen, schlechte Laune.', 'THE SWARM MIND: many voices, one bad mood.'],
  ['Die letzte Fahrt ist nie pünktlich. Nur präzise.', 'The last train is never on time. Only on target.'],
  ['Kugelwände mit einer Lücke. Bitte einsteigen!', 'Bullet walls with one gap. All aboard!'],
  ['Hier unten fahren noch Züge. Mitten durch dich.', 'Trains still run down here. Through you.'],
  ['HALO ist noch auf Empfang. Sag was Nettes.', 'HALO is still listening. Say something nice.'],
  ['Drei Wachtürme weg, und HALO spürt wieder was.', 'Break three Sentry Turrets and HALO feels it again.'],
  ['HALOs Ring zieht zu? Ab in die Mitte.', 'HALO\'s ring closing? Hug the centre.'],
  ['Bei HALO regnet Satellitenschrott wie Konfetti.', 'Satellite debris falls like confetti near HALO.'],
  ['NULL hat drei Phasen und null Gelassenheit.', 'NULL has three phases and zero chill.'],
  ['Am Ende schrumpft NULL sogar die Arena.', 'Near the end, NULL even shrinks the arena.'],
  ['Die Stimme des Abgrunds spricht nur in Kugeln.', 'The Voice of the Abyss speaks only in bullets.'],
  ['NULL-WELLE: kein Surfbericht.', 'NULL WAVE: not a surf report.'],
  ['Durch NULL teilen bleibt eine schlechte Idee.', 'Dividing by NULL is still a bad idea.'],
  ['Letzte Schicht der Signalwache: UNIT-07.', 'Last shift of the Signal Guard: UNIT-07.'],
  ['UNIT-07: keine echten Schwächen. Außer Einsamkeit.', 'UNIT-07: no real weaknesses. Except loneliness.'],
  ['KIRA: zerbrechlich, flink und schon hinter dir.', 'KIRA: fragile, quick, already behind you.'],
  ['KIRA war ein Prototyp. Der Prototyp hat gewonnen.', 'KIRA was a prototype. The prototype won.'],
  ['Fürs Netz gebaut, nicht fürs Überleben: VESPER.', 'Built for the network, not for survival: VESPER.'],
  ['VESPER bestellt Satellitenstrahlen zum Mitnehmen.', 'VESPER orders satellite beams to go.'],
  ['TITAN ist langsam. Der Boden übt Geduld.', 'TITAN is slow. The ground learned patience.'],
  ['Wo TITAN anhält, beginnt eine Festung.', 'Where TITAN stops, a fortress starts.'],
  ['Vier Chassis, ein Signal, keine Verstärkung.', 'Four frames, one signal, no backup.'],
  ['SIGNALSTÄRKE 3%. Immerhin nicht null.', 'SIGNAL STRENGTH 3%. Still more than zero.'],
  ['Du bist die letzte Einheit online. Kein Stress.', 'You are the last unit online. No pressure.'],
  ['Die Lichter der Stadt warten, bis NULL schweigt.', 'City lights wait for NULL to go quiet.'],
  ['SIGNAL VERLOREN ist nur eine Pause mit Drama.', 'SIGNAL LOST is just a pause with drama.'],
  ['Die Stadt vergisst dich jeden Run. Du sie nie.', 'The city forgets you every run. You remember.'],
  ['Regen, Neon, Killermaschinen. Trautes Heim.', 'Rain, neon, rogue machines. Home sweet home.'],
  ['Das Signal schreit. Dreh es mal leiser.', 'Screaming signal. Somebody turn it down.'],
  ['EINHEIT OFFLINE heißt nicht Tschüss. Nur Neustart.', 'UNIT OFFLINE is not a goodbye. Just a reboot.'],
  ['Hinter der letzten Firewall gibt es keine Updates.', 'Beyond the last firewall, nobody updates anything.'],
  ['Letztes Signal beim ersten Versuch? Mutig.', 'Last Signal on the first try? Bold.'],
  ['EILMELDUNG: Regen noch nass, Neon noch an.', 'BREAKING: rain still wet, neon still on.'],
  ['NEWS: Fabrik produziert mehr. Personal: vermisst.', 'NEWS: factory output up. Staff still missing.'],
  ['VERKEHR: U-Linie wegen Geist verspätet.', 'TRAFFIC: underground line delayed by a ghost.'],
  ['SPORT: Krabbler siegen erneut. Durch Masse.', 'SPORTS: Crawlers win again. Numbers game.'],
  ['WERBUNG: Dein Chassis, jetzt mit Extralöchern.', 'AD: your chassis, now with extra holes.'],
  ['FUNDBÜRO: Satellit entlaufen, hört auf HALO.', 'LOST AND FOUND: one satellite, answers to HALO.'],
  ['STADTINFO: Egel bitte nicht füttern.', 'CITY NOTICE: please do not feed the Leeches.'],
  ['JOBANGEBOT: Signalwache, Teamgröße eins.', 'HIRING: Signal Guard. Team size, one.'],
  ['RÜCKRUF: Bomber können explodieren. Soll so.', 'RECALL: Bombers may explode. That is the product.'],
  ['FAHRPLAN: DER SCHAFFNER geht nie in Rente.', 'TRANSIT: THE CONDUCTOR refuses to retire.'],
  ['DURCHSAGE: DER SCHWARMGEIST nimmt keine Fragen.', 'PSA: THE SWARM MIND is not taking questions.'],
  ['ZU VERMIETEN: Wohnung am SENDETURM, HALO inklusive.', 'FOR RENT: flat on THE SPIRE, HALO included.'],
  ['HOROSKOP: Bald begegnet dir etwas Rotes. NULL.', 'HOROSCOPE: you will soon meet someone red. NULL.'],
  ['Graffiti: NULL WAR HIER. NULL IST NOCH HIER.', 'Graffiti: NULL WAS HERE. NULL IS STILL HERE.'],
  ['Gekritzelt im UNTERGRUND: SCHNELLER SCHWIMMEN', 'Scrawled in the SUBLEVEL: SWIM FASTER'],
  ['Auf einem Serverschrank: AUS UND WIEDER AN', 'On a server rack: TURN IT OFF AND ON AGAIN'],
  ['An einer Wand der NEONSTRASSEN: DAS LICHT LÜGT', 'Painted in NEON STREETS: THE LIGHTS ARE LYING'],
  ['In DEN WÄCHTER geritzt: HERUMLUNGERN VERBOTEN', 'Scratched into THE WARDEN: NO LOITERING'],
  ['Aufkleber auf einem Panzer: WIE FAHRE ICH?', 'Sticker on a Tank: HOW IS MY DRIVING?'],
  ['D13ser Spruch 1st l3icht k0rrup7.', 'Th1s spl4sh t3xt is sl1ghtly c0rrupt3d.'],
  ['Rauschen ist nur die Stadt, die sich räuspert.', 'Static is just the city clearing its throat.'],
  ['Eben stand hier was anderes. Signaldrift.', 'Something else was written here. Signal drift.'],
  ['Bitte warten, dein Spruch puffert.', 'Please hold, your splash is buffering.'],
  ['Fehler 404: Menschen nicht gefunden.', 'Error 404: humans not found.'],
  ['Glitches sind der Abgrund, der von innen klopft.', 'Glitches are the Abyss knocking from inside.'],
  ['Flackert das Bild? Das ist nicht dein Monitor.', 'Screen flickering? That is not your monitor.'],
  ['Jeder Glitch hier war mal ein braves Pixel.', 'Every glitch here was once a perfectly good pixel.'],
  ['Es regnet, seit der letzte Mensch ging.', 'It has rained since the last human left.'],
  ['Jede Pfütze spiegelt eine zweite, leere Stadt.', 'Each puddle mirrors a second, emptier city.'],
  ['Allein in der Stadt, doch die Musik spielt noch.', 'Alone in the city, but the music still plays.'],
  ['Selbstgespräche zählen auch als Signal.', 'Talking to yourself counts as a signal.'],
  ['Kein High-Five nach dem Boss. Dann halt Luft.', 'Nobody to high-five after a boss. Air it is.'],
  ['Am Signaltor wartet niemand. Geh trotzdem.', 'No one waits at the Signal Gate. Go anyway.'],
  ['Sechs Bezirke. Viele Versuche. Ein Signal.', 'Six districts. Many tries. One signal.'],
  ['Datensplitter: die letzte Währung der Stadt.', 'Data Shards: the city\'s last currency.'],
  ['Aufträge von Fremden in einer toten Stadt? Klar.', 'Contracts from strangers in a dead city? Sure.'],
  ['Kuriere verraten nie, was sie transportieren.', 'Couriers never say what they carry.'],
  ['Störsender: Jemand da draußen will Stille.', 'Jammers: someone out there wants silence.'],
  ['GEISTERPROTOKOLL: Sei ein Geist, aber unverletzt.', 'GHOST PROTOCOL: be a ghost, but an unhurt one.'],
  ['KOPFGELD: Der Jäger hat einen Preis. Du auch.', 'BOUNTY: the hunter has a price. So do you.'],
  ['SIGNALSTILLE: Nicht mal Aufträge rufen noch an.', 'SIGNAL SILENCE: even contracts stop calling.'],
  ['EIN JÄGER HAT DEIN SIGNAL. Er legt nicht auf.', 'A HUNTER HAS YOUR SIGNAL. It will not hang up.'],
  ['Schöne Aussicht am SENDETURM. Keine Zeit dafür.', 'Nice view up on THE SPIRE. No time to enjoy it.'],
  ['Längst aufgegeben: die Kühler im RECHENZENTRUM.', 'Coolers in the DATA CENTER gave up long ago.'],
  ['Wetterbericht im ABGRUND: ein Wort. Leere.', 'THE ABYSS weather report is one word: void.'],
  ['Abtrünnige Maschinen, aber kein Kundenservice.', 'Rogue machines, and not a single help desk.'],
  ['Die Neonschilder werben noch. Für niemanden.', 'The neon signs still advertise. To no one.'],
  ['Photonensturm braucht Beschleunigerspulen.', 'Photon Storm runs on Velocity Coils.'],
  ['Nova-Streuung: Wenn Kugeln explodieren lernen.', 'Nova Scatter: when pellets learn to explode.'],
  ['Annihilator-Krits treffen dreifach hart.', 'Annihilator crits hit for triple damage.'],
  ['Tesla-Sturm: Jeder Sprung gabelt sich.', 'Tesla Tempest: every jump forks in two.'],
  ['Kreissägen-Halo frisst feindliche Geschosse.', 'Buzzsaw Halo eats enemy bullets for lunch.'],
  ['Schwarmflotte: Deine Drohnen haben Raketenschein.', 'Hive Fleet: your drones got a missile license.'],
  ['Wer im Ereignishorizont stirbt, explodiert.', 'Event Horizon: enemies die, then explode.'],
  ['Energiepistole plus Schnellzyklus: Nova-Repetierer', 'Energy Pistol plus Rapid Cycler: Nova Repeater.'],
  ['Bereite Evolutionen drängeln sich nach vorn.', 'Ready evolutions cut the line.'],
  ['Evolution erst ab Stufe 5. Waffen schwänzen nicht.', 'Evolving needs level 5. Weapons do not skip class.'],
  ['Waffenkarten verraten, womit sie sich entwickeln.', 'Weapon cards tell you which upgrade evolves them.'],
  ['Die Railgun durchschlägt auch Schilde. Frech.', 'The Railgun pierces shields. Rude, but true.'],
  ['80 Datensplitter für Kettenblitz. Lohnt sich.', '80 Data Shards buy you Arc Lightning. Worth it.'],
  ['Drohnenschwarm zielt allein. Hand ausschütteln.', 'Drone Swarm aims on its own. Stretch your wrist.'],
  ['Kreisende Klingen: Abstand halten, bitte.', 'Orbiting Blades: personal space, enforced.'],
  ['Plasma-Schrotflinte: Rückstoß statt Umarmung.', 'Plasma Shotgun: brutal knockback, zero hugs.'],
  ['Plasmagewehr: zehn Schuss pro Sekunde.', 'Plasma Rifle: ten bolts a second, no breaks.'],
  ['Kein Ausrüstungsterminal? Dann Energiepistole.', 'No Loadout Terminal? Energy Pistol it is.'],
  ['Zusatzhalterung: 420 Splitter für eine Waffe mehr.', 'Auxiliary Mount: 420 shards for one more gun.'],
  ['Glaskanone: +50 % Schaden, +25 % Reue.', 'Glass Cannon: +50% damage, +25% regret.'],
  ['Überlastbetrieb: schneller feuern, dünner Rumpf.', 'Overclock: faster trigger, thinner chassis.'],
  ['Unter 10 % HP? Das Exekutionsprotokoll winkt.', 'Below 10% HP? Execution Protocol says goodbye.'],
  ['Tötungsrausch stapelt bis +40 %. Nicht aufhören!', 'Kill Frenzy stacks to +40%. Keep them coming.'],
  ['Adrenalinschub: Aua heißt jetzt schneller.', 'Adrenal Surge: getting hit is a buff now.'],
  ['Novaherz: Unter 30 % HP gibt es Feuerwerk.', 'Nova Heart: panic at 30% HP, but loudly.'],
  ['Chronobruch: Du dashst, die Welt bremst.', 'Chronobreak: dash, and the world slows down.'],
  ['Endlosschleife: Fähigkeit, Dash, von vorn.', 'Infinite Loop: ability, dash, repeat.'],
  ['Sturmrufer: bis zu fünf Blitze jede Sekunde.', 'Storm Caller: up to five bolts, every second.'],
  ['Spiegelprotokoll deckt dir den Rücken.', 'Mirror Protocol covers your back. Literally.'],
  ['Singularitätsmunition: 15 Treffer, ein Loch.', 'Singularity Rounds: hit 15, get a black hole.'],
  ['Quantenteilung: ein Geschoss, zwei Meinungen.', 'Quantum Split: one bullet, two opinions.'],
  ['Abprall-Matrix: Geschosse ohne Feierabend.', 'Ricochet Matrix: bullets that refuse to retire.'],
  ['Kettenreaktion: Explosionen machen Explosionen.', 'Chain Reaction: explosions that explode more.'],
  ['Kryo-Munition: Cool bleiben, +25 % Schaden.', 'Cryo Rounds: chill out, take +25% damage.'],
  ['Brandkern: Brände stapeln nicht. Leider.', 'Incendiary Core: burns do not stack. Sorry.'],
  ['Blutkreislauf: Jeder Krit ist ein Pflaster.', 'Blood Circuit turns every crit into a bandage.'],
  ['Statikfeld: Nähe hat ihren Preis.', 'Static Field: a hug that bites back.'],
  ['Phasen-Dash: Deine Spur tut weh.', 'Phase Dash: leave a trail, not a footprint.'],
  ['Schwungmotor: Stillstand ist was für Geschütze.', 'Momentum Engine: standing still is for turrets.'],
  ['Deflektorschild: Ein Fehler alle 14 s ist gratis.', 'Deflector Shield: one free mistake every 14 s.'],
  ['Naniten-Reparatur kommt nur, wenn du sie brauchst.', 'Nanite Repair only shows up when you need it.'],
  ['Magnetspule: Die Kristalle kommen zu dir.', 'Magnetic Coil: let the crystals come to you.'],
  ['Meisterschaft: Magnetspule. Doppelte Reichweite.', 'Mastery: Magnetic Coil doubles your reach.'],
  ['Rang voll, Meisterschaft, dann Overdrive.', 'Full rank, then Mastery, then Overdrive.'],
  ['Overdrive-Ränge enden nie. Deine Zeit schon.', 'Overdrive ranks never run out. Your time does.'],
  ['Energiezellen Rang 7? Willkommen im Overdrive.', 'Rank 7 of Power Cells? That is Overdrive.'],
  ['Meisterschaft: Panzerung heilt dich komplett.', 'Mastery: Plating comes with a full repair.'],
  ['Mehrfachschuss-Array mit Railgun? +20 % Schaden.', 'Multishot Array on a Railgun? +20% damage.'],
  ['Begleitdrohne: Freund ohne Waffenplatz.', 'Combat Drone needs no weapon slot. Free friend.'],
  ['Krits: 150 %. Hohlspitz-Protokoll will mehr.', 'Crits hit 150%. Hollow-Point Protocol wants more.'],
  ['Schockleiter: Blitze teilt man gern.', 'Shock Conductors: sharing lightning is caring.'],
  ['Gravitationskollaps? Nur mit schwarzem Loch.', 'Gravity Collapse? Only with a black hole.'],
  ['Servo-Boost: Weglaufen ist auch ein Build.', 'Servo Boost: running away is a valid build.'],
  ['Energieregler: öfter E drücken, weniger warten.', 'Energy Regulator: more E, less waiting.'],
  ['Kinetische Penetratoren: Einer ist keiner.', 'Kinetic Penetrators: why stop at one?'],
  ['Dash-Kondensator: Mehr Leertaste pro Minute.', 'Dash Capacitor: more space bar per minute.'],
  ['Beim Dash bist du unverwundbar. Nutz das.', 'You are invulnerable while dashing. Use it.'],
  ['Unter 0,45 s Dash-Abklingzeit geht nichts.', 'Dash cooldown bottoms out at 0.45 seconds.'],
  ['Stehst du still, dasht du in Zielrichtung.', 'Standing still? Your dash follows your aim.'],
  ['Dash zu früh gedrückt? Zählt trotzdem.', 'Pressed dash a bit early? It still counts.'],
  ['Maus auf dir? Das Zielen dreht nicht mehr durch.', 'Cursor on yourself? Your aim no longer spins out.'],
  ['F schaltet Dauerfeuer. Dein Zeigefinger dankt.', 'Press F to toggle auto-fire. Save your finger.'],
  ['Wahrscheinlichkeitsmotor: Das erste Blatt lügt.', 'Probability Engine: because the first hand lied.'],
  ['Tasten 1 bis 4 wählen Upgrades. Ganz ohne Maus.', 'Keys 1 to 4 pick upgrades. No mouse required.'],
  ['Neuronale Verbindung: vier Karten statt drei.', 'Neural Link: four cards instead of three.'],
  ['GEHÄRTET: Zähe Gegner, dafür eine Karte mehr.', 'HARDENED: beefy enemies now, extra card all run.'],
  ['ÜBERTAKTET: Sie rennen, du triffst härter.', 'OVERCLOCKED: they get faster, you hit harder.'],
  ['BRÜCHIGER RAHMEN tut weh und lehrt viel.', 'BRITTLE FRAME: it hurts, but you learn fast.'],
  ['BLACKOUT: weniger Sicht, mehr Splitter.', 'BLACKOUT: see less, collect more shards.'],
  ['SIGNALSTILLE: Aufträge weg, Upgrade sofort.', 'SIGNAL SILENCE trades contracts for a free pick.'],
  ['INSTABIL: Weg vom frischen Schrott!', 'VOLATILE: step away from fresh scrap.'],
  ['GEJAGT: Einer folgt dir. Erledige ihn zuerst.', 'HUNTED: something follows you. Kill it first.'],
  ['AUSGEZEHRT: Kurz schwach, lange +2,5 HP/s.', 'DRAINED: briefly weak, +2.5 HP/s all run.'],
  ['Anomalien sind Pflicht. Wähl dein Gift.', 'Anomalies are mandatory. Pick your poison.'],
  ['Der Nachteil geht, der Anomalie-Bonus bleibt.', 'The drawback leaves. The anomaly bonus stays.'],
  ['Acht Anomalien, keine kommt zweimal pro Run.', 'Eight anomalies, and none repeats in a run.'],
  ['Auftrag vergeigt? Nur die Belohnung ist weg.', 'Failed a contract? You only lose the reward.'],
  ['GEISTERPROTOKOLL: 32 s unberührt bleiben.', 'GHOST PROTOCOL: 32 seconds of not being hit.'],
  ['ZONENKONTROLLE: 22 s nicht weichen.', 'ZONE CONTROL: hold your ground for 22 s.'],
  ['UPLINK: Drei Knoten, null Passwörter.', 'UPLINK: three nodes, zero passwords.'],
  ['KURIER: Babysitten, jetzt mit Plasma.', 'COURIER: babysitting, now with plasma.'],
  ['STÖRSENDER: drei Stück, ein schlechter Tag.', 'JAMMER SHUTDOWN: three jammers, one bad day.'],
  ['KOPFGELD: Der markierte Jäger lohnt den Umweg.', 'BOUNTY: the marked hunter is worth the detour.'],
  ['SÄUBERUNGSBEFEHL: Schnelle Killer, mehr Arbeit.', 'PURGE ORDER: kill fast, and it asks for more.'],
  ['BERGUNG: Irgendwer muss die Fragmente holen.', 'SALVAGE: somebody has to pick up the fragments.'],
  ['Auftragssignale warten auf dich. Kurz.', 'Contract beacons wait for you. Briefly.'],
  ['Boss im Anmarsch? Dein Auftrag geht höflich.', 'Boss incoming? Your contract bows out politely.'],
  ['Jede Elite lässt einen Signal-Cache fallen.', 'Every elite drops a Signal Cache. Every one.'],
  ['Signal-Cache: Gewöhnliches muss draußen bleiben.', 'Signal Cache: no commons allowed inside.'],
  ['Signal-Caches geben niemals Overdrive.', 'Signal Caches never hand out Overdrive.'],
  ['Auch ein gescheiterter Run zahlt Datensplitter.', 'Even a failed run pays out Data Shards.'],
  ['Aufgeben bringt trotzdem Splitter. Verlockend.', 'Abandoning a run still earns shards. Tempting.'],
  ['Absichtlich sterben nennt man Forschung.', 'Dying on purpose is called research.'],
  ['Noch ein Run. Das Signal besteht darauf.', 'One more run. The signal insists.'],
  ['Jedes EINHEIT OFFLINE endet mit Splitter-Quittung.', 'Every UNIT OFFLINE ends with a shard receipt.'],
  ['Dieser Run wird es. Sagte jeder Run davor.', 'This run is the one. Said every run ever.'],
  ['Nur noch fünf Minuten. Der Run dauert dreißig.', 'Just five more minutes. The run is thirty.'],
  ['Signal verloren: 20 Splitter für den ersten Run.', 'Signal Lost: 20 shards just for your first run.'],
  ['Unberührbar: Boss besiegen, ohne Kratzer.', 'Untouchable: beat a boss without a scratch.'],
  ['Kritische Masse will 1.500 Schaden am Stück.', 'Critical Mass wants one hit of 1,500 damage.'],
  ['Schrott-Tsunami: 3.000 Kills. Besen mitbringen.', 'Scrap Tsunami: 3,000 kills. Bring a broom.'],
  ['Unaufhaltsam: 150 Kills, nie über 2,5 s Pause.', 'Chain Breaker: 150 kills, no 2.5 s gaps.'],
  ['Kill-Serien bei 25, 50 und 100 bringen Energie.', 'Kill streaks of 25, 50 and 100 grant energy.'],
  ['Sechs Aufträge ohne Pleite? Dann Zuverlässig.', 'Six contracts, no fails. Then you are Reliable.'],
  ['Hochgerüstet: Stufe 30 erreichen. Klingt leicht.', 'Overclocked: reach level 30. Sounds easy, right?'],
  ['Geist im Draht: Sieg mit KIRA, trotz -30 % HP.', 'Ghost in the Wire: win as KIRA, -30% HP and all.'],
  ['Unbewegliches Objekt: Gewinne mit TITAN. Langsam.', 'Immovable Object: win as TITAN, slowly.'],
  ['Notfall-Neustart: Der erste Tod zählt nicht.', 'Emergency Reboot: the first death is a rehearsal.'],
  ['Schnellstart: Stufe 1 war eh langweilig.', 'Quick Boot: skip level 1, it was boring anyway.'],
  ['Datensiphon: 15 % Aufschlag auf jede Run-Beute.', 'Data Siphon taxes every run. 15% for you.'],
  ['Glücksprotokoll: Legendäres, zeig dich öfter!', 'Fortune Protocol: legendaries, show up more!'],
  ['Ablativpanzerung zieht jedem Treffer 1 ab.', 'Ablative Plating shaves 1 damage off every hit.'],
  ['Selbstreparaturschleife: 0,25 HP pro Sekunde. Süß.', 'Self-Repair Loop: a quarter HP a second. Cute.'],
  ['Ein DATENMAGNET holt jeden Kristall der Karte.', 'A DATA MAGNET pulls every crystal on the map.'],
  ['Erfahrungskristalle verschwinden nie. Sie warten.', 'XP crystals never despawn. They just wait.'],
  ['Kristalle außer Sicht verschmelzen einfach.', 'Crystals out of sight quietly merge.'],
  ['Liegengebliebene Beute kommt mit durchs Tor.', 'Loot left behind follows you through the gate.'],
  ['Energiesparen ist ab Werk an. Dein Laptop jubelt.', 'Power Saver is on by default. Your laptop cheers.'],
  ['Menü im Hintergrund? Energiesparen döst bei 8 FPS.', 'Menu in the background? Power Saver naps at 8 FPS.'],
  ['FPS-Limit ganz nach rechts: UNBEGRENZT.', 'Slide the FPS limit all the way: UNLIMITED.'],
  ['Pause nötig? Speichern, beenden, später weiter.', 'Need a break? Save and quit, the run waits.'],
  ['Neuer Browser? Code exportieren, alles bleibt.', 'Switching browsers? Export a code, keep shards.'],
  ['Blinkschlag: zwei Sekunden garantierte Krits.', 'Blink Strike: two seconds of guaranteed crits.'],
  ['Zeitdehnung: Die anderen laufen auf 30 %.', 'Time Dilation: everyone else is at 30% speed.'],
  ['EMP-Stoß löscht Geschosse. Sehr ordentlich.', 'EMP Burst deletes bullets. Very tidy.'],
  ['Orbitalschlag: zeigen, warten, entschuldigen.', 'Orbital Strike: point, wait, apologize.'],
  ['Stufe 1 braucht nur 18 Erfahrung. Genieß es.', 'Level 1 takes 18 XP. It only gets worse.'],
  ['Level-ups pausieren den Kampf. Lies die Karten.', 'Level-ups pause the fight. Read the cards.'],
  ['Tiefere Bezirke, seltenere Karten.', 'Deeper districts deal rarer cards.'],
  ['Frühe Level-ups bieten gern neue Waffen an.', 'Your first level-ups love offering new weapons.'],
];

const Splash = {
  KEY: 'nullwave.splash.v1',
  state: null,
  ids: null,
  // the line on screen and its language: coming back from a submenu shows it again instead of burning an unseen one
  text: null,
  lang: '',

  load() {
    if (this.state) return this.state;
    let st = null;
    try { st = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) { st = null; }
    if (!st || typeof st !== 'object' || !Array.isArray(st.seen)) st = { seen: [], last: '', lastDyn: '', visits: 0 };
    st.visits = Number(st.visits) || 0;
    this.state = st;
    return st;
  },

  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.state)); } catch (e) { /* no storage: the bag simply starts over */ }
  },

  // a real arrival in the menu, at start or back from a run: counts as a visit and brings a new line
  visit() {
    this.load().visits++;
    this.text = null;
  },

  reset() {
    this.state = null;
    this.text = null;
    try { localStorage.removeItem(this.KEY); } catch (e) { /* ignore */ }
  },

  // a short id from the english text, so adding or reordering lines keeps what was already seen
  id(line) {
    let h = 5381;
    const s = line[1];
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  },

  next() {
    const st = this.load();
    const de = Lang.code === 'de';
    let text = Math.random() < 0.35 ? this.special(de) : '';
    if (!text && Math.random() < 0.18) text = this.dynamic(de, st);
    if (!text && SPLASH_LINES.length) {
      if (!this.ids) this.ids = SPLASH_LINES.map(l => this.id(l));
      const seen = new Set(st.seen);
      let open = [];
      for (let i = 0; i < SPLASH_LINES.length; i++) if (!seen.has(this.ids[i])) open.push(i);
      if (!open.length) {
        // every line was shown: the bag starts again, only the last line stays out so it never shows twice in a row
        st.seen = [st.last];
        for (let i = 0; i < SPLASH_LINES.length; i++) if (this.ids[i] !== st.last) open.push(i);
      }
      const i = open[Math.floor(Math.random() * open.length)];
      st.last = this.ids[i];
      st.seen.push(st.last);
      text = SPLASH_LINES[i][de ? 0 : 1];
    }
    this.save();
    return text || '';
  },

  // lines only a certain day gets
  special(de) {
    const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
    const pick = (a) => a[Math.floor(Math.random() * a.length)][de ? 0 : 1];
    if (md === 101) return pick([['Frohes neues Jahr, letzte Einheit!', 'Happy new year, last unit!'], ['Neues Jahr, gleiches Signal.', 'New year, same signal.']]);
    if (md === 214) return pick([['Das Signal hat dich gern. Wirklich.', 'The signal likes you. Really.']]);
    if (md === 401) return pick([['Heute doppelte XP! Nein. Aber fast.', 'Double XP today! No. But almost.']]);
    if (md === 1031) return pick([['Heute spuken sogar die Maschinen.', 'Tonight even the machines are haunted.']]);
    if (md >= 1224 && md <= 1226) return pick([['Frohe Weihnachten, auch den Maschinen!', 'Merry Christmas, machines included!'], ['Geschenke? Nur Datensplitter.', 'Presents? Only data shards.']]);
    if (md === 1231) return pick([['Letzter Tag im Jahr. Letzte Einheit. Passt.', 'Last day of the year. Last unit. Fitting.']]);
    return '';
  },

  // lines built from the player's records, the visit count and the clock
  dynamic(de, st) {
    const s = SaveSystem.data.stats, n = U.formatNum;
    const times = (k) => de ? (k === 1 ? 'einmal' : k + '-mal') : (k === 1 ? 'once' : k === 2 ? 'twice' : k + ' times');
    const now = new Date(), hour = now.getHours(), day = now.getDay();
    const clock = String(hour).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const hrs = Math.floor(s.playTime / 3600), mins = Math.floor(s.playTime / 60) % 60;
    const played = hrs > 0 ? (de ? hrs + ' Std. ' + mins + ' Min.' : hrs + ' h ' + mins + ' min') : (de ? mins + ' Min.' : mins + ' min');
    const all = [
      ['kills', s.kills > 0, 'Schon ' + n(s.kills) + ' Maschinen gelöscht!', n(s.kills) + ' machines deleted so far!'],
      ['deaths', s.deaths > 0, times(s.deaths) + ' gefallen, ' + times(s.deaths + 1) + ' aufgestanden.', 'Fell ' + times(s.deaths) + ', got up ' + times(s.deaths + 1) + '.'],
      ['runs', s.runs > 0, 'Run Nummer ' + (s.runs + 1) + ' wird der Richtige!', 'Run number ' + (s.runs + 1) + ' is the one!'],
      ['hit', s.highestHit > 0, 'Dein Rekordtreffer: ' + n(s.highestHit) + '. Da geht mehr.', 'Your record hit: ' + n(s.highestHit) + '. You can beat it.'],
      ['time', s.playTime >= 600, played + ' im Signal. Eine Runde geht noch.', played + ' in the signal. One more run.'],
      ['bosses', s.bossKills > 0, times(s.bossKills) + ' einen Boss besiegt. Respekt.', 'Beat a boss ' + times(s.bossKills) + '. Respect.'],
      ['wins', s.victories > 0, (s.victories === 1 ? 'Ein Sieg' : s.victories + ' Siege') + '. Das Signal lebt dank dir.', (s.victories === 1 ? 'One win' : s.victories + ' wins') + '. The signal lives because of you.'],
      ['nowin', s.victories === 0 && s.runs >= 3, 'Noch kein Sieg? Heute klappt es.', "No win yet? Today's the day."],
      ['shards', s.shardsEarned > 0, n(s.shardsEarned) + ' Datensplitter gesammelt. Glitzert schön.', n(s.shardsEarned) + ' data shards collected. Shiny.'],
      ['evolve', s.evolutions > 0, times(s.evolutions) + ' eine Waffe entwickelt.', 'Evolved a weapon ' + times(s.evolutions) + '.'],
      ['district', s.bestDistrict > 0 && s.bestDistrict < DISTRICTS.length, 'Weiter als Bezirk ' + s.bestDistrict + ' kamst du noch nie.', 'You never made it past district ' + s.bestDistrict + '.'],
      ['level', s.maxLevel > 0, 'Höchste Stufe bisher: ' + s.maxLevel + '. Noch nicht genug.', 'Highest level so far: ' + s.maxLevel + '. Not enough.'],
      ['visits', st.visits > 1, 'Menübesuch Nummer ' + st.visits + '. Wir zählen mit.', 'Menu visit number ' + st.visits + '. We keep count.'],
      ['night', hour < 5, 'Es ist ' + clock + '. Die Maschinen schlafen nie.', "It's " + clock + '. The machines never sleep.'],
      ['morning', hour >= 5 && hour < 9, clock + ' Uhr. Der frühe Vogel fängt den Glitch.', clock + '. The early bird catches the glitch.'],
      ['late', hour >= 22, clock + ' Uhr. Ein Run noch, dann Schluss. Sicher.', clock + '. One more run, then bed. Sure.'],
      ['weekend', day === 0 || day === 6, 'Wochenende! Zeit für einen langen Run.', 'Weekend! Time for a long run.'],
      ['monday', day === 1, 'Montag. Selbst die Maschinen sind müde.', 'Monday. Even the machines are tired.'],
    ];
    const open = all.filter(t => t[1] && t[0] !== st.lastDyn);
    if (!open.length) return '';
    const t = open[Math.floor(Math.random() * open.length)];
    st.lastDyn = t[0];
    return de ? t[2] : t[3];
  },

  // fresh: a click asks for the next line; otherwise the current one stays until the next visit or a language switch
  show(el, fresh) {
    if (!el) return;
    if (fresh || this.text === null || this.lang !== Lang.code) {
      this.text = this.next();
      this.lang = Lang.code;
    }
    const text = this.text;
    el.textContent = text;
    el.hidden = !text;
    // long lines shrink so they stay beside the logo
    el.style.fontSize = text.length > 40 ? '17px' : text.length > 30 ? '19px' : '';
    // restart the pop-in, so a new line gets noticed
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  },
};

