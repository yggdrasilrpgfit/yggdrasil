// CONTEÚDO DO JOGO — textos sempre na ordem [português, inglês, espanhol]
const L = (pt, en, es) => [pt, en, es];
const ATTRS = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
const HABITS = [
  { id:'read', xp:15, n:L('Leitura','Reading','Lectura') },
  { id:'water', xp:8, n:L('Água','Water','Agua') },
  { id:'sleep', xp:15, n:L('Sono adequado','Good sleep','Buen sueño') },
  { id:'walk', xp:25, n:L('Caminhada','Walk','Caminata') },
  { id:'meditate', xp:12, n:L('Meditação','Meditation','Meditación') },
  { id:'study', xp:25, n:L('Estudos','Study','Estudio') },
  { id:'goal', xp:25, n:L('Meta pessoal','Personal goal','Meta personal') },
];

// pow = multiplicador de dano (ou de cura); st = [estado, turnos, chance, valor]
const SK = (id, n, o) => Object.assign({ id, n, cost:8, cd:0, tg:'enemy', kind:'phys', pow:1, hits:1 }, o);
const CLASSES = {
  novice: { n:L('Aprendiz','Novice','Aprendiz'), color:'#b08d57', hp:0, main:'str',
    d:L('Ainda sem caminho. No nível 10 você escolhe um.','No path yet. Choose one at level 10.','Aún sin camino. Elige uno en el nivel 10.'),
    skills:[ SK('bash', L('Golpe Forte','Heavy Strike','Golpe Fuerte'), {cost:8, pow:1.6}),
             SK('aid', L('Primeiros Socorros','First Aid','Primeros Auxilios'), {cost:12, kind:'heal', tg:'self', pow:0.9, cd:2}) ] },

  sword: { from:'novice', n:L('Espadachim','Swordsman','Espadachín'), color:'#c0392b', hp:50, main:'str',
    d:L('Resistente. Ganha Mana ao apanhar.','Tough. Gains Mana when hit.','Resistente. Gana maná al recibir daño.'),
    skills:[ SK('cleave', L('Corte Amplo','Cleave','Tajo Amplio'), {cost:12, tg:'all', pow:0.95}),
             SK('shieldbash', L('Golpe de Escudo','Shield Bash','Golpe de Escudo'), {cost:10, pow:1.0, interrupt:true, st:['stun',1,0.45], cd:2}),
             SK('guardstance', L('Muralha','Bulwark','Muralla'), {cost:10, kind:'buff', tg:'self', st:['shield',3,1,0.3], taunt:true, cd:3}),
             SK('runeblade', L('Lâmina Rúnica','Rune Blade','Hoja Rúnica'), {cost:18, pow:2.3, elem:'holy', cd:2}) ] },
  mage: { from:'novice', n:L('Mago','Mage','Mago'), color:'#5b4bc4', hp:35, main:'int',
    d:L('Elementos e área. Defender recupera muito Mana.','Elements and area damage. Defending restores lots of Mana.','Elementos y área. Defender recupera mucho maná.'),
    skills:[ SK('fireball', L('Bola de Fogo','Fireball','Bola de Fuego'), {cost:12, kind:'mag', pow:2.1, elem:'fire', st:['burn',2,0.5]}),
             SK('frost', L('Lança de Gelo','Ice Lance','Lanza de Hielo'), {cost:11, kind:'mag', pow:1.4, elem:'ice', interrupt:true, st:['stun',1,0.3], cd:1}),
             SK('storm', L('Tempestade','Storm','Tormenta'), {cost:20, kind:'mag', tg:'all', pow:1.45, elem:'bolt', cd:2}),
             SK('ward', L('Égide Arcana','Arcane Ward','Égida Arcana'), {cost:12, kind:'buff', tg:'self', st:['shield',3,1,0.3], cd:3}) ] },
  archer: { from:'novice', n:L('Arqueiro','Archer','Arquero'), color:'#2e8b57', hp:15, main:'dex',
    d:L('Preciso. +25% de dano em alvos marcados.','Precise. +25% damage on marked targets.','Preciso. +25% de daño a objetivos marcados.'),
    skills:[ SK('mark', L('Marca do Caçador','Hunter Mark','Marca del Cazador'), {cost:6, pow:0.9, st:['mark',3,1], sure:true}),
             SK('double', L('Tiro Duplo','Double Shot','Disparo Doble'), {cost:10, hits:2, pow:0.95}),
             SK('rain', L('Chuva de Flechas','Arrow Rain','Lluvia de Flechas'), {cost:15, tg:'all', pow:0.95, cd:1}),
             SK('pin', L('Flecha Certeira','Pinning Arrow','Flecha Certera'), {cost:12, pow:1.5, sure:true, interrupt:true, cd:2}) ] },
  thief: { from:'novice', n:L('Gatuno','Thief','Ladrón'), color:'#7f8c8d', hp:30, main:'agi',
    d:L('Esquiva e críticos. Ganha Mana ao esquivar.','Dodge and crits. Gains Mana when dodging.','Esquiva y críticos. Gana maná al esquivar.'),
    skills:[ SK('venom', L('Lâmina Venenosa','Venom Blade','Hoja Venenosa'), {cost:9, pow:1.2, st:['poison',3,0.9]}),
             SK('ambush', L('Emboscada','Ambush','Emboscada'), {cost:12, pow:1.7, crit:35}),
             SK('smoke', L('Cortina de Fumaça','Smoke Screen','Cortina de Humo'), {cost:10, kind:'buff', tg:'self', st:['evade',2,1,35], cd:3}),
             SK('kick', L('Chute Baixo','Low Kick','Patada Baja'), {cost:7, pow:0.8, interrupt:true, st:['defdown',2,1,0.3], cd:1}) ] },
  acolyte: { from:'novice', n:L('Noviço','Acolyte','Acólito'), color:'#e0c25a', hp:25, main:'int',
    d:L('Cura e proteção. Regenera um pouco a cada turno.','Healing and protection. Regenerates each turn.','Cura y protección. Regenera cada turno.'),
    skills:[ SK('heal', L('Curar','Heal','Curar'), {cost:11, kind:'heal', tg:'ally', pow:1.5}),
             SK('smite', L('Luz Sagrada','Holy Light','Luz Sagrada'), {cost:9, kind:'mag', pow:1.8, elem:'holy'}),
             SK('bless', L('Bênção','Blessing','Bendición'), {cost:10, kind:'buff', tg:'ally', st:['atkup',3,1,0.3], cd:3}),
             SK('barrier', L('Santuário','Sanctuary','Santuario'), {cost:14, kind:'buff', tg:'allies', st:['shield',3,1,0.22], cd:3}) ] },
};
const SPEC = (from, n, color, d, skills, hp) => ({ from, n, color, d, skills, hp:hp||0 });
Object.assign(CLASSES, {
  knight: SPEC('sword', L('Cavaleiro','Knight','Caballero'), '#8e9fd1', L('Protetor de equipe.','Team protector.','Protector del equipo.'), [
    SK('oath', L('Juramento','Oath','Juramento'), {cost:14, kind:'buff', tg:'allies', st:['shield',3,1,0.3], taunt:true, cd:4}),
    SK('charge', L('Investida','Charge','Embestida'), {cost:14, pow:2.0, interrupt:true, cd:2}) ], 60),
  berserk: SPEC('sword', L('Berserker','Berserker','Berserker'), '#8b1e1e', L('Dano brutal que custa vida.','Brutal damage, paid in health.','Daño brutal a costa de vida.'), [
    SK('frenzy', L('Frenesi','Frenzy','Frenesí'), {cost:14, hits:3, pow:1.0, recoil:0.03, drain:0.15}),
    SK('bloodaxe', L('Machado de Sangue','Blood Axe','Hacha de Sangre'), {cost:18, pow:2.4, drain:0.5, cd:2}) ], 30),
  wizard: SPEC('mage', L('Bruxo','Warlock','Brujo'), '#2d6cdf', L('Destruição elemental em área.','Elemental area destruction.','Destrucción elemental en área.'), [
    SK('meteor', L('Meteoro','Meteor','Meteoro'), {cost:28, kind:'mag', tg:'all', pow:2.0, elem:'fire', cd:3}),
    SK('blizzard', L('Nevasca','Blizzard','Ventisca'), {cost:22, kind:'mag', tg:'all', pow:1.1, elem:'ice', st:['stun',1,0.35], cd:3}) ]),
  necro: SPEC('mage', L('Necromante','Necromancer','Nigromante'), '#3b7d6e', L('Drena vida e enfraquece.','Drains life and weakens.','Drena vida y debilita.'), [
    SK('drain', L('Drenar Alma','Soul Drain','Drenar Alma'), {cost:14, kind:'mag', pow:1.8, elem:'shadow', drain:0.6}),
    SK('curse', L('Maldição de Hel','Hel Curse','Maldición de Hel'), {cost:16, kind:'mag', tg:'all', pow:0.7, elem:'shadow', st:['poison',3,0.9], cd:2}) ], 20),
  hunter: SPEC('archer', L('Caçador','Hunter','Cazador'), '#6b8e23', L('Armadilhas e sangramento.','Traps and bleeding.','Trampas y sangrado.'), [
    SK('trap', L('Armadilha','Trap','Trampa'), {cost:12, pow:1.3, sure:true, interrupt:true, st:['bleed',3,1], cd:2}),
    SK('falcon', L('Falcão','Falcon','Halcón'), {cost:16, hits:3, pow:0.85, sure:true, cd:1}) ], 30),
  sentinel: SPEC('archer', L('Sentinela','Sentinel','Centinela'), '#1f6f8b', L('Um tiro, um gigante.','One shot, one giant.','Un tiro, un gigante.'), [
    SK('snipe', L('Tiro de Heimdall','Heimdall Shot','Tiro de Heimdall'), {cost:22, pow:3.2, sure:true, crit:25, cd:3}),
    SK('volley', L('Saraivada','Volley','Andanada'), {cost:20, tg:'all', pow:1.4, st:['mark',2,1], cd:2}) ]),
  assassin: SPEC('thief', L('Assassino','Assassin','Asesino'), '#4a235a', L('Explosão de dano em alvo ferido.','Burst damage on wounded foes.','Daño explosivo a enemigos heridos.'), [
    SK('execute', L('Execução','Execute','Ejecución'), {cost:14, pow:1.7, exec:2.0, cd:1}),
    SK('shadow', L('Dança das Sombras','Shadow Dance','Danza de Sombras'), {cost:18, hits:4, pow:0.65, crit:20, cd:2}) ]),
  trickster: SPEC('thief', L('Trapaceiro','Trickster','Embaucador'), '#d2691e', L('Truques de Loki: controle e debuffs.','Loki tricks: control and debuffs.','Trucos de Loki: control y debilidades.'), [
    SK('dice', L('Dados de Loki','Loki Dice','Dados de Loki'), {cost:12, pow:1.5, wild:true, st:['stun',1,0.35]}),
    SK('confuse', L('Ilusão','Illusion','Ilusión'), {cost:16, tg:'all', pow:0.6, st:['atkdown',3,1,0.3], cd:3}) ], 20),
  priest: SPEC('acolyte', L('Sacerdote','Priest','Sacerdote'), '#f0f0e0', L('O melhor suporte.','The best support.','El mejor apoyo.'), [
    SK('massheal', L('Cura em Grupo','Mass Heal','Cura en Grupo'), {cost:20, kind:'heal', tg:'allies', pow:1.3, cd:2}),
    SK('judge', L('Juízo de Forseti','Forseti Judgement','Juicio de Forseti'), {cost:18, kind:'mag', tg:'all', pow:1.4, elem:'holy', cd:2}) ]),
  monk: SPEC('acolyte', L('Monge','Monk','Monje'), '#e67e22', L('Punhos que curam e quebram.','Fists that heal and break.','Puños que curan y rompen.'), [
    SK('palm', L('Palma de Thor','Thor Palm','Palma de Thor'), {cost:12, pow:2.0, elem:'bolt', scale:'int', interrupt:true, cd:2}),
    SK('combo', L('Combo Espiritual','Spirit Combo','Combo Espiritual'), {cost:14, hits:3, pow:0.9, scale:'int', drain:0.3}) ], 50),
});

