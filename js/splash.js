'use strict';
// title screen splash lines, the tilted text beside the logo, coloured by its mood. a different one shows on every visit, and a line
// only comes back once every other line was shown. some are built from the player's own records, the clock or the date

// the vibe of a line picks its colour (css .splash[data-mood]); stats is for lines built from the player's records
const SPLASH_MOODS = ['hope', 'grim', 'combat', 'funny', 'lore', 'glitch', 'tip', 'stats'];

// [german, english, mood]
const SPLASH_LINES = [
  ['Eine Stadt leuchtet für ein Publikum aus Maschinen.', 'A whole city glowing for an audience of machines.', 'lore'],
  ['Regen auf Chrom, und keiner hört ihn mehr.', 'Rain on chrome, and nobody left to hear it.', 'grim'],
  ['NEONSTRASSEN: Parken ist jetzt gratis.', 'NEON STREETS: parking is free now.', 'funny'],
  ['Die FABRIK kennt keine Pause und keine Gnade.', 'No breaks in the FACTORY. No mercy either.', 'grim'],
  ['Qualitätskontrolle bestanden: noch ein Jäger.', 'Quality control approved another hunter.', 'grim'],
  ['FABRIK: Funkenflug statt Feierabend.', 'FACTORY: all sparks, no closing time.', 'lore'],
  ['Achtung, Stufe. Achtung, Wasser. Achtung, Egel.', 'Mind the step. Mind the water. Mind the Leech.', 'funny'],
  ['Im UNTERGRUND haben Pfützen große Pläne.', 'The SUBLEVEL has puddles with ambitions.', 'funny'],
  ['Unten überlebten die Bahnsteige ihre Fahrgäste.', 'Down here, platforms outlived the passengers.', 'grim'],
  ['Serverschränke summen etwas Böses.', 'Server racks, humming something wicked.', 'lore'],
  ['RECHENZENTRUM: kein Boss, nur vier wütende Elites.', 'DATA CENTER: no boss, just four angry elites.', 'combat'],
  ['Ein Paket kippt. Dann noch eins. Hallo, Abgrund.', 'A packet corrupts. Then another. Hello, Abyss.', 'glitch'],
  ['SENDETURM: Top-Empfang, grauenhafte Nachbarn.', 'Great reception on THE SPIRE. Awful neighbours.', 'funny'],
  ['Asche rieselt auf den SENDETURM wie Rauschen.', 'Ash falls on THE SPIRE like slow static.', 'lore'],
  ['Kein Grundriss im ABGRUND, nur Risse.', 'No floor plan in THE ABYSS, only rifts.', 'lore'],
  ['Im ABGRUND ruckelt sogar die Dunkelheit.', 'Even the darkness stutters in THE ABYSS.', 'glitch'],
  ['Monolithen im ABGRUND. Wer hat die bestellt?', 'Monoliths in THE ABYSS. Who ordered monoliths?', 'funny'],
  ['Krabbler laufen nie geradeaus. Aus Prinzip.', 'Crawlers never walk straight. On principle.', 'funny'],
  ['Ein Schwarmbot ist süß. Vierzig sind Wetter.', 'One Swarm Bot is cute. Forty is weather.', 'combat'],
  ['Drohnen zielen dahin, wo du gleich sein wirst.', 'Drones aim where you will be, not where you are.', 'combat'],
  ['Panzer stampfen zuerst. Fragen stellen sie nie.', 'Tanks stomp first and ask questions never.', 'combat'],
  ['Bomber lösen nur Hinfahrt. Endstation: du.', 'Bombers: a one-way ticket, and you are the stop.', 'combat'],
  ['Kumpel oder nicht: Bomber sprengen alle mit.', 'Friendly fire? Bombers never heard of it.', 'combat'],
  ['Der Laser eines Scharfschützen ist kein Kompliment.', 'A Sniper\'s laser on you is not a compliment.', 'combat'],
  ['Schildeinheiten halten sich für mutige Türen.', 'Shield Units think they are very brave doors.', 'funny'],
  ['Teleporter kommen ungebeten. Und mit Kugeln.', 'Teleporters: uninvited, and they bring bullets.', 'combat'],
  ['Elite-Nekrodrohnen holen zwei zurück. Streber.', 'Elite Necro Drones bring back two. Overachievers.', 'combat'],
  ['Nekrodrohnen nennen das Recycling.', 'Necro Drones call it recycling.', 'funny'],
  ['Elite-Jäger malen erst eine Linie. Dann rennen sie.', 'Elite Hunters draw a line first. Then they run it.', 'combat'],
  ['Oranger Kreis am Boden? Die Mörsereinheit grüßt.', 'Orange circle under you? Mortar Unit says hi.', 'combat'],
  ['Splitter sterben allein und kommen zu dritt.', 'Splitters die as one and come back as three.', 'combat'],
  ['Glitch-Phantome flackern weg, sobald du zielst.', 'Glitch Wraiths flicker out right when you aim.', 'glitch'],
  ['Ein Egel will kuscheln. Dash, das hasst er.', 'A Leech wants a hug. Dash, it hates that.', 'funny'],
  ['Wachtürme bestrafen jeden, der stillsteht.', 'Sentry Turrets punish standing still.', 'combat'],
  ['Ein Heuler brüllt, und alle drehen auf.', 'A Howler screams and the whole crowd speeds up.', 'combat'],
  ['Schildpylonen: drei Leibwächter, null Beine.', 'Shield Pylons: three bodyguards, zero legs.', 'funny'],
  ['Null-Echo: eine NULL-Kopie mit Ablaufdatum.', 'Null Echo: a NULL copy with an expiry date.', 'lore'],
  ['Null-Echos hinterlassen zwölf Kugeln zum Abschied.', 'Null Echoes leave twelve bullets as a goodbye.', 'combat'],
  ['Keine Maschine hier bekam je den Stopp-Befehl.', 'No machine here ever got the order to stop.', 'grim'],
  ['Krabbler schicken ist die Fürsorge der Stadt.', 'Sending Crawlers is the city\'s way of caring.', 'funny'],
  ['Tief drinnen will jeder Panzer ein Schwarmbot sein.', 'Deep down, every Tank wants to be a Swarm Bot.', 'funny'],
  ['Ein Wachturm blinzelt nie. Seit Jahren nicht.', 'A Sentry Turret has not blinked in years.', 'lore'],
  ['Maschinen schlafen nicht. Sie lauern im Leerlauf.', 'Machines do not sleep. They idle. Menacingly.', 'grim'],
  ['Glitch-Phantome: Gerüchte mit Kontaktschaden.', 'Glitch Wraiths: rumours with contact damage.', 'glitch'],
  ['Schwarmbots haben keine Namen, nur Nummern.', 'Swarm Bots have no names, only numbers.', 'grim'],
  ['Anleitungen liest hier keine einzige Maschine.', 'Not one machine here has read its manual.', 'funny'],
  ['DER WÄCHTER rammt Wände. Die Wände gewinnen.', 'THE WARDEN charges walls. Walls win.', 'funny'],
  ['Laser: ja. Humor: nein. Das ist DER WÄCHTER.', 'Lasers, yes. Humour, no. That is THE WARDEN.', 'combat'],
  ['Frag DEN WÄCHTER, was er bewacht. Vergessen.', 'Ask THE WARDEN what it guards. It forgot.', 'lore'],
  ['SCHWARM-ÜBERLASTUNG: Kollektiv mit Kopfweh.', 'HIVE OVERLOAD: a hive mind with a headache.', 'funny'],
  ['DER SCHWARMGEIST: viele Stimmen, schlechte Laune.', 'THE SWARM MIND: many voices, one bad mood.', 'combat'],
  ['Die letzte Fahrt ist nie pünktlich. Nur präzise.', 'The last train is never on time. Only on target.', 'combat'],
  ['Kugelwände mit einer Lücke. Bitte einsteigen!', 'Bullet walls with one gap. All aboard!', 'combat'],
  ['Hier unten fahren noch Züge. Mitten durch dich.', 'Trains still run down here. Through you.', 'combat'],
  ['HALO ist noch auf Empfang. Sag was Nettes.', 'HALO is still listening. Say something nice.', 'lore'],
  ['Drei Wachtürme weg, und HALO spürt wieder was.', 'Break three Sentry Turrets and HALO feels it again.', 'combat'],
  ['HALOs Ring zieht zu? Ab in die Mitte.', 'HALO\'s ring closing? Hug the centre.', 'tip'],
  ['Bei HALO regnet Satellitenschrott wie Konfetti.', 'Satellite debris falls like confetti near HALO.', 'combat'],
  ['NULL hat drei Phasen und null Gelassenheit.', 'NULL has three phases and zero chill.', 'combat'],
  ['Am Ende schrumpft NULL sogar die Arena.', 'Near the end, NULL even shrinks the arena.', 'combat'],
  ['Die Stimme des Abgrunds spricht nur in Kugeln.', 'The Voice of the Abyss speaks only in bullets.', 'combat'],
  ['NULL-WELLE: kein Surfbericht.', 'NULL WAVE: not a surf report.', 'funny'],
  ['Durch NULL teilen bleibt eine schlechte Idee.', 'Dividing by NULL is still a bad idea.', 'funny'],
  ['Letzte Schicht der Signalwache: UNIT-07.', 'Last shift of the Signal Guard: UNIT-07.', 'lore'],
  ['UNIT-07: keine echten Schwächen. Außer Einsamkeit.', 'UNIT-07: no real weaknesses. Except loneliness.', 'grim'],
  ['KIRA: zerbrechlich, flink und schon hinter dir.', 'KIRA: fragile, quick, already behind you.', 'hope'],
  ['KIRA war ein Prototyp. Der Prototyp hat gewonnen.', 'KIRA was a prototype. The prototype won.', 'hope'],
  ['Fürs Netz gebaut, nicht fürs Überleben: VESPER.', 'Built for the network, not for survival: VESPER.', 'lore'],
  ['VESPER bestellt Satellitenstrahlen zum Mitnehmen.', 'VESPER orders satellite beams to go.', 'funny'],
  ['TITAN ist langsam. Der Boden übt Geduld.', 'TITAN is slow. The ground learned patience.', 'funny'],
  ['Wo TITAN anhält, beginnt eine Festung.', 'Where TITAN stops, a fortress starts.', 'hope'],
  ['Vier Chassis, ein Signal, keine Verstärkung.', 'Four frames, one signal, no backup.', 'grim'],
  ['SIGNALSTÄRKE 3%. Immerhin nicht null.', 'SIGNAL STRENGTH 3%. Still more than zero.', 'hope'],
  ['Du bist die letzte Einheit online. Kein Stress.', 'You are the last unit online. No pressure.', 'grim'],
  ['Die Lichter der Stadt warten, bis NULL schweigt.', 'City lights wait for NULL to go quiet.', 'hope'],
  ['SIGNAL VERLOREN ist nur eine Pause mit Drama.', 'SIGNAL LOST is just a pause with drama.', 'hope'],
  ['Die Stadt vergisst dich jeden Run. Du sie nie.', 'The city forgets you every run. You remember.', 'lore'],
  ['Regen, Neon, Killermaschinen. Trautes Heim.', 'Rain, neon, rogue machines. Home sweet home.', 'funny'],
  ['Das Signal schreit. Dreh es mal leiser.', 'Screaming signal. Somebody turn it down.', 'glitch'],
  ['EINHEIT OFFLINE heißt nicht Tschüss. Nur Neustart.', 'UNIT OFFLINE is not a goodbye. Just a reboot.', 'hope'],
  ['Hinter der letzten Firewall gibt es keine Updates.', 'Beyond the last firewall, nobody updates anything.', 'grim'],
  ['Letztes Signal beim ersten Versuch? Mutig.', 'Last Signal on the first try? Bold.', 'funny'],
  ['EILMELDUNG: Regen noch nass, Neon noch an.', 'BREAKING: rain still wet, neon still on.', 'funny'],
  ['NEWS: Fabrik produziert mehr. Personal: vermisst.', 'NEWS: factory output up. Staff still missing.', 'funny'],
  ['VERKEHR: U-Linie wegen Geist verspätet.', 'TRAFFIC: underground line delayed by a ghost.', 'funny'],
  ['SPORT: Krabbler siegen erneut. Durch Masse.', 'SPORTS: Crawlers win again. Numbers game.', 'funny'],
  ['WERBUNG: Dein Chassis, jetzt mit Extralöchern.', 'AD: your chassis, now with extra holes.', 'funny'],
  ['FUNDBÜRO: Satellit entlaufen, hört auf HALO.', 'LOST AND FOUND: one satellite, answers to HALO.', 'funny'],
  ['STADTINFO: Egel bitte nicht füttern.', 'CITY NOTICE: please do not feed the Leeches.', 'funny'],
  ['JOBANGEBOT: Signalwache, Teamgröße eins.', 'HIRING: Signal Guard. Team size, one.', 'funny'],
  ['RÜCKRUF: Bomber können explodieren. Soll so.', 'RECALL: Bombers may explode. That is the product.', 'funny'],
  ['FAHRPLAN: DER SCHAFFNER geht nie in Rente.', 'TRANSIT: THE CONDUCTOR refuses to retire.', 'funny'],
  ['DURCHSAGE: DER SCHWARMGEIST nimmt keine Fragen.', 'PSA: THE SWARM MIND is not taking questions.', 'funny'],
  ['ZU VERMIETEN: Wohnung am SENDETURM, HALO inklusive.', 'FOR RENT: flat on THE SPIRE, HALO included.', 'funny'],
  ['HOROSKOP: Bald begegnet dir etwas Rotes. NULL.', 'HOROSCOPE: you will soon meet someone red. NULL.', 'funny'],
  ['Graffiti: NULL WAR HIER. NULL IST NOCH HIER.', 'Graffiti: NULL WAS HERE. NULL IS STILL HERE.', 'grim'],
  ['Gekritzelt im UNTERGRUND: SCHNELLER SCHWIMMEN', 'Scrawled in the SUBLEVEL: SWIM FASTER', 'lore'],
  ['Auf einem Serverschrank: AUS UND WIEDER AN', 'On a server rack: TURN IT OFF AND ON AGAIN', 'funny'],
  ['An einer Wand der NEONSTRASSEN: DAS LICHT LÜGT', 'Painted in NEON STREETS: THE LIGHTS ARE LYING', 'lore'],
  ['In DEN WÄCHTER geritzt: HERUMLUNGERN VERBOTEN', 'Scratched into THE WARDEN: NO LOITERING', 'funny'],
  ['Aufkleber auf einem Panzer: WIE FAHRE ICH?', 'Sticker on a Tank: HOW IS MY DRIVING?', 'funny'],
  ['D13ser Spruch 1st l3icht k0rrup7.', 'Th1s spl4sh t3xt is sl1ghtly c0rrupt3d.', 'glitch'],
  ['Rauschen ist nur die Stadt, die sich räuspert.', 'Static is just the city clearing its throat.', 'glitch'],
  ['Eben stand hier was anderes. Signaldrift.', 'Something else was written here. Signal drift.', 'glitch'],
  ['Bitte warten, dein Spruch puffert.', 'Please hold, your splash is buffering.', 'glitch'],
  ['Fehler 404: Menschen nicht gefunden.', 'Error 404: humans not found.', 'glitch'],
  ['Glitches sind der Abgrund, der von innen klopft.', 'Glitches are the Abyss knocking from inside.', 'glitch'],
  ['Flackert das Bild? Das ist nicht dein Monitor.', 'Screen flickering? That is not your monitor.', 'glitch'],
  ['Jeder Glitch hier war mal ein braves Pixel.', 'Every glitch here was once a perfectly good pixel.', 'glitch'],
  ['Es regnet, seit der letzte Mensch ging.', 'It has rained since the last human left.', 'grim'],
  ['Jede Pfütze spiegelt eine zweite, leere Stadt.', 'Each puddle mirrors a second, emptier city.', 'lore'],
  ['Allein in der Stadt, doch die Musik spielt noch.', 'Alone in the city, but the music still plays.', 'hope'],
  ['Selbstgespräche zählen auch als Signal.', 'Talking to yourself counts as a signal.', 'funny'],
  ['Kein High-Five nach dem Boss. Dann halt Luft.', 'Nobody to high-five after a boss. Air it is.', 'grim'],
  ['Am Signaltor wartet niemand. Geh trotzdem.', 'No one waits at the Signal Gate. Go anyway.', 'hope'],
  ['Sechs Bezirke. Viele Versuche. Ein Signal.', 'Six districts. Many tries. One signal.', 'hope'],
  ['Datensplitter: die letzte Währung der Stadt.', 'Data Shards: the city\'s last currency.', 'lore'],
  ['Aufträge von Fremden in einer toten Stadt? Klar.', 'Contracts from strangers in a dead city? Sure.', 'funny'],
  ['Kuriere verraten nie, was sie transportieren.', 'Couriers never say what they carry.', 'lore'],
  ['Störsender: Jemand da draußen will Stille.', 'Jammers: someone out there wants silence.', 'lore'],
  ['GEISTERPROTOKOLL: Sei ein Geist, aber unverletzt.', 'GHOST PROTOCOL: be a ghost, but an unhurt one.', 'tip'],
  ['KOPFGELD: Der Jäger hat einen Preis. Du auch.', 'BOUNTY: the hunter has a price. So do you.', 'combat'],
  ['SIGNALSTILLE: Nicht mal Aufträge rufen noch an.', 'SIGNAL SILENCE: even contracts stop calling.', 'grim'],
  ['EIN JÄGER HAT DEIN SIGNAL. Er legt nicht auf.', 'A HUNTER HAS YOUR SIGNAL. It will not hang up.', 'grim'],
  ['Schöne Aussicht am SENDETURM. Keine Zeit dafür.', 'Nice view up on THE SPIRE. No time to enjoy it.', 'funny'],
  ['Längst aufgegeben: die Kühler im RECHENZENTRUM.', 'Coolers in the DATA CENTER gave up long ago.', 'grim'],
  ['Wetterbericht im ABGRUND: ein Wort. Leere.', 'THE ABYSS weather report is one word: void.', 'funny'],
  ['Abtrünnige Maschinen, aber kein Kundenservice.', 'Rogue machines, and not a single help desk.', 'funny'],
  ['Die Neonschilder werben noch. Für niemanden.', 'The neon signs still advertise. To no one.', 'grim'],
  ['Photonensturm braucht Beschleunigerspulen.', 'Photon Storm runs on Velocity Coils.', 'tip'],
  ['Nova-Streuung: Wenn Kugeln explodieren lernen.', 'Nova Scatter: when pellets learn to explode.', 'combat'],
  ['Annihilator-Krits treffen dreifach hart.', 'Annihilator crits hit for triple damage.', 'combat'],
  ['Tesla-Sturm: Jeder Sprung gabelt sich.', 'Tesla Tempest: every jump forks in two.', 'combat'],
  ['Kreissägen-Halo frisst feindliche Geschosse.', 'Buzzsaw Halo eats enemy bullets for lunch.', 'combat'],
  ['Schwarmflotte: Deine Drohnen haben Raketenschein.', 'Hive Fleet: your drones got a missile license.', 'combat'],
  ['Wer im Ereignishorizont stirbt, explodiert.', 'Event Horizon: enemies die, then explode.', 'combat'],
  ['Energiepistole plus Schnellzyklus: Nova-Repetierer', 'Energy Pistol plus Rapid Cycler: Nova Repeater.', 'tip'],
  ['Bereite Evolutionen drängeln sich nach vorn.', 'Ready evolutions cut the line.', 'tip'],
  ['Evolution erst ab Stufe 5. Waffen schwänzen nicht.', 'Evolving needs level 5. Weapons do not skip class.', 'tip'],
  ['Waffenkarten verraten, womit sie sich entwickeln.', 'Weapon cards tell you which upgrade evolves them.', 'tip'],
  ['Die Railgun durchschlägt auch Schilde. Frech.', 'The Railgun pierces shields. Rude, but true.', 'combat'],
  ['80 Datensplitter für Kettenblitz. Lohnt sich.', '80 Data Shards buy you Arc Lightning. Worth it.', 'tip'],
  ['Drohnenschwarm zielt allein. Hand ausschütteln.', 'Drone Swarm aims on its own. Stretch your wrist.', 'tip'],
  ['Kreisende Klingen: Abstand halten, bitte.', 'Orbiting Blades: personal space, enforced.', 'combat'],
  ['Plasma-Schrotflinte: Rückstoß statt Umarmung.', 'Plasma Shotgun: brutal knockback, zero hugs.', 'combat'],
  ['Plasmagewehr: zehn Schuss pro Sekunde.', 'Plasma Rifle: ten bolts a second, no breaks.', 'combat'],
  ['Kein Ausrüstungsterminal? Dann Energiepistole.', 'No Loadout Terminal? Energy Pistol it is.', 'tip'],
  ['Zusatzhalterung: 420 Splitter für eine Waffe mehr.', 'Auxiliary Mount: 420 shards for one more gun.', 'tip'],
  ['Glaskanone: +50 % Schaden, +25 % Reue.', 'Glass Cannon: +50% damage, +25% regret.', 'funny'],
  ['Überlastbetrieb: schneller feuern, dünner Rumpf.', 'Overclock: faster trigger, thinner chassis.', 'tip'],
  ['Unter 10 % HP? Das Exekutionsprotokoll winkt.', 'Below 10% HP? Execution Protocol says goodbye.', 'combat'],
  ['Tötungsrausch stapelt bis +40 %. Nicht aufhören!', 'Kill Frenzy stacks to +40%. Keep them coming.', 'combat'],
  ['Adrenalinschub: Aua heißt jetzt schneller.', 'Adrenal Surge: getting hit is a buff now.', 'tip'],
  ['Novaherz: Unter 30 % HP gibt es Feuerwerk.', 'Nova Heart: panic at 30% HP, but loudly.', 'combat'],
  ['Chronobruch: Du dashst, die Welt bremst.', 'Chronobreak: dash, and the world slows down.', 'tip'],
  ['Endlosschleife: Fähigkeit, Dash, von vorn.', 'Infinite Loop: ability, dash, repeat.', 'tip'],
  ['Sturmrufer: bis zu fünf Blitze jede Sekunde.', 'Storm Caller: up to five bolts, every second.', 'combat'],
  ['Spiegelprotokoll deckt dir den Rücken.', 'Mirror Protocol covers your back. Literally.', 'tip'],
  ['Singularitätsmunition: 15 Treffer, ein Loch.', 'Singularity Rounds: hit 15, get a black hole.', 'combat'],
  ['Quantenteilung: ein Geschoss, zwei Meinungen.', 'Quantum Split: one bullet, two opinions.', 'funny'],
  ['Abprall-Matrix: Geschosse ohne Feierabend.', 'Ricochet Matrix: bullets that refuse to retire.', 'combat'],
  ['Kettenreaktion: Explosionen machen Explosionen.', 'Chain Reaction: explosions that explode more.', 'combat'],
  ['Kryo-Munition: Cool bleiben, +25 % Schaden.', 'Cryo Rounds: chill out, take +25% damage.', 'tip'],
  ['Brandkern: Brände stapeln nicht. Leider.', 'Incendiary Core: burns do not stack. Sorry.', 'tip'],
  ['Blutkreislauf: Jeder Krit ist ein Pflaster.', 'Blood Circuit turns every crit into a bandage.', 'tip'],
  ['Statikfeld: Nähe hat ihren Preis.', 'Static Field: a hug that bites back.', 'combat'],
  ['Phasen-Dash: Deine Spur tut weh.', 'Phase Dash: leave a trail, not a footprint.', 'tip'],
  ['Schwungmotor: Stillstand ist was für Geschütze.', 'Momentum Engine: standing still is for turrets.', 'tip'],
  ['Deflektorschild: Ein Fehler alle 14 s ist gratis.', 'Deflector Shield: one free mistake every 14 s.', 'tip'],
  ['Naniten-Reparatur kommt nur, wenn du sie brauchst.', 'Nanite Repair only shows up when you need it.', 'hope'],
  ['Magnetspule: Die Kristalle kommen zu dir.', 'Magnetic Coil: let the crystals come to you.', 'tip'],
  ['Meisterschaft: Magnetspule. Doppelte Reichweite.', 'Mastery: Magnetic Coil doubles your reach.', 'tip'],
  ['Rang voll, Meisterschaft, dann Overdrive.', 'Full rank, then Mastery, then Overdrive.', 'tip'],
  ['Overdrive-Ränge enden nie. Deine Zeit schon.', 'Overdrive ranks never run out. Your time does.', 'tip'],
  ['Energiezellen Rang 7? Willkommen im Overdrive.', 'Rank 7 of Power Cells? That is Overdrive.', 'tip'],
  ['Meisterschaft: Panzerung heilt dich komplett.', 'Mastery: Plating comes with a full repair.', 'tip'],
  ['Mehrfachschuss-Array mit Railgun? +20 % Schaden.', 'Multishot Array on a Railgun? +20% damage.', 'tip'],
  ['Begleitdrohne: Freund ohne Waffenplatz.', 'Combat Drone needs no weapon slot. Free friend.', 'hope'],
  ['Krits: 150 %. Hohlspitz-Protokoll will mehr.', 'Crits hit 150%. Hollow-Point Protocol wants more.', 'combat'],
  ['Schockleiter: Blitze teilt man gern.', 'Shock Conductors: sharing lightning is caring.', 'funny'],
  ['Gravitationskollaps? Nur mit schwarzem Loch.', 'Gravity Collapse? Only with a black hole.', 'tip'],
  ['Servo-Boost: Weglaufen ist auch ein Build.', 'Servo Boost: running away is a valid build.', 'funny'],
  ['Energieregler: öfter E drücken, weniger warten.', 'Energy Regulator: more E, less waiting.', 'tip'],
  ['Kinetische Penetratoren: Einer ist keiner.', 'Kinetic Penetrators: why stop at one?', 'combat'],
  ['Dash-Kondensator: Mehr Leertaste pro Minute.', 'Dash Capacitor: more space bar per minute.', 'tip'],
  ['Beim Dash bist du unverwundbar. Nutz das.', 'You are invulnerable while dashing. Use it.', 'tip'],
  ['Unter 0,45 s Dash-Abklingzeit geht nichts.', 'Dash cooldown bottoms out at 0.45 seconds.', 'tip'],
  ['Stehst du still, dasht du in Zielrichtung.', 'Standing still? Your dash follows your aim.', 'tip'],
  ['Dash zu früh gedrückt? Zählt trotzdem.', 'Pressed dash a bit early? It still counts.', 'tip'],
  ['Maus auf dir? Das Zielen dreht nicht mehr durch.', 'Cursor on yourself? Your aim no longer spins out.', 'tip'],
  ['F schaltet Dauerfeuer. Dein Zeigefinger dankt.', 'Press F to toggle auto-fire. Save your finger.', 'tip'],
  ['Wahrscheinlichkeitsmotor: Das erste Blatt lügt.', 'Probability Engine: because the first hand lied.', 'funny'],
  ['Tasten 1 bis 4 wählen Upgrades. Ganz ohne Maus.', 'Keys 1 to 4 pick upgrades. No mouse required.', 'tip'],
  ['Neuronale Verbindung: vier Karten statt drei.', 'Neural Link: four cards instead of three.', 'tip'],
  ['GEHÄRTET: Zähe Gegner, dafür eine Karte mehr.', 'HARDENED: beefy enemies now, extra card all run.', 'tip'],
  ['ÜBERTAKTET: Sie rennen, du triffst härter.', 'OVERCLOCKED: they get faster, you hit harder.', 'tip'],
  ['BRÜCHIGER RAHMEN tut weh und lehrt viel.', 'BRITTLE FRAME: it hurts, but you learn fast.', 'tip'],
  ['BLACKOUT: weniger Sicht, mehr Splitter.', 'BLACKOUT: see less, collect more shards.', 'tip'],
  ['SIGNALSTILLE: Aufträge weg, Upgrade sofort.', 'SIGNAL SILENCE trades contracts for a free pick.', 'tip'],
  ['INSTABIL: Weg vom frischen Schrott!', 'VOLATILE: step away from fresh scrap.', 'tip'],
  ['GEJAGT: Einer folgt dir. Erledige ihn zuerst.', 'HUNTED: something follows you. Kill it first.', 'combat'],
  ['AUSGEZEHRT: Kurz schwach, lange +2,5 HP/s.', 'DRAINED: briefly weak, +2.5 HP/s all run.', 'tip'],
  ['Anomalien sind Pflicht. Wähl dein Gift.', 'Anomalies are mandatory. Pick your poison.', 'tip'],
  ['Der Nachteil geht, der Anomalie-Bonus bleibt.', 'The drawback leaves. The anomaly bonus stays.', 'tip'],
  ['Acht Anomalien, keine kommt zweimal pro Run.', 'Eight anomalies, and none repeats in a run.', 'tip'],
  ['Auftrag vergeigt? Nur die Belohnung ist weg.', 'Failed a contract? You only lose the reward.', 'hope'],
  ['GEISTERPROTOKOLL: 32 s unberührt bleiben.', 'GHOST PROTOCOL: 32 seconds of not being hit.', 'tip'],
  ['ZONENKONTROLLE: 22 s nicht weichen.', 'ZONE CONTROL: hold your ground for 22 s.', 'tip'],
  ['UPLINK: Drei Knoten, null Passwörter.', 'UPLINK: three nodes, zero passwords.', 'funny'],
  ['KURIER: Babysitten, jetzt mit Plasma.', 'COURIER: babysitting, now with plasma.', 'funny'],
  ['STÖRSENDER: drei Stück, ein schlechter Tag.', 'JAMMER SHUTDOWN: three jammers, one bad day.', 'combat'],
  ['KOPFGELD: Der markierte Jäger lohnt den Umweg.', 'BOUNTY: the marked hunter is worth the detour.', 'combat'],
  ['SÄUBERUNGSBEFEHL: Schnelle Killer, mehr Arbeit.', 'PURGE ORDER: kill fast, and it asks for more.', 'combat'],
  ['BERGUNG: Irgendwer muss die Fragmente holen.', 'SALVAGE: somebody has to pick up the fragments.', 'tip'],
  ['Auftragssignale warten auf dich. Kurz.', 'Contract beacons wait for you. Briefly.', 'tip'],
  ['Boss im Anmarsch? Dein Auftrag geht höflich.', 'Boss incoming? Your contract bows out politely.', 'funny'],
  ['Jede Elite lässt einen Signal-Cache fallen.', 'Every elite drops a Signal Cache. Every one.', 'tip'],
  ['Signal-Cache: Gewöhnliches muss draußen bleiben.', 'Signal Cache: no commons allowed inside.', 'tip'],
  ['Signal-Caches geben niemals Overdrive.', 'Signal Caches never hand out Overdrive.', 'tip'],
  ['Auch ein gescheiterter Run zahlt Datensplitter.', 'Even a failed run pays out Data Shards.', 'hope'],
  ['Aufgeben bringt trotzdem Splitter. Verlockend.', 'Abandoning a run still earns shards. Tempting.', 'funny'],
  ['Absichtlich sterben nennt man Forschung.', 'Dying on purpose is called research.', 'funny'],
  ['Noch ein Run. Das Signal besteht darauf.', 'One more run. The signal insists.', 'hope'],
  ['Jedes EINHEIT OFFLINE endet mit Splitter-Quittung.', 'Every UNIT OFFLINE ends with a shard receipt.', 'hope'],
  ['Dieser Run wird es. Sagte jeder Run davor.', 'This run is the one. Said every run ever.', 'funny'],
  ['Nur noch fünf Minuten. Der Run dauert dreißig.', 'Just five more minutes. The run is thirty.', 'funny'],
  ['Signal verloren: 20 Splitter für den ersten Run.', 'Signal Lost: 20 shards just for your first run.', 'tip'],
  ['Unberührbar: Boss besiegen, ohne Kratzer.', 'Untouchable: beat a boss without a scratch.', 'combat'],
  ['Kritische Masse will 1.500 Schaden am Stück.', 'Critical Mass wants one hit of 1,500 damage.', 'combat'],
  ['Schrott-Tsunami: 3.000 Kills. Besen mitbringen.', 'Scrap Tsunami: 3,000 kills. Bring a broom.', 'combat'],
  ['Unaufhaltsam: 150 Kills, nie über 2,5 s Pause.', 'Chain Breaker: 150 kills, no 2.5 s gaps.', 'combat'],
  ['Kill-Serien bei 25, 50 und 100 bringen Energie.', 'Kill streaks of 25, 50 and 100 grant energy.', 'combat'],
  ['Sechs Aufträge ohne Pleite? Dann Zuverlässig.', 'Six contracts, no fails. Then you are Reliable.', 'tip'],
  ['Hochgerüstet: Stufe 30 erreichen. Klingt leicht.', 'Overclocked: reach level 30. Sounds easy, right?', 'funny'],
  ['Geist im Draht: Sieg mit KIRA, trotz -30 % HP.', 'Ghost in the Wire: win as KIRA, -30% HP and all.', 'tip'],
  ['Unbewegliches Objekt: Gewinne mit TITAN. Langsam.', 'Immovable Object: win as TITAN, slowly.', 'funny'],
  ['Notfall-Neustart: Der erste Tod zählt nicht.', 'Emergency Reboot: the first death is a rehearsal.', 'hope'],
  ['Schnellstart: Stufe 1 war eh langweilig.', 'Quick Boot: skip level 1, it was boring anyway.', 'funny'],
  ['Datensiphon: 15 % Aufschlag auf jede Run-Beute.', 'Data Siphon taxes every run. 15% for you.', 'tip'],
  ['Glücksprotokoll: Legendäres, zeig dich öfter!', 'Fortune Protocol: legendaries, show up more!', 'tip'],
  ['Ablativpanzerung zieht jedem Treffer 1 ab.', 'Ablative Plating shaves 1 damage off every hit.', 'tip'],
  ['Selbstreparaturschleife: 0,25 HP pro Sekunde. Süß.', 'Self-Repair Loop: a quarter HP a second. Cute.', 'funny'],
  ['Ein DATENMAGNET holt jeden Kristall der Karte.', 'A DATA MAGNET pulls every crystal on the map.', 'tip'],
  ['Erfahrungskristalle verschwinden nie. Sie warten.', 'XP crystals never despawn. They just wait.', 'tip'],
  ['Kristalle außer Sicht verschmelzen einfach.', 'Crystals out of sight quietly merge.', 'tip'],
  ['Liegengebliebene Beute kommt mit durchs Tor.', 'Loot left behind follows you through the gate.', 'tip'],
  ['Energiesparen ist ab Werk an. Dein Laptop jubelt.', 'Power Saver is on by default. Your laptop cheers.', 'funny'],
  ['Menü im Hintergrund? Energiesparen döst bei 8 FPS.', 'Menu in the background? Power Saver naps at 8 FPS.', 'tip'],
  ['FPS-Limit ganz nach rechts: UNBEGRENZT.', 'Slide the FPS limit all the way: UNLIMITED.', 'tip'],
  ['Pause nötig? Speichern, beenden, später weiter.', 'Need a break? Save and quit, the run waits.', 'tip'],
  ['Neuer Browser? Code exportieren, alles bleibt.', 'Switching browsers? Export a code, keep shards.', 'tip'],
  ['Blinkschlag: zwei Sekunden garantierte Krits.', 'Blink Strike: two seconds of guaranteed crits.', 'combat'],
  ['Zeitdehnung: Die anderen laufen auf 30 %.', 'Time Dilation: everyone else is at 30% speed.', 'tip'],
  ['EMP-Stoß löscht Geschosse. Sehr ordentlich.', 'EMP Burst deletes bullets. Very tidy.', 'funny'],
  ['Orbitalschlag: zeigen, warten, entschuldigen.', 'Orbital Strike: point, wait, apologize.', 'combat'],
  ['Stufe 1 braucht nur 18 Erfahrung. Genieß es.', 'Level 1 takes 18 XP. It only gets worse.', 'funny'],
  ['Level-ups pausieren den Kampf. Lies die Karten.', 'Level-ups pause the fight. Read the cards.', 'tip'],
  ['Tiefere Bezirke, seltenere Karten.', 'Deeper districts deal rarer cards.', 'tip'],
  ['Frühe Level-ups bieten gern neue Waffen an.', 'Your first level-ups love offering new weapons.', 'tip'],
  ['MK VIII ist kein Modell. Es ist eine Einstellung.', 'MK VIII is not a model. It is an attitude.', 'hope'],
  ['Die Gleise im Sublevel sind nicht stillgelegt.', 'The sublevel tracks are not decommissioned.', 'combat'],
  ['Der Zug hat Vorfahrt. Immer.', 'The train has right of way. Always.', 'funny'],
  ['Dash durch den Zug. Sag später, es war Absicht.', 'Dash through the train. Claim it was the plan.', 'tip'],
  ['Jede Waffe an deinem Chassis hat einen Namen. Du kennst ihn nur nicht.', 'Every gun on your chassis has a name. You just never asked.', 'lore'],
  ['Das Schild zerbricht. Das ist sein Job.', 'The shield shatters. That is its job.', 'hope'],
  ['Der Kran in der Fabrik hat seit Jahren keine Wartung gesehen.', 'The factory crane has not seen maintenance in years.', 'grim'],
  ['Schmelzgut: heißer als deine Build-Idee.', 'Molten load: hotter than your build idea.', 'funny'],
  ['Die Gegner im Abyss haben mehr Augen als nötig.', 'Abyss enemies have more eyes than strictly necessary.', 'grim'],
  ['Taste U. Vollbild. Keine Fragen.', 'Press U. Fullscreen. No questions asked.', 'tip'],
  ['Schrotflinte. Ratsch-klack. Du weißt, was kommt.', 'Shotgun. Rack-rack. You know what comes next.', 'combat'],
  ['Konvoi-Fahrer bremsen nicht. Sie haben keine Bremsen.', 'Convoy drivers do not brake. They do not have brakes.', 'funny'],
  ['Fahrplan des Sublevels: kommt, wenn du stehst.', 'Sublevel timetable: arrives whenever you stand still.', 'funny'],
  ['Zwölf Gegner auf den Gleisen. Du nennst es Taktik.', 'Twelve enemies on the tracks. You call it tactics.', 'combat'],
  ['Der Ionensturm hält nichts von Deckung.', 'The ion storm does not believe in cover.', 'grim'],
  ['Irgendwo fährt ein Zug ohne Fahrgäste. Nur mit Absicht.', 'Somewhere a train runs without passengers. Only intent.', 'lore'],
  ['Bitte zurücktreten. Die Türen schließen nicht.', 'Please stand back. The doors do not close.', 'glitch'],
];

