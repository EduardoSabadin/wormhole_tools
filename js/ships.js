'use strict';
/* Classes de naves/objetos para traduzir D-Scan. threat: 0 inofensivo … 4 extremo */
window.SHIPS = (() => {
  const { t, tr } = I18N;
  const MINING_CLS = L('Mining', 'Mineração');
  const CLASSES = [
    [L('Capsule (pod)', 'Cápsula (pod)'), 0, L('Pilot with no ship, just the capsule.', 'Piloto sem nave, só a cápsula.'), 'Capsule'],
    ['Frigate', 1, L('Small, cheap ship. Alone it\'s rarely a threat.', 'Nave pequena e barata. Sozinha raramente é ameaça.'), 'Rifter|Merlin|Incursus|Punisher|Tristan|Kestrel|Atron|Executioner|Slasher|Condor|Tormentor|Breacher|Vigil|Griffin|Maulus|Crucifier|Bantam|Burst|Navitas|Inquisitor|Damavik'],
    [L('Exploration Frigate', 'Frigate de exploração'), 1, L('T1 exploration frigate. Barely fights — an explorer.', 'Frigate T1 de exploração. Mal luta — é um explorador.'), 'Heron|Magnate|Imicus|Probe'],
    ['Covert Ops', 1, L('Cloaky exploration ship. Usually an explorer — but also used to find targets.', 'Nave camuflável de exploração. Geralmente um explorador — mas também usada para achar alvos.'), 'Buzzard|Cheetah|Helios|Anathema|Astero'],
    ['Stealth Bomber', 3, L('<b>Cloaked</b> bomber: vanishes from D-scan and appears out of nowhere with torpedoes.', 'Bombardeiro <b>camuflado</b>: some do D-scan e aparece do nada com torpedos.'), 'Manticore|Hound|Nemesis|Purifier'],
    ['Interceptor', 2, L('Very fast, <b>immune to bubbles</b>. Used to tackle (pin) you.', 'Muito rápido, <b>imune a bubbles</b>. Usado para tacklear (prender) você.'), 'Stiletto|Malediction|Ares|Crow|Raptor|Taranis|Claw|Crusader'],
    ['Assault Frigate', 2, L('Tough T2 combat frigate.', 'Frigate de combate T2, resistente.'), 'Jaguar|Wolf|Hawk|Harpy|Enyo|Ishkur|Retribution|Vengeance'],
    ['Electronic Attack Frigate', 2, L('Electronic warfare frigate (jams, damps, webs).', 'Frigate de guerra eletrônica (jam, damp, web).'), 'Keres|Kitsune|Hyena|Sentinel'],
    ['Destroyer', 2, L('Lots of damage for its size. Common with highsec gankers.', 'Muito dano para o tamanho. Comum em gankers de highsec.'), 'Thrasher|Catalyst|Coercer|Cormorant|Algos|Dragoon|Corax|Talwar|Kikimora'],
    ['Interdictor', 3, L('Drops <b>BUBBLES</b> (nullsec/wh): you <b>can\'t warp</b> out.', 'Lança <b>BUBBLES</b> (nullsec/wh): você <b>não consegue warpar</b> pra fora.'), 'Sabre|Flycatcher|Heretic|Eris'],
    ['Tactical Destroyer (T3D)', 2, L('T3 destroyer with modes; strong in PvP.', 'Destroyer T3 com modos; forte em PvP.'), 'Svipul|Jackdaw|Hecate|Confessor'],
    ['Command Destroyer', 2, L('Has a <b>Micro Jump Field</b>: can drag you away from the gate.', 'Tem <b>Micro Jump Field</b>: pode puxar você para longe do gate.'), 'Stork|Bifrost|Magus|Pontifex|Draugur'],
    ['Cruiser', 2, L('T1 cruiser. Medium threat.', 'Cruiser T1. Ameaça média.'), 'Rupture|Stabber|Caracal|Moa|Thorax|Vexor|Omen|Maller|Arbitrator|Celestis|Blackbird|Bellicose|Scythe|Osprey|Exequror|Augoror|Vedmak'],
    ['Heavy Assault Cruiser', 3, L('T2 combat cruiser. Dangerous, usually in a gang.', 'Cruiser T2 de combate. Perigoso, geralmente em gangue.'), 'Vagabond|Muninn|Cerberus|Eagle|Ishtar|Deimos|Zealot|Sacrilege|Ikitursa'],
    ['Recon Ship', 3, L('Heavy electronic warfare. Force Recons (Falcon, Rapier, Arazu, Pilgrim) fly <b>cloaked</b> and can light a cyno.', 'Guerra eletrônica pesada. Force Recons (Falcon, Rapier, Arazu, Pilgrim) andam <b>camuflados</b> e podem acender cyno.'), 'Huginn|Rapier|Falcon|Rook|Arazu|Lachesis|Curse|Pilgrim'],
    ['Heavy Interdiction Cruiser', 3, L('Focused bubble that can hold even capitals.', 'Bubble focado que prende até capitais.'), 'Broadsword|Onyx|Phobos|Devoter'],
    ['Logistics', 2, L('Remote repair ship — sign of an <b>organized fleet</b>.', 'Nave de reparo remoto — sinal de <b>frota organizada</b>.'), 'Guardian|Basilisk|Oneiros|Scimitar|Rodiva|Zarmazd'],
    ['Strategic Cruiser (T3C)', 3, L('Loki/Tengu/Proteus/Legion. May have <b>cloak + nullifier</b> (pass through bubbles). Common hunters in WH.', 'Loki/Tengu/Proteus/Legion. Podem ter <b>cloak + nullifier</b> (passam por bubbles). Caçadores comuns em WH.'), 'Loki|Tengu|Proteus|Legion'],
    ['Pirate Cruiser', 3, L('Pirate faction cruiser. Stratios = <b>the classic cloaky hunter</b>.', 'Cruiser de facção pirata. Stratios = <b>caçador camuflado clássico</b>.'), 'Stratios|Gila|Cynabal|Vigilant|Ashimmu|Orthrus|Phantasm'],
    ['Pirate Frigate', 2, L('Fast, strong pirate frigate.', 'Frigate pirata rápida e forte.'), 'Worm|Garmur|Daredevil|Succubus|Cruor|Dramiel'],
    ['Battlecruiser', 2, L('Medium-heavy combat ship.', 'Nave média-pesada de combate.'), 'Hurricane|Cyclone|Drake|Ferox|Brutix|Myrmidon|Harbinger|Prophecy|Drekavac'],
    ['Attack Battlecruiser', 3, L('Battleship guns on a fragile hull. Common in ganks.', 'Canhões de battleship em casco frágil. Comum em gank.'), 'Tornado|Naga|Talos|Oracle'],
    ['Command Ship', 3, L('Fleet command ship: boosts for the gang.', 'Nave de comando de frota: boosts para a gangue.'), 'Sleipnir|Claymore|Vulture|Nighthawk|Astarte|Eos|Absolution|Damnation'],
    ['Battleship', 3, L('Heavy ship. Lots of damage.', 'Nave pesada. Muito dano.'), 'Tempest|Maelstrom|Typhoon|Raven|Rokh|Scorpion|Megathron|Dominix|Hyperion|Apocalypse|Armageddon|Abaddon|Praxis|Machariel|Vindicator|Nightmare|Rattlesnake|Bhaalgorn|Barghest|Nestor|Leshak'],
    ['Marauder', 3, L('Heavy T2 battleship for PvE/PvP.', 'Battleship T2 de PvE/PvP pesado.'), 'Golem|Paladin|Kronos|Vargur'],
    ['Black Ops', 3, L('Can <b>bridge</b> a whole fleet of bombers onto you.', 'Pode fazer <b>bridge</b> de uma frota inteira de bombers até você.'), 'Panther|Widow|Sin|Redeemer|Marshal'],
    ['Industrial', 0, L('Cargo ship. A target, not a threat.', 'Nave de carga. Alvo, não ameaça.'), 'Badger|Tayra|Wreathe|Mammoth|Hoarder|Iteron Mark V|Nereus|Epithal|Sigil|Bestower|Kryos|Miasmos|Bustard|Mastodon|Occator|Impel|Prowler|Crane|Viator|Prorator|Charon|Fenrir|Obelisk|Providence|Rhea|Anshar|Ark|Nomad'],
    [MINING_CLS, 0, L('Mining ship.', 'Nave de mineração.'), 'Venture|Procurer|Retriever|Covetor|Skiff|Mackinaw|Hulk|Orca|Porpoise|Rorqual'],
    ['Dreadnought', 4, L('Siege capital. Absurd damage.', 'Capital de cerco. Dano absurdo.'), 'Revelation|Moros|Naglfar|Phoenix|Zirnitra'],
    ['Carrier / FAX', 4, L('Capital with fighters or fleet repairs.', 'Capital com fighters ou reparo de frota.'), 'Archon|Thanatos|Nidhoggur|Chimera|Apostle|Minokawa|Lif|Ninazu'],
    ['Supercapital', 4, L('Supercarrier or Titan. Big-alliance stuff.', 'Supercarrier ou Titan. Coisa de aliança grande.'), 'Aeon|Nyx|Hel|Wyvern|Avatar|Erebus|Ragnarok|Leviathan'],
  ];

  // Força aproximada para PvE, por classe (chave = primeira nave da lista). Mesma escala de KB.reqLabel.
  const POWER = {
    Capsule: 0, Rifter: 1, Heron: 0.5, Buzzard: 0.5, Manticore: 1, Stiletto: 1, Jaguar: 1.5, Keres: 1, Thrasher: 1.5, Sabre: 1.5,
    Svipul: 2.5, Stork: 2, Rupture: 2.5, Vagabond: 3.5, Huginn: 3, Broadsword: 3.5, Guardian: 2, Loki: 4, Stratios: 4,
    Worm: 2, Hurricane: 3.5, Tornado: 3.5, Sleipnir: 4.5, Tempest: 5, Golem: 6, Panther: 5, Badger: 0, Venture: 0,
    Revelation: 7, Archon: 7, Aeon: 8,
  };

  const DB = {};
  CLASSES.forEach(([cls, threat, desc, names]) => {
    const list = names.split('|');
    const power = POWER[list[0]];
    list.forEach((n) => (DB[n] = { cls, threat, desc, power, cat: 6 }));
  });

  const SPECIAL = [
    [/Combat Scanner Probe/i, 'Combat Probes', 3, L('Someone is scanning for <b>SHIPS</b> — you may be <b>hunted</b>!', 'Alguém está escaneando <b>NAVES</b> — você pode estar sendo <b>caçado</b>!')],
    [/Core Scanner Probe/i, 'Core Probes', 1, L('Exploration probes — another explorer in the system.', 'Probes de exploração — outro explorador no sistema.')],
    [/Warp Disrupt|Interdiction Sphere/i, 'Bubble', 3, L('<b>Bubble</b> (interdiction sphere): prevents warping inside it. Careful when landing on gates.', '<b>Bubble</b> (bolha de interdição): impede warp dentro dela. Cuidado ao chegar em gates.')],
    [/Cynosural/i, 'Cyno', 4, L('Lit cyno field: <b>capitals / black ops</b> can jump here right now.', 'Campo cyno aceso: <b>capitais / black ops</b> podem pular aqui agora.')],
    [/Astrahus|Fortizar|Keepstar|Raitaru|Azbel|Sotiyo|Athanor|Tatara|Customs Office|Control Tower|Ansiblex|Pharolux|Tenebrex|Metenox/i, L('Structure', 'Estrutura'), 0, L('Player structure. Its owner may be active in the system.', 'Estrutura de jogador. Pode ter dono ativo no sistema.')],
    [/Wreck/i, L('Wreck', 'Destroço'), 1, L('Wreck: <b>something died</b> here recently.', 'Destroço: <b>algo morreu</b> aqui recentemente.')],
    [/Wormhole/i, 'Wormhole', 0, L('Open wormhole in the system.', 'Wormhole aberto no sistema.')],
    [/Hobgoblin|Hammerhead|Ogre|Warrior|Valkyrie|Berserker|Hornet|Vespa|Wasp|Acolyte|Infiltrator|Praetor|Gecko|Garde|Warden|Curator|Bouncer/i, 'Drones', 2, L('Drones in space — someone is <b>fighting</b> or ratting.', 'Drones no espaço — alguém está <b>lutando</b> ou fazendo ratting.')],
    [/^(Sun|Planet|Moon|Asteroid Belt|Stargate|Station)|\b(Sun|Planet|Moon|Belt|Stargate)\b/i, L('Celestial', 'Celeste'), 0, L('Celestial object (sun, planet, gate…).', 'Objeto celeste (sol, planeta, gate…).')],
  ];

  /*
   * Classificação pelo GRUPO oficial (ESI) — cobre qualquer tipo do jogo, inclusive naves novas.
   * grupo → [classe, ameaça, descrição, força PvE?]
   */
  const SEC = L('Anchored or jettisoned container. Often used as a stash — or, with text in the name, as an <b>advertisement</b>.',
    'Container ancorado ou ejetado. Usado como depósito — ou, com texto no nome, como <b>propaganda</b>.');
  const BY_GROUP = {
    // Naves
    Capsule: [L('Capsule (pod)', 'Cápsula (pod)'), 0, L('Pilot with no ship, just the capsule.', 'Piloto sem nave, só a cápsula.'), 0],
    Shuttle: ['Shuttle', 0, L('Unarmed travel ship.', 'Nave de viagem, sem armas.'), 0],
    Corvette: [L('Rookie ship', 'Nave de novato'), 0, L('Free starter ship. Harmless.', 'Nave inicial gratuita. Inofensiva.'), 0.3],
    Frigate: ['Frigate', 1, L('Small, cheap ship. Alone it\'s rarely a threat.', 'Nave pequena e barata. Sozinha raramente é ameaça.'), 1],
    'Assault Frigate': ['Assault Frigate', 2, L('Tough T2 combat frigate.', 'Frigate de combate T2, resistente.'), 1.5],
    Interceptor: ['Interceptor', 2, L('Very fast, <b>immune to bubbles</b>. Used to tackle (pin) you.', 'Muito rápido, <b>imune a bubbles</b>. Usado para tacklear (prender) você.'), 1],
    'Covert Ops': ['Covert Ops', 1, L('Cloaky exploration ship. Usually an explorer — but also used to find targets.', 'Nave camuflável de exploração. Geralmente um explorador — mas também usada para achar alvos.'), 0.5],
    'Stealth Bomber': ['Stealth Bomber', 3, L('<b>Cloaked</b> bomber: vanishes from D-scan and appears out of nowhere with torpedoes.', 'Bombardeiro <b>camuflado</b>: some do D-scan e aparece do nada com torpedos.'), 1],
    'Electronic Attack Ship': ['Electronic Attack Frigate', 2, L('Electronic warfare frigate (jams, damps, webs).', 'Frigate de guerra eletrônica (jam, damp, web).'), 1],
    'Logistics Frigate': ['Logistics Frigate', 1, L('Small remote-repair ship — part of a gang.', 'Frigate de reparo remoto — parte de uma gangue.'), 1],
    'Expedition Frigate': [L('Mining (expedition frigate)', 'Mineração (expedition frigate)'), 0, L('T2 mining frigate (Prospect / Endurance — the Endurance mines <b>ice</b>). Harmless.', 'Frigate T2 de mineração (Prospect / Endurance — a Endurance minera <b>gelo</b>). Inofensiva.'), 0],
    'Prototype Exploration Ship': [L('Exploration (Zephyr)', 'Exploração (Zephyr)'), 0, L('Unarmed prototype explorer.', 'Explorador protótipo, sem armas.'), 0],
    Destroyer: ['Destroyer', 2, L('Lots of damage for its size. Common with highsec gankers.', 'Muito dano para o tamanho. Comum em gankers de highsec.'), 1.5],
    Interdictor: ['Interdictor', 3, L('Drops <b>BUBBLES</b> (nullsec/wh): you <b>can\'t warp</b> out.', 'Lança <b>BUBBLES</b> (nullsec/wh): você <b>não consegue warpar</b> pra fora.'), 1.5],
    'Tactical Destroyer': ['Tactical Destroyer (T3D)', 2, L('T3 destroyer with modes; strong in PvP.', 'Destroyer T3 com modos; forte em PvP.'), 2.5],
    'Command Destroyer': ['Command Destroyer', 2, L('Has a <b>Micro Jump Field</b>: can drag you away from the gate.', 'Tem <b>Micro Jump Field</b>: pode puxar você para longe do gate.'), 2],
    Cruiser: ['Cruiser', 2, L('Cruiser. Medium threat.', 'Cruiser. Ameaça média.'), 2.5],
    'Heavy Assault Cruiser': ['Heavy Assault Cruiser', 3, L('T2 combat cruiser. Dangerous, usually in a gang.', 'Cruiser T2 de combate. Perigoso, geralmente em gangue.'), 3.5],
    'Force Recon Ship': ['Force Recon', 3, L('Heavy EWAR, flies <b>cloaked</b> and can light a covert cyno for black ops.', 'Guerra eletrônica pesada, anda <b>camuflado</b> e pode acender cyno para black ops.'), 3],
    'Combat Recon Ship': ['Combat Recon', 3, L('Heavy EWAR with long range; <b>hard to see on D-scan</b> (doesn\'t show from far).', 'Guerra eletrônica pesada de longo alcance; <b>difícil de ver no D-scan</b>.'), 3],
    'Heavy Interdiction Cruiser': ['Heavy Interdiction Cruiser', 3, L('Focused bubble that can hold even capitals.', 'Bubble focado que prende até capitais.'), 3.5],
    Logistics: ['Logistics', 2, L('Remote repair ship — sign of an <b>organized fleet</b>.', 'Nave de reparo remoto — sinal de <b>frota organizada</b>.'), 2],
    'Strategic Cruiser': ['Strategic Cruiser (T3C)', 3, L('May have <b>cloak + nullifier</b> (passes through bubbles). Common hunters in WH.', 'Pode ter <b>cloak + nullifier</b> (passa por bubbles). Caçador comum em WH.'), 4],
    'Flag Cruiser': ['Flag Cruiser', 2, L('Fleet support cruiser (Monitor). Fleet commander nearby.', 'Cruiser de suporte de frota (Monitor). Comandante de frota por perto.'), 1],
    'Expedition Command Ship': [L('Mining (expedition command)', 'Mineração (comando de expedição)'), 0, L('Mining support ship (Odysseus).', 'Nave de suporte a mineração (Odysseus).'), 0],
    'Combat Battlecruiser': ['Battlecruiser', 2, L('Medium-heavy combat ship.', 'Nave média-pesada de combate.'), 3.5],
    'Attack Battlecruiser': ['Attack Battlecruiser', 3, L('Battleship guns on a fragile hull. Common in ganks.', 'Canhões de battleship em casco frágil. Comum em gank.'), 3.5],
    'Command Ship': ['Command Ship', 3, L('Fleet command ship: boosts for the gang.', 'Nave de comando de frota: boosts para a gangue.'), 4.5],
    Battleship: ['Battleship', 3, L('Heavy ship. Lots of damage.', 'Nave pesada. Muito dano.'), 5],
    Marauder: ['Marauder', 3, L('Heavy T2 battleship for PvE/PvP.', 'Battleship T2 de PvE/PvP pesado.'), 6],
    'Black Ops': ['Black Ops', 3, L('Can <b>bridge</b> a whole fleet of bombers onto you.', 'Pode fazer <b>bridge</b> de uma frota inteira de bombers até você.'), 5],
    Hauler: ['Industrial', 0, L('Cargo ship. A target, not a threat.', 'Nave de carga. Alvo, não ameaça.'), 0],
    'Deep Space Transport': ['Deep Space Transport', 0, L('Armored T2 hauler. A target, not a threat.', 'Transporte T2 blindado. Alvo, não ameaça.'), 0],
    'Blockade Runner': ['Blockade Runner', 0, L('Cloaky T2 hauler.', 'Transporte T2 camuflável.'), 0],
    Freighter: ['Freighter', 0, L('Huge cargo ship. <b>Gank target</b> in highsec.', 'Cargueiro enorme. <b>Alvo de gank</b> em highsec.'), 0],
    'Jump Freighter': ['Jump Freighter', 0, L('Freighter with jump drive.', 'Cargueiro com jump drive.'), 0],
    'Mining Barge': [L('Mining barge', 'Barcaça de mineração'), 0, L('Mining ship. Harmless.', 'Nave de mineração. Inofensiva.'), 0],
    Exhumer: [L('Exhumer (T2 mining)', 'Exhumer (mineração T2)'), 0, L('T2 mining ship. Harmless.', 'Nave de mineração T2. Inofensiva.'), 0],
    'Industrial Command Ship': [L('Mining command (Orca/Porpoise)', 'Comando de mineração (Orca/Porpoise)'), 0, L('Mining fleet boosts — a <b>mining operation</b> is going on.', 'Boosts de mineração — há uma <b>operação de mineração</b> acontecendo.'), 0],
    'Capital Industrial Ship': [L('Rorqual', 'Rorqual'), 0, L('Capital mining ship. Big nullsec mining op.', 'Capital de mineração. Grande operação de mineração em nullsec.'), 0],
    'Special Edition Yachts': [L('Yacht', 'Iate'), 0, L('Collector / special edition ship.', 'Nave de colecionador / edição especial.'), 0],
    Dreadnought: ['Dreadnought', 4, L('Siege capital. Absurd damage.', 'Capital de cerco. Dano absurdo.'), 7],
    'Lancer Dreadnought': ['Lancer Dreadnought', 4, L('Capital with a huge single-target lance.', 'Capital com uma lança enorme de alvo único.'), 7],
    Carrier: ['Carrier', 4, L('Capital with fighters.', 'Capital com fighters.'), 7],
    'Force Auxiliary': ['Force Auxiliary (FAX)', 4, L('Capital that repairs the fleet.', 'Capital que repara a frota.'), 4],
    'Command Carrier': ['Command Carrier', 4, L('Capital with fighters and fleet boosts.', 'Capital com fighters e boosts.'), 7],
    Supercarrier: ['Supercarrier', 4, L('Supercapital. Big-alliance stuff.', 'Supercapital. Coisa de aliança grande.'), 8],
    Titan: ['Titan', 4, L('The biggest ship in the game. Can bridge fleets.', 'A maior nave do jogo. Pode fazer bridge de frotas.'), 8],
    // Drones / fighters
    'Combat Drone': ['Drones', 2, L('Combat drones in space — someone is <b>fighting</b> or ratting.', 'Drones de combate — alguém está <b>lutando</b> ou fazendo ratting.')],
    'Hybrid Drone': ['Drones', 2, L('Combat/EWAR drones in space.', 'Drones de combate/EWAR no espaço.')],
    'Energy Neutralizer Drone': ['Drones', 2, L('Neut drones: drain capacitor.', 'Drones de neut: drenam capacitor.')],
    'Warp Scrambling Drone': ['Drones', 2, L('Drones that <b>scramble</b> (stop you warping).', 'Drones que dão <b>scram</b> (impedem warp).')],
    'Stasis Webifying Drone': ['Drones', 2, L('Webbing drones (slow you down).', 'Drones de web (deixam você lento).')],
    'Electronic Warfare Drone': ['Drones', 1, L('EWAR drones (jam/damp/paint).', 'Drones de EWAR (jam/damp/paint).')],
    'Logistic Drone': ['Drones', 1, L('Repair drones.', 'Drones de reparo.')],
    'Mining Drone': [L('Mining drones', 'Drones de mineração'), 0, L('Mining/<b>ice harvesting</b> drones — someone is mining here.', 'Drones de mineração/<b>extração de gelo</b> — alguém está minerando aqui.')],
    'Salvage Drone': [L('Salvage drones', 'Drones de salvage'), 0, L('Salvaging wrecks.', 'Recuperando destroços.')],
    'Repair Drone': ['Drones', 0, L('Repair drone.', 'Drone de reparo.')],
    'Unanchoring Drone': ['Drones', 0, L('Unanchoring drone.', 'Drone de desancoragem.')],
    'Light Fighter': ['Fighters', 3, L('Carrier fighters: a <b>capital</b> is nearby.', 'Fighters de carrier: há uma <b>capital</b> por perto.')],
    'Heavy Fighter': ['Fighters', 3, L('Heavy fighters: a <b>capital</b> is nearby.', 'Fighters pesados: há uma <b>capital</b> por perto.')],
    'Support Fighter': ['Fighters', 3, L('Support fighters: a <b>capital</b> is nearby.', 'Fighters de suporte: há uma <b>capital</b> por perto.')],
    'Structure Light Fighter': ['Fighters', 3, L('Fighters launched by a <b>structure</b> defending itself.', 'Fighters lançados por uma <b>estrutura</b> se defendendo.')],
    'Structure Heavy Fighter': ['Fighters', 3, L('Fighters launched by a <b>structure</b> defending itself.', 'Fighters lançados por uma <b>estrutura</b> se defendendo.')],
    'Structure Support Fighter': ['Fighters', 3, L('Fighters launched by a <b>structure</b> defending itself.', 'Fighters lançados por uma <b>estrutura</b> se defendendo.')],
    // Containers e objetos de jogador
    'Cargo Container': [L('Cargo container', 'Container de carga'), 0, L('Jettisoned cargo (jetcan) — miners often dump ore/ice in these. Taking from it can make you a <b>suspect</b> (anyone can shoot you).', 'Carga ejetada (jetcan) — mineradores largam minério/gelo nele. Pegar algo pode te deixar <b>suspect</b> (qualquer um pode atirar).')],
    'Secure Cargo Container': [L('Secure container', 'Container seguro'), 0, SEC],
    'Audit Log Secure Container': [L('Secure container', 'Container seguro'), 0, SEC],
    'Freight Container': [L('Freight container', 'Container de frete'), 0, L('Large container.', 'Container grande.')],
    'Shipping Crates': [L('Shipping crate', 'Caixa de carga'), 0, L('Mission/site container.', 'Container de missão/site.')],
    'Mobile Depot': [L('Mobile Depot', 'Mobile Depot'), 0, L('Player\'s personal stash: lets them <b>refit</b> in space. Someone uses this spot regularly.', 'Depósito pessoal de jogador: permite <b>refitar</b> no espaço. Alguém usa este lugar com frequência.')],
    'Mobile Tractor Unit': ['Mobile Tractor Unit', 1, L('Pulls in and loots wrecks — usually a <b>ratter/mission runner</b> nearby.', 'Puxa e saqueia destroços — normalmente há um <b>ratter/missioneiro</b> por perto.')],
    'Mobile Siphon Unit': ['Mobile Siphon Unit', 1, L('Steals moon materials from a POS.', 'Rouba materiais lunares de uma POS.')],
    'Mobile Scan Inhibitor': ['Mobile Scan Inhibitor', 2, L('Hides ships near it from D-scan — <b>something may be hiding</b>.', 'Esconde naves perto dele do D-scan — <b>algo pode estar escondido</b>.')],
    'Mobile Cyno Inhibitor': ['Mobile Cyno Inhibitor', 1, L('Blocks cynos nearby.', 'Bloqueia cynos por perto.')],
    'Mobile Cynosural Beacon': ['Mobile Cyno Beacon', 3, L('Cyno beacon: capitals can jump here.', 'Cyno beacon: capitais podem pular aqui.')],
    'Mobile Warp Disruptor': ['Bubble', 3, L('<b>Bubble</b> (interdiction sphere): prevents warping inside it.', '<b>Bubble</b> (bolha de interdição): impede warp dentro dela.')],
    'Mobile Micro Jump Unit': ['Mobile Micro Jump Unit', 0, L('One-shot micro jump for anyone nearby.', 'Micro jump de uso único para quem estiver perto.')],
    'Mobile Decoy Unit': ['Mobile Decoy Unit', 0, L('Decoy deployable.', 'Deployable de distração.')],
    'Encounter Surveillance System': ['ESS', 1, L('Encounter Surveillance System: holds bounty payouts; can be robbed.', 'Encounter Surveillance System: guarda bounties; pode ser roubado.')],
    'Deployable Advertisement': [L('Advertisement', 'Propaganda'), 0, L('Player advertisement.', 'Propaganda de jogador.')],
    'Mobile Observatory': ['Mobile Observatory', 0, L('Detects nearby things for its owner.', 'Detecta coisas por perto para o dono.')],
    'Mobile Analysis Beacon': ['Mobile Analysis Beacon', 0, L('Analysis beacon (event/research).', 'Beacon de análise (evento/pesquisa).')],
    'Mercenary Den': ['Mercenary Den', 1, L('Player Mercenary Den.', 'Mercenary Den de jogador.')],
    'Mobile Phase Anchor': ['Mobile Phase Anchor', 0, L('Player deployable.', 'Deployable de jogador.')],
    // Cargas no espaço
    'Scanner Probe': ['Probes', 1, L('Scanner probes — someone is scanning.', 'Probes — alguém está escaneando.')],
    'Interdiction Probe': ['Bubble', 3, L('Interdictor <b>bubble</b>.', '<b>Bubble</b> de interdictor.')],
    Bomb: ['Bomb', 3, L('Bomb from a stealth bomber!', 'Bomba de stealth bomber!')],
    // Espaço / NPC
    Wreck: [L('Wreck', 'Destroço'), 1, L('Wreck: <b>something died</b> here recently.', 'Destroço: <b>algo morreu</b> aqui recentemente.')],
    Wormhole: ['Wormhole', 0, L('Open wormhole in the system.', 'Wormhole aberto no sistema.')],
    'Mobile Sentry Gun': [L('NPC sentry gun', 'Sentry NPC'), 2, L('NPC gun (gates/stations, sites). Shoots criminals or intruders.', 'Canhão NPC (gates/estações, sites). Atira em criminosos ou invasores.')],
    'Agents in Space': [L('Agent in space', 'Agente no espaço'), 0, L('Mission NPC.', 'NPC de missão.')],
    'Large Collidable Object': [L('Site structure', 'Estrutura de site'), 0, L('Object from a site/mission (scenery you can bump into).', 'Objeto de site/missão (cenário com colisão).')],
    Beacon: ['Beacon', 0, L('Site/mission beacon.', 'Beacon de site/missão.')],
    'Effect Beacon': [L('Effect beacon', 'Beacon de efeito'), 0, L('Applies an environmental effect (e.g. wormhole/abyss).', 'Aplica efeito de ambiente (wormhole/abismo).')],
    'Covert Cynosural Field': ['Covert Cyno', 4, L('Covert cyno lit: <b>black ops / bombers</b> can jump here now.', 'Covert cyno aceso: <b>black ops / bombers</b> podem pular aqui agora.')],
    'Cynosural Fields': ['Cyno', 4, L('Lit cyno field: <b>capitals</b> can jump here right now.', 'Campo cyno aceso: <b>capitais</b> podem pular aqui agora.')],
    'Harvestable Cloud': [L('Gas cloud', 'Nuvem de gás'), 0, L('Gas cloud for huffing.', 'Nuvem de gás para extrair.')],
    Comet: [L('Comet', 'Cometa'), 0, L('Comet (event mining).', 'Cometa (mineração de evento).')],
    Biomass: ['Biomass', 0, L('A corpse in space.', 'Um corpo no espaço.')],
    'Compressed Gas': [L('Gas', 'Gás'), 0, L('Gas in space.', 'Gás no espaço.')],
    'Ice Belt': [L('Ice belt', 'Campo de gelo'), 0, L('Ice field.', 'Campo de gelo.')],
  };
  const BY_CAT = {
    6: [L('Ship', 'Nave'), 2, L('Ship (class not in my table).', 'Nave (classe fora da minha tabela).'), 2],
    18: ['Drones', 2, L('Drones in space.', 'Drones no espaço.')],
    87: ['Fighters', 3, L('Fighters: a capital or structure is nearby.', 'Fighters: há uma capital ou estrutura por perto.')],
    22: ['Deployable', 1, L('Player-launched object.', 'Objeto lançado por jogador.')],
    23: [L('POS structure', 'Estrutura de POS'), 0, L('Player starbase (POS) module. POS batteries may shoot.', 'Módulo de POS de jogador. Baterias podem atirar.')],
    65: [L('Structure', 'Estrutura'), 0, L('Player structure. Its owner may be active in the system.', 'Estrutura de jogador. Pode ter dono ativo no sistema.')],
    40: [L('Sovereignty structure', 'Estrutura de soberania'), 0, L('Nullsec sovereignty structure.', 'Estrutura de soberania de nullsec.')],
    46: [L('Orbital', 'Orbital'), 0, L('Orbital structure (customs office, skyhook…).', 'Estrutura orbital (customs office, skyhook…).')],
    2: [L('Celestial / object', 'Celeste / objeto'), 0, L('Object in space.', 'Objeto no espaço.')],
    8: [L('Charge', 'Carga'), 1, L('Object launched by a ship.', 'Objeto lançado por uma nave.')],
    3: [L('Station', 'Estação'), 0, L('NPC station: dock here to be safe.', 'Estação NPC: atraque aqui para ficar seguro.')],
    25: [L('Asteroid', 'Asteroide'), 0, L('Asteroid / ice chunk to mine.', 'Asteroide / bloco de gelo para minerar.')],
  };

  /* NPCs (categoria Entity): o nome do grupo diz origem, facção e casco — "Asteroid Guristas Battleship". */
  const NPC_FAC = [
    [/Guristas/i, 'guristas'], [/Serpentis/i, 'serpentis'], [/Angel/i, 'angel'], [/Blood Raider/i, 'blood'],
    [/Sansha/i, 'sansha'], [/Rogue Drone|Drone Entities/i, 'drones'], [/Sleeper/i, 'sleepers'],
  ];
  const NPC_KIND = [
    [/^Asteroid/i, L('belt/anomaly rat', 'rato de belt/anomalia')], [/^Deadspace/i, L('site (deadspace) NPC', 'NPC de site (deadspace)')],
    [/^Mission/i, L('mission NPC', 'NPC de missão')], [/^(Roaming|Insurgency|Irregular)/i, L('roaming NPC', 'NPC itinerante')],
    [/^Drifter/i, L('Drifter — very dangerous', 'Drifter — muito perigoso')], [/Triglavian|Abyssal/i, L('Triglavian / Abyssal', 'Triglavian / Abissal')],
    [/^(Ghost Sites|Hidden Zenith|Homefront)/i, L('special site NPC', 'NPC de site especial')], [/Concord/i, L('CONCORD police', 'Polícia CONCORD')],
    [/Faction Warfare|Navy/i, L('faction navy NPC', 'NPC de marinha de facção')],
  ];
  const NPC_HULL = [[/Titan|Supercarrier|Dreadnought|Carrier|Capital/i, 4], [/Battleship|Officer|Commander Battleship/i, 3],
    [/Battlecruiser|Cruiser|Destroyer/i, 2], [/Frigate|Drone/i, 1]];
  function npc(ty) {
    const g = ty.group || '';
    const fac = (NPC_FAC.find(([re]) => re.test(g)) || [])[1];
    const kind = (NPC_KIND.find(([re]) => re.test(g)) || [])[1];
    let threat = (NPC_HULL.find(([re]) => re.test(g)) || [, 2])[1];
    if (/Officer|Commander|Drifter|Concord/i.test(g)) threat = Math.min(4, threat + 1);
    const p = fac && window.KB ? KB.NPC_PROFILES[fac] : null;
    const bits = [tr('<b>NPC</b> (not a player)', '<b>NPC</b> (não é jogador)') + (kind ? ` — ${t(kind)}` : '') + '.'];
    if (p) {
      bits.push(tr(`Deals <b>${p.dmg.map((d) => t(KB.DMG[d])).join('/')}</b>`, `Causa <b>${p.dmg.map((d) => t(KB.DMG[d])).join('/')}</b>`)
        + (p.weak ? tr(`; weak to <b>${p.weak.map((d) => t(KB.DMG[d])).join('/')}</b>.`, `; fraco contra <b>${p.weak.map((d) => t(KB.DMG[d])).join('/')}</b>.`) : '.'));
      if (p.ewar) bits.push(`EWAR: ${t(p.ewar)}`);
    }
    if (/Officer/i.test(g)) bits.push(tr('<b>Officer</b>: rare, very strong, drops valuable loot.', '<b>Officer</b>: raro, muito forte, dropa loot valioso.'));
    if (/Commander/i.test(g)) bits.push(tr('Commander: stronger than normal, may drop faction loot.', 'Commander: mais forte que o normal, pode dropar loot de facção.'));
    return { cls: `NPC — ${g}`, threat, desc: bits.join(' '), npc: true };
  }
  const POS_DANGER = /Sentry|Battery/;
  const MINE = [L('Mining', 'Mineração'), 0, L('Mining ship (has a mining hold). Harmless.', 'Nave de mineração (tem mining hold). Inofensiva.'), 0];

  function fromType(ty) {
    if (ty.cat === 11) return { ...npc(ty), group: ty.group, src: ty.src, cat: 11 };
    let row = ty.flags.includes('mine') ? MINE : BY_GROUP[ty.group] || BY_CAT[ty.cat];
    if (!row) row = [ty.group || L('Item', 'Item'), 0, L('Item floating in space (jettisoned, or loot).', 'Item flutuando no espaço (ejetado, ou loot).')];
    if (ty.cat === 23 && POS_DANGER.test(ty.group || '')) row = [row[0], 2, L('POS gun/EWAR battery: <b>shoots</b> non-friendly ships in range.', 'Bateria de POS: <b>atira</b> em naves não-amigas no alcance.')];
    const r = resolve({ cls: row[0], threat: row[1], desc: row[2], power: row[3] });
    const tag = ty.flags.includes('pirate') ? tr('pirate faction', 'facção pirata')
      : ty.flags.includes('navy') ? tr('navy faction', 'facção navy') : null;
    if (tag) { r.cls += ` (${tag})`; if (r.threat > 0 && r.threat < 3 && ty.cat === 6) r.threat++; if (r.power) r.power += 0.5; }
    if (!BY_GROUP[ty.group] && ty.group && !ty.flags.includes('mine') && typeof row[0] !== 'string'
        && row[0].en.toLowerCase() !== ty.group.toLowerCase()) r.cls += ` — ${ty.group}`;
    r.cat = ty.cat;
    r.group = ty.group;
    r.src = ty.src;
    r.mine = row === MINE || /^(Mining|Exhumer|Expedition|Industrial Command|Capital Industrial)/.test(ty.group || '');
    return r;
  }

  const THREAT = [L('Harmless', 'Inofensivo'), L('Low', 'Baixa'), L('Medium', 'Média'), L('High', 'Alta'), L('Extreme', 'Extrema')];
  const THREAT_LEVEL = ['ok', 'info', 'warn', 'danger', 'danger'];

  const resolve = (e) => ({ cls: t(e.cls), threat: e.threat, desc: t(e.desc), power: e.power, mine: e.cls === MINING_CLS, cat: e.cat });

  /**
   * @param type  nome do tipo (coluna "Type" do D-scan)
   * @param id    typeID (primeira coluna do D-scan), se houver
   * @param opts  { live: dispara consulta à ESI quando não souber }
   * Devolve a classe, ou null; quando não sabe, `status(type, id)` diz se a ESI está sendo consultada.
   */
  function lookup(type, id, opts = {}) {
    const s = String(type).trim();
    if (DB[s]) return resolve(DB[s]);
    const ty = window.TypesKB && TypesKB.lookup(id, s);
    for (const [re, cls, threat, desc] of SPECIAL) {
      if (re.test(s)) return resolve({ cls, threat, desc, cat: ty && !ty.miss ? ty.cat : null });
    }
    if (ty && !ty.miss) { const r = fromType(ty); if (r) return r; }
    // Variações (ex.: "Rifter Navy Issue", "Raven State Issue")
    const base = Object.keys(DB).find((n) => s.startsWith(n + ' '));
    if (base) { const r = resolve(DB[base]); r.cls += tr(' (variant)', ' (variante)'); return r; }
    if (!ty && opts.live && window.TypesKB) TypesKB.request(id, s);
    return null;
  }
  const status = (type, id) => (window.TypesKB ? TypesKB.status(id, String(type).trim()) : null);

  const threatLabel = (n) => t(THREAT[n]);

  /** Busca uma nave do jogador (ignora maiúsculas). */
  function findShip(name) {
    const s = String(name || '').trim().toLowerCase();
    if (!s) return null;
    const key = Object.keys(DB).find((n) => n.toLowerCase() === s);
    if (key && DB[key].power != null) return { name: key, ...resolve(DB[key]) };
    // Qualquer nave do jogo, pela base da ESI
    const ty = window.TypesKB && TypesKB.lookup(null, s);
    if (!ty || ty.miss || ty.cat !== 6) return null;
    const r = fromType(ty);
    return r && r.power != null ? { name: ty.name, ...r } : null;
  }
  const shipNames = () => {
    const set = new Set(Object.keys(DB).filter((n) => DB[n].power != null));
    if (window.KB_TYPES) for (const [, [n, g]] of Object.entries(KB_TYPES.types)) if ((KB_TYPES.groups[g] || [])[1] === 6) set.add(n);
    return [...set].sort();
  };

  return { lookup, status, findShip, shipNames, threatLabel, THREAT_LEVEL };
})();