const M = (n, sprite, pal, o) => Object.assign({ n, sprite, pal, hp:1, atk:1, moves:['hit'] }, o);
const MONSTERS = {
  slime: M(L('Gosma de Seiva','Sap Slime','Baba de Savia'), 'slime', ['#6fcf5f','#2f7a35'], {hp:0.8, atk:0.8, weak:'fire'}),
  wolf: M(L('Lobo Cinzento','Gray Wolf','Lobo Gris'), 'wolf', ['#9aa3ad','#4a515c'], {hp:0.9, atk:1.0, moves:['hit','hit','bite']}),
  raven: M(L('Corvo Sombrio','Dark Raven','Cuervo Sombrío'), 'raven', ['#4b3f72','#1f1a33'], {hp:0.6, atk:0.9, flee:14, weak:'bolt'}),
  alpha: M(L('Rainha da Seiva','Sap Queen','Reina de la Savia'), 'slime', ['#e8b84b','#8a5a12'], {hp:2.3, atk:1.1, weak:'fire', boss:true, moves:['hit','hit','charge']}),
  draugr: M(L('Draugr','Draugr','Draugr'), 'draugr', ['#9fc7b5','#3d5c52'], {hp:1.1, atk:1.0, weak:'holy', resist:'shadow', moves:['hit','hit','bite']}),
  wight: M(L('Espectro do Túmulo','Barrow Wight','Espectro del Túmulo'), 'draugr', ['#b9a7e8','#4d3d7a'], {hp:0.9, atk:1.15, weak:'holy', resist:'shadow', moves:['hit','curse']}),
  jarl: M(L('Jarl Draugr','Draugr Jarl','Jarl Draugr'), 'jarl', ['#8fd6c2','#27504a'], {hp:3.2, atk:1.25, weak:'fire', resist:'shadow', boss:true, moves:['hit','bite','charge','roar']}),
  troll: M(L('Troll das Pedras','Stone Troll','Trol de Piedra'), 'troll', ['#8c8577','#4b463d'], {hp:1.5, atk:1.1, weak:'fire', moves:['hit','charge']}),
  frost: M(L('Lobo de Gelo','Frost Wolf','Lobo de Hielo'), 'wolf', ['#cfefff','#4f8fb8'], {hp:1.0, atk:1.1, weak:'fire', resist:'ice', moves:['hit','bite']}),
  worm: M(L('Verme Roedor','Gnawing Worm','Gusano Roedor'), 'worm', ['#8a4a6a','#4a2038'], {hp:0.7, atk:0.85, weak:'fire', moves:['hit','hit','bite']}),
  gnawer: M(L('Cria de Nidhogg','Nidhogg Spawn','Cría de Nidhogg'), 'gnawer', ['#4f3f7a','#241c40'], {hp:1.7, atk:0.9, weak:'ice', resist:'shadow', boss:true, moves:['hit','bite','charge']}),
  wisp: M(L('Fogo-Fátuo','Will-o-Wisp','Fuego Fatuo'), 'wisp', ['#bff6c8','#3f9a7a'], {hp:0.6, atk:0.85, flee:14, weak:'shadow', resist:'holy', moves:['hit','curse']}),
  thorn: M(L('Espinheiro Vivo','Living Bramble','Zarzal Viviente'), 'thorn', ['#6f8a3a','#33461f'], {hp:1.2, atk:0.8, weak:'fire', resist:'bolt', moves:['hit','hit','bite']}),
  stag: M(L('Cervo de Cristal','Crystal Stag','Ciervo de Cristal'), 'stag', ['#cbb8f0','#6a5aa8'], {hp:1.0, atk:0.95, weak:'bolt', resist:'ice', moves:['hit','charge']}),
  darkelf: M(L('Elfo Sombrio','Dark Elf','Elfo Oscuro'), 'darkelf', ['#8a7ac4','#2f2450'], {hp:0.85, atk:0.95, flee:9, weak:'holy', resist:'shadow', moves:['hit','bite','curse']}),
  thornking: M(L('Rei dos Espinhos','Thorn King','Rey de las Espinas'), 'thornking', ['#5a3f6a','#2a1c38'], {hp:2.6, atk:1.0, weak:'fire', resist:'shadow', boss:true, moves:['hit','bite','charge','roar','hit']}),
  giant: M(L('Hrimgar, Gigante do Gelo','Hrimgar, Frost Giant','Hrimgar, Gigante de Hielo'), 'giant', ['#a9d8f5','#2f5f8f'], {hp:4.2, atk:1.3, weak:'fire', resist:'ice', boss:true, moves:['hit','charge','roar','hit','charge']}),
};
Object.assign(MONSTERS, {
  boar: M(L('Javali Selvagem','Wild Boar','Jabalí Salvaje'), 'boar', [], {hp:1.1, atk:1.0, weak:'fire', moves:['hit','charge']}),
  nisse: M(L('Nisse Travesso','Mischievous Nisse','Nisse Travieso'), 'nisse', [], {hp:0.7, atk:0.9, flee:12, weak:'shadow'}),
  lindorm: M(L('Lindorm do Brejo','Marsh Lindworm','Lindorm del Pantano'), 'lindorm', [], {hp:1.0, atk:0.95, weak:'ice', moves:['hit','bite']}),
  gjenganger: M(L('Gjenganger','Gjenganger','Gjenganger'), 'gjenganger', [], {hp:1.0, atk:1.0, weak:'holy', resist:'shadow', moves:['hit','curse']}),
  mara: M(L('Mara dos Pesadelos','Nightmare Mara','Mara de las Pesadillas'), 'mara', [], {hp:0.7, atk:1.15, flee:12, weak:'holy', moves:['hit','curse']}),
  hound: M(L('Mastim das Cinzas','Ash Hound','Mastín de Ceniza'), 'hound', [], {hp:0.95, atk:1.1, weak:'holy', resist:'shadow', moves:['hit','bite']}),
  vittra: M(L('Vittra da Colina','Hill Vittra','Vittra de la Colina'), 'vittra', [], {hp:0.8, atk:1.0, flee:12, weak:'shadow'}),
  goldboar: M(L('Javali Dourado','Golden Boar','Jabalí Dorado'), 'goldboar', [], {hp:1.2, atk:1.0, weak:'shadow', resist:'holy', moves:['hit','charge']}),
  bear: M(L('Urso das Neves','Snow Bear','Oso de las Nieves'), 'bear', [], {hp:1.4, atk:1.15, weak:'fire', resist:'ice', moves:['hit','bite','charge']}),
  rime: M(L('Servo do Gelo','Rime Thrall','Siervo de Escarcha'), 'rime', [], {hp:1.1, atk:1.05, weak:'fire', resist:'ice'}),
});
const DUNGEONS = [
  { id:'roots', n:L('Clareira das Raízes','Root Glade','Claro de las Raíces'), realm:'Midgard', level:1, energy:5, bg:'forest',
    d:L('Curta. A seiva de Yggdrasil ganhou vida.','Short. Yggdrasil sap has come alive.','Corta. La savia de Yggdrasil cobró vida.'),
    rooms:[['slime'],['wolf','slime'],'chest',['alpha']] },
  { id:'gnaw', n:L('Gruta da Raiz Roída','Gnawed Root Cave','Gruta de la Raíz Roída'), realm:'Midgard', level:4, energy:5, bg:'cave',
    d:L('Média. Algo está devorando as raízes de Yggdrasil.','Medium. Something is devouring the roots of Yggdrasil.','Media. Algo devora las raíces de Yggdrasil.'),
    rooms:[['worm'],['raven','slime'],'chest',['worm'],'shrine',['gnawer']] },
  { id:'barrow', n:L('Túmulos de Draugr','Draugr Barrows','Túmulos Draugr'), realm:'Helheim', level:8, energy:6, bg:'crypt',
    d:L('Média. Os mortos não aceitam visitas.','Medium. The dead refuse visitors.','Media. Los muertos no aceptan visitas.'),
    rooms:[['draugr','raven'],'shrine',['draugr','wight'],'chest',['troll'],'shrine',['jarl']] },
  { id:'thorns', n:L('Bosque dos Espinhos','Thornwood','Bosque de las Espinas'), realm:'Alfheim', level:13, energy:7, bg:'alf',
    d:L('Média. A floresta dos elfos está sendo estrangulada.','Medium. The elven forest is being strangled.','Media. El bosque de los elfos está siendo estrangulado.'),
    rooms:[['wisp','thorn'],'shrine',['darkelf','wisp'],'chest',['stag','thorn'],'shrine',['thornking']] },
  { id:'pass', n:L('Passo de Jotunheim','Jotunheim Pass','Paso de Jotunheim'), realm:'Jotunheim', level:18, energy:7, bg:'snow',
    d:L('Longa. Um gigante guarda a Runa Partida.','Long. A giant guards the Broken Rune.','Larga. Un gigante guarda la Runa Rota.'),
    rooms:[['frost','frost'],'shrine',['troll','raven'],'chest',['frost','wight'],'shrine',['troll','troll'],'chest','shrine',['giant']] },
];