const Splash = {
  KEY: 'nullwave.splash.v1',
  state: null,
  ids: null,
  // the line on screen and its language: coming back from a submenu shows it again instead of burning an unseen one
  text: null,
  lang: '',
  mood: 'funny',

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
    this.mood = 'funny';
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
      this.mood = SPLASH_LINES[i][2];
    }
    this.save();
    return text || '';
  },

  // lines only a certain day gets
  special(de) {
    const d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate();
    const pick = (a, mood) => { this.mood = mood; return a[Math.floor(Math.random() * a.length)][de ? 0 : 1]; };
    if (md === 101) return pick([['Frohes neues Jahr, letzte Einheit!', 'Happy new year, last unit!'], ['Neues Jahr, gleiches Signal.', 'New year, same signal.']], 'hope');
    if (md === 214) return pick([['Das Signal hat dich gern. Wirklich.', 'The signal likes you. Really.']], 'hope');
    if (md === 401) return pick([['Heute doppelte XP! Nein. Aber fast.', 'Double XP today! No. But almost.']], 'funny');
    if (md === 1031) return pick([['Heute spuken sogar die Maschinen.', 'Tonight even the machines are haunted.']], 'grim');
    if (md >= 1224 && md <= 1226) return pick([['Frohe Weihnachten, auch den Maschinen!', 'Merry Christmas, machines included!'], ['Geschenke? Nur Datensplitter.', 'Presents? Only data shards.']], 'hope');
    if (md === 1231) return pick([['Letzter Tag im Jahr. Letzte Einheit. Passt.', 'Last day of the year. Last unit. Fitting.']], 'hope');
    return '';
  },

  // dynamic lines that are not records, and their mood
  TALK: { nowin: 'hope', runs: 'hope', deaths: 'hope', visits: 'funny', night: 'grim', morning: 'funny', late: 'funny', weekend: 'hope', monday: 'grim' },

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
    // records are stats; clock, calendar and visit lines are small talk
    this.mood = Object.hasOwn(this.TALK, t[0]) ? this.TALK[t[0]] : 'stats';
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
    el.dataset.mood = this.mood;
    el.hidden = !text;
    // long lines shrink so they stay beside the logo
    el.style.fontSize = text.length > 40 ? '17px' : text.length > 30 ? '19px' : '';
    // restart the pop-in, so a new line gets noticed
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  },
};