const RARITY = [
  { n:L('Comum','Common','Común'), c:'#c9c9c9', m:1.0 }, { n:L('Incomum','Uncommon','Poco común'), c:'#6fd36f', m:1.2 },
  { n:L('Raro','Rare','Raro'), c:'#5aa9ff', m:1.45 }, { n:L('Épico','Epic','Épico'), c:'#c07bff', m:1.75 },
  { n:L('Lendário','Legendary','Legendario'), c:'#ffb13d', m:2.1 }, { n:L('Mítico','Mythic','Mítico'), c:'#ff5d73', m:2.5 },
];
const SLOTS = { weapon:L('Arma','Weapon','Arma'), hat:L('Cabeça (alto)','Head (top)','Cabeza (alto)'), mid:L('Cabeça (médio)','Head (mid)','Cabeza (medio)'), armor:L('Corpo','Body','Cuerpo'), cape:L('Capa','Cape','Capa'), glove:L('Luva','Gloves','Guantes'), boot:L('Bota','Boots','Botas'), acc:L('Acessório','Accessory','Accesorio') };
const BASES = {
  weapon:[ {n:L('Faca','Knife','Cuchillo')}, {n:L('Espada','Sword','Espada'),cls:'sword'}, {n:L('Cajado','Staff','Bastón'),cls:'mage'}, {n:L('Arco','Bow','Arco'),cls:'archer'}, {n:L('Adaga','Dagger','Daga'),cls:'thief'}, {n:L('Maça','Mace','Maza'),cls:'acolyte'} ],
  armor:[ {n:L('Túnica','Tunic','Túnica')}, {n:L('Cota de Malha','Chain Mail','Cota de Malla')}, {n:L('Manto','Cloak','Manto')},
          {n:L('Armadura de Placas','Plate Armor','Armadura de Placas'),cls:'sword'}, {n:L('Vestes Arcanas','Arcane Robes','Túnica Arcana'),cls:'mage'}, {n:L('Gibão de Caça','Hunting Jerkin','Jubón de Caza'),cls:'archer'}, {n:L('Couro das Sombras','Shadow Leather','Cuero de las Sombras'),cls:'thief'}, {n:L('Hábito Sagrado','Holy Habit','Hábito Sagrado'),cls:'acolyte'} ],
  acc:[ {n:L('Anel','Ring','Anillo')}, {n:L('Amuleto','Amulet','Amuleto')}, {n:L('Bracelete Rúnico','Rune Band','Brazalete Rúnico')},
        {n:L('Broche do Guerreiro','Warrior Brooch','Broche del Guerrero'),cls:'sword'}, {n:L('Orbe Menor','Lesser Orb','Orbe Menor'),cls:'mage'}, {n:L('Pena de Falcão','Falcon Feather','Pluma de Halcón'),cls:'archer'}, {n:L('Moeda de Loki','Loki Coin','Moneda de Loki'),cls:'thief'}, {n:L('Rosário Rúnico','Rune Beads','Rosario Rúnico'),cls:'acolyte'} ],
  mid:[ {n:L('Óculos de Estudioso','Scholar Glasses','Gafas de Erudito')}, {n:L('Tapa-olho de Odin','Odin Eyepatch','Parche de Odín')}, {n:L('Máscara Rúnica','Rune Mask','Máscara Rúnica')} ],
  cape:[ {n:L('Capa de Viagem','Travel Cape','Capa de Viaje')}, {n:L('Capa de Lobo','Wolf Cape','Capa de Lobo')}, {n:L('Manto das Nornas','Cloak of the Norns','Manto de las Nornas')} ],
  glove:[ {n:L('Luvas de Couro','Leather Gloves','Guantes de Cuero')}, {n:L('Manoplas de Ferro','Iron Gauntlets','Manoplas de Hierro')} ],
  boot:[ {n:L('Botas de Viajante','Traveler Boots','Botas de Viajero')}, {n:L('Botas de Ferro','Iron Boots','Botas de Hierro')}, {n:L('Botas de Sleipnir','Sleipnir Boots','Botas de Sleipnir')} ],
  hat:[ {n:L('Gorro de Couro','Leather Cap','Gorro de Cuero'),look:'cap'}, {n:L('Elmo com Chifres','Horned Helm','Yelmo con Cuernos'),look:'horns'},
        {n:L('Chapéu de Bruxo','Wizard Hat','Sombrero de Brujo'),look:'wizard'}, {n:L('Coroa de Flores','Flower Crown','Corona de Flores'),look:'flowers'},
        {n:L('Capuz de Lobo','Wolf Hood','Capucha de Lobo'),look:'wolfhood'}, {n:L('Tiara Alada','Winged Tiara','Tiara Alada'),look:'wings'}, {n:L('Coroa do Gigante','Giant Crown','Corona del Gigante'),look:'crown'} ],
};
// no fim de cada lista, para não mudar os itens já salvos
for (const [slot, val, div] of [
  ['acc', L('Pingente de Valquíria','Valkyrie Pendant','Colgante de Valquiria'), L('Mjölnir de Thor','Thor Mjolnir','Mjölnir de Thor')],
  ['cape', L('Capa de Valquíria','Valkyrie Cape','Capa de Valquiria'), L('Manto de Falcão de Freya','Freya Falcon Cloak','Manto de Halcón de Freya')],
  ['armor', L('Colete de Valquíria','Valkyrie Vest','Chaleco de Valquiria'), L('Cota de Malha de Odin','Odin Mail','Cota de Odín')],
  ['boot', L('Botas de Valquíria','Valkyrie Boots','Botas de Valquiria'), L('Bota de Víðarr','Vidar Boot','Bota de Víðarr')],
]) BASES[slot].push({ n:val, cls:'set', set:'val' }, { n:div, cls:'set', set:'div' });
const PERKS = { leech:L('Rouba 8% do dano como vida','Heals 8% of damage dealt','Roba 8% del daño como vida'),
  focus:L('+3 Mana por turno','+3 Mana per turn','+3 maná por turno'), thorns:L('Devolve 15% do dano','Reflects 15% damage','Devuelve 15% del daño') };

// Sets de raid: só caem dos chefes. Bônus por nº de peças diferentes (atk vale para mágico; def para defesa mágica).
const SETS = {
  val:{ n:L('Set de Valquíria','Valkyrie Set','Set de Valquiria'), bonus:{ 2:{ hp:0.04 }, 4:{ hp:0.08, atk:0.06, def:0.06 } } },
  div:{ n:L('Set Divino','Divine Set','Set Divino'), bonus:{ 2:{ hp:0.05 }, 4:{ hp:0.10, atk:0.08, def:0.08 } } },
};
const setPieces = (gear, id) => new Set(gear.filter(i => (BASES[i.slot][i.base] || {}).set === id).map(i => i.slot)).size;
const setBonus = n => n >= 4 ? 4 : n >= 2 ? 2 : 0;
const ELEMENTS = {
  fire:{ n:L('Fogo','Fire','Fuego'), c:'#ff8a3a' }, ice:{ n:L('Gelo','Ice','Hielo'), c:'#8fe0ff' }, bolt:{ n:L('Raio','Lightning','Rayo'), c:'#ffe14a' },
  holy:{ n:L('Sagrado','Holy','Sagrado'), c:'#fff3b0' }, shadow:{ n:L('Sombra','Shadow','Sombra'), c:'#c58aff' },
};
  const STONES = { fire:L('Pedra de Fogo','Fire Stone','Piedra de Fuego'), ice:L('Pedra de Gelo','Ice Stone','Piedra de Hielo'), bolt:L('Pedra Elétrica','Lightning Stone','Piedra Eléctrica'), holy:L('Pedra Sagrada','Holy Stone','Piedra Sagrada'), shadow:L('Pedra Sombria','Shadow Stone','Piedra Sombría') };
  const STONE_BOSS_CHANCE = 0.035, STONE_SPECIAL_CHEST_CHANCE = 0.05;
  const ELEM_DROP = 0.3; // chance de uma arma Incomum ou melhor vir com elemento
const CLASS_ATTRS = { sword:['str','vit','dex'], mage:['int','vit','dex'], archer:['dex','agi','luk','vit'], thief:['agi','str','luk','vit'], acolyte:['int','vit','luk'] };
// cls = classe de origem de quem recebe. Arma, armadura e acessório saem sempre dela; chapéus são livres.
function makeItem(level, rarity, slot, rnd = Math.random, cls = 'novice') {
  const pick = a => a[Math.floor(rnd() * a.length)];
  slot = slot || pick(Object.keys(SLOTS));
  const own = cls === 'novice' ? undefined : cls;
  const bi = ['hat', 'mid', 'cape', 'glove', 'boot'].includes(slot) ? Math.floor(rnd() * BASES[slot].filter(x => x.sig === undefined && !x.set).length) : pick(BASES[slot].map((b, i) => [b, i]).filter(x => x[0].cls === own))[1];
  const m = RARITY[rarity].m, it = { uid: Math.floor(rnd() * 1e12).toString(36), slot, base: bi, rarity, level: Math.max(1, level), st: {} };
  const add = (k, v) => it.st[k] = (it.st[k] || 0) + Math.max(1, Math.round(v * m));
  const pool = slot !== 'hat' && own ? CLASS_ATTRS[own] : ATTRS;
  if (slot === 'weapon') { add('atk', 3 + level * 0.9); add('matk', 3 + level * 0.9); }
  if (slot === 'armor') { add('def', 2 + level * 0.7); add('hp', 8 + level * 3); }
  if (slot === 'acc') add(pick(pool), 1 + level * 0.12);
  if (slot === 'mid') add(pick(pool), 1 + level * 0.05);
  if (slot === 'cape') { add('def', 1 + level * 0.2); add('hp', 4 + level); }
  if (slot === 'glove') { add('atk', 1 + level * 0.2); add('matk', 1 + level * 0.2); }
  if (slot === 'boot') { add('def', 1 + level * 0.15); add('flee', 1 + level * 0.2); }
  if (slot === 'hat') { add('def', 1 + level * 0.25); add(pick(pool), 1 + level * 0.08); }
  for (let i = 0; i < Math.min(rarity, 3); i++) add(pick(pool), 0.8 + level * 0.07);
  if (rarity >= 4) it.perk = pick(Object.keys(PERKS));
  if (slot === 'weapon' && rarity >= 1 && rnd() < ELEM_DROP) it.elem = pick(Object.keys(ELEMENTS));
  return it;
}
// Chance (%) por raridade: Comum, Incomum, Raro, Épico, Lendário, Mítico
const LOOT = {
  normal: [70, 24, 5.5, 0.5, 0, 0],
  chest:  [55, 32, 11, 2, 0, 0],
  boss:   [40, 38, 18, 3.5, 0.5, 0],
  heroic: [25, 40, 27, 6.95, 1, 0.05],
};
// Sorte multiplica Raro ou melhor em até 1,5x; a diferença sai do Comum.
function rollRarity(luk, source, rnd = Math.random) {
  const mult = 1 + Math.min(0.5, luk * 0.01), t = LOOT[source].slice();
  for (let i = 2; i < t.length; i++) { t[0] -= t[i] * (mult - 1); t[i] *= mult; }
  let r = rnd() * 100;
  for (let i = t.length - 1; i > 0; i--) { if (r < t[i]) return i; r -= t[i]; }
  return 0;
}
const itemPrice = it => Math.round((8 + it.level * 3) * RARITY[it.rarity].m ** 2);
// Economia: ouro e venda
const sellPrice = it => Math.max(1, Math.round(itemPrice(it) / 2));
const enchantPrice = it => 60 + it.level * 8;
const roomGold = (l, n, boss) => Math.round((6 + l * 2) * n * (boss ? 3 : 1) / 6);
const chestGold = l => Math.round((10 + l * 3) / 6);
const shrineGold = l => Math.round((20 + l * 6) / 3);
const NORMAL_DROP = 0.05; // salas comuns e monstros do mapa

const GUIDE = {
  sword: ['str vit', 'Aguenta muito dano e atordoa. Bom para quem quer ficar na frente; causa menos dano em grupos.', 'Takes heavy hits and stuns. A frontliner, weaker against groups.', 'Aguanta mucho daño y aturde. Va al frente; pega menos a grupos.'],
  mage: ['int vit', 'Usa fogo, gelo e raio para explorar fraquezas e acertar vários. É frágil.', 'Uses fire, ice and lightning on weaknesses and groups. Fragile.', 'Usa fuego, hielo y rayo contra debilidades y grupos. Es frágil.'],
  archer: ['dex luk', 'Acerta com precisão, marca o alvo e atinge grupos. Resiste pouco.', 'Accurate, marks targets and hits groups. Not very tough.', 'Preciso, marca objetivos y ataca grupos. Resiste poco.'],
  thief: ['agi luk', 'Desvia, envenena e faz críticos. Depende de não ser atingido.', 'Dodges, poisons and crits. Relies on not being hit.', 'Esquiva, envenena y hace críticos. Depende de no ser golpeado.'],
  acolyte: ['int vit', 'Cura, protege e fortalece aliados. Essencial em grupo; sozinho luta devagar.', 'Heals, shields and boosts allies. Great in groups, slow alone.', 'Cura, protege y potencia aliados. Clave en grupo, lento solo.'],
  knight: ['vit str', 'Tanque: atrai os ataques e protege a equipe.', 'Tank: draws attacks and shields the team.', 'Tanque: atrae ataques y protege al equipo.'],
  berserk: ['str vit', 'Muito dano, gastando a própria vida e recuperando parte dela.', 'Big damage that costs and drains health.', 'Mucho daño a costa de vida, que recupera en parte.'],
  wizard: ['int vit', 'O maior dano em área.', 'The strongest area damage.', 'El mayor daño en área.'],
  necro: ['int vit', 'Drena vida e envenena grupos: dura mais que o Bruxo.', 'Drains life and poisons groups: outlasts the Warlock.', 'Drena vida y envenena grupos: dura más que el Brujo.'],
  hunter: ['dex agi', 'Sangramento, interrupção e golpes que não erram.', 'Bleeding, interrupts and sure hits.', 'Sangrado, interrupción y golpes seguros.'],
  sentinel: ['dex luk', 'Um tiro enorme contra chefes.', 'One huge shot against bosses.', 'Un disparo enorme contra jefes.'],
  assassin: ['agi luk', 'Finaliza inimigos feridos.', 'Finishes off wounded foes.', 'Remata enemigos heridos.'],
  trickster: ['agi luk', 'Atordoa e enfraquece os inimigos.', 'Stuns and weakens foes.', 'Aturde y debilita enemigos.'],
  priest: ['int vit', 'Cura o grupo inteiro e causa dano sagrado.', 'Heals the whole party and deals holy damage.', 'Cura a todo el grupo y hace daño sagrado.'],
  monk: ['int vit', 'Luta de perto usando INT e recupera vida.', 'Melee fighter powered by INT that regains health.', 'Lucha cuerpo a cuerpo con INT y recupera vida.'],
};

// Buffs: próprios e de grupo
const addSkill = (cls, id, n, o) => CLASSES[cls].skills.push(SK(id, n, Object.assign({ kind:'buff', cd:4 }, o)));
addSkill('sword', 'warcry', L('Grito de Guerra','War Cry','Grito de Guerra'), {cost:12, tg:'allies', st:['atkup',3,1,0.2]});
addSkill('knight', 'intercept', L('Interceptar','Intercept','Interceptar'), {cost:12, tg:'self', st:['shield',2,1,0.45], taunt:true});
addSkill('knight', 'ironskin', L('Pele de Ferro','Iron Skin','Piel de Hierro'), {cost:16, tg:'allies', st:['defup',3,1,0.4]});
addSkill('acolyte', 'faith', L('Fé Interior','Inner Faith','Fe Interior'), {cost:10, tg:'self', st:['atkup',3,1,0.25], also:['defup',3,1,0.25]});
addSkill('priest', 'norns', L('Bênção das Nornas','Blessing of the Norns','Bendición de las Nornas'), {cost:22, tg:'allies', st:['atkup',3,1,0.2], also:['defup',3,1,0.25], cd:5});
addSkill('monk', 'ironspirit', L('Espírito de Ferro','Iron Spirit','Espíritu de Hierro'), {cost:12, tg:'self', st:['atkup',3,1,0.3], also:['evade',3,1,20]});
