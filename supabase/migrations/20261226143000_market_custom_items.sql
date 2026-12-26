create table if not exists public.market_standard_items (
  item text primary key
);
alter table public.market_standard_items enable row level security;
revoke all on public.market_standard_items from public, anon, authenticated;
grant select on public.market_standard_items to service_role;
insert into public.market_standard_items(item) values
('acacia boat'),
('acacia button'),
('acacia chest boat'),
('acacia door'),
('acacia fence'),
('acacia fence gate'),
('acacia hanging sign'),
('acacia leaves'),
('acacia log'),
('acacia planks'),
('acacia pressure plate'),
('acacia sapling'),
('acacia shelf'),
('acacia sign'),
('acacia slab'),
('acacia stairs'),
('acacia trapdoor'),
('acacia wood'),
('acta arx 10'),
('activator rail'),
('air'),
('allay spawn egg'),
('allium'),
('amethyst block'),
('amethyst cluster'),
('amethyst shard'),
('ancient debris'),
('andesite'),
('andesite slab'),
('andesite stairs'),
('andesite wall'),
('angler pottery sherd'),
('anvil'),
('apple'),
('archer pottery sherd'),
('armadillo scute'),
('armadillo spawn egg'),
('armor stand'),
('arms up pottery sherd'),
('arrow'),
('ashes to dirt'),
('axolotl bucket'),
('axolotl spawn egg'),
('azalea'),
('azalea leaves'),
('azure bluet'),
('baked potato'),
('bamboo'),
('bamboo block'),
('bamboo button'),
('bamboo chest raft'),
('bamboo door'),
('bamboo fence'),
('bamboo fence gate'),
('bamboo hanging sign'),
('bamboo mosaic'),
('bamboo mosaic slab'),
('bamboo mosaic stairs'),
('bamboo planks'),
('bamboo pressure plate'),
('bamboo raft'),
('bamboo shelf'),
('bamboo sign'),
('bamboo slab'),
('bamboo stairs'),
('bamboo trapdoor'),
('barrel'),
('barrier'),
('basalt'),
('bat spawn egg'),
('beacon'),
('bedrock'),
('bee nest'),
('bee spawn egg'),
('beef'),
('beehive'),
('beetroot'),
('beetroot seeds'),
('beetroot soup'),
('bell'),
('big dripleaf'),
('birch boat'),
('birch button'),
('birch chest boat'),
('birch door'),
('birch fence'),
('birch fence gate'),
('birch hanging sign'),
('birch leaves'),
('birch log'),
('birch planks'),
('birch pressure plate'),
('birch sapling'),
('birch shelf'),
('birch sign'),
('birch slab'),
('birch stairs'),
('birch trapdoor'),
('birch wood'),
('black banner'),
('black bed'),
('black bundle'),
('black candle'),
('black carpet'),
('black concrete'),
('black concrete powder'),
('black dye'),
('black glazed terracotta'),
('black harness'),
('black shulker box'),
('black stained glass'),
('black stained glass pane'),
('black terracotta'),
('black wool'),
('blackstone'),
('blackstone slab'),
('blackstone stairs'),
('blackstone wall'),
('blade pottery sherd'),
('blast furnace'),
('blaze powder'),
('blaze rod'),
('blaze spawn egg'),
('block of coal'),
('block of copper'),
('block of emerald'),
('block of gold'),
('block of iron'),
('block of raw iron'),
('blue banner'),
('blue bed'),
('blue bundle'),
('blue candle'),
('blue carpet'),
('blue concrete'),
('blue concrete powder'),
('blue dye'),
('blue egg'),
('blue glazed terracotta'),
('blue harness'),
('blue ice'),
('blue orchid'),
('blue shulker box'),
('blue stained glass'),
('blue stained glass pane'),
('blue terracotta'),
('blue wool'),
('bogged spawn egg'),
('bolt armor trim smithing template'),
('bone'),
('bone block'),
('bone meal'),
('book'),
('book and quill'),
('bookshelf'),
('bordure indented banner pattern'),
('bow'),
('bowl'),
('brain coral'),
('brain coral block'),
('brain coral fan'),
('bread'),
('breeze rod'),
('breeze spawn egg'),
('brewer pottery sherd'),
('brewing stand'),
('brick'),
('brick slab'),
('brick stairs'),
('brick wall'),
('bricks'),
('brown banner'),
('brown bed'),
('brown bundle'),
('brown candle'),
('brown carpet'),
('brown concrete'),
('brown concrete powder'),
('brown dye'),
('brown egg'),
('brown glazed terracotta'),
('brown harness'),
('brown mushroom'),
('brown mushroom block'),
('brown shulker box'),
('brown stained glass'),
('brown stained glass pane'),
('brown terracotta'),
('brown wool'),
('brush'),
('bubble coral'),
('bubble coral block'),
('bubble coral fan'),
('bucket'),
('budding amethyst'),
('bundle'),
('burn pottery sherd'),
('bush'),
('cactus'),
('cactus flower'),
('cake'),
('calcite'),
('calibrated sculk sensor'),
('camel spawn egg'),
('campfire'),
('candle'),
('carrot'),
('carrot on a stick'),
('cartography table'),
('carved pumpkin'),
('cat spawn egg'),
('cauldron'),
('cave spider spawn egg'),
('chain'),
('chain command block'),
('chainmail boots'),
('chainmail chestplate'),
('chainmail helmet'),
('chainmail leggings'),
('charcoal'),
('cherry boat'),
('cherry button'),
('cherry chest boat'),
('cherry door'),
('cherry fence'),
('cherry fence gate'),
('cherry hanging sign'),
('cherry leaves'),
('cherry log'),
('cherry planks'),
('cherry pressure plate'),
('cherry sapling'),
('cherry shelf'),
('cherry sign'),
('cherry slab'),
('cherry stairs'),
('cherry trapdoor'),
('cherry wood'),
('chest'),
('chest minecart'),
('chicken'),
('chicken spawn egg'),
('chipped anvil'),
('chiseled bookshelf'),
('chiseled copper'),
('chiseled deepslate'),
('chiseled nether bricks'),
('chiseled polished blackstone'),
('chiseled quartz block'),
('chiseled red sandstone'),
('chiseled resin bricks'),
('chiseled sandstone'),
('chiseled stone bricks'),
('chiseled tuff'),
('chiseled tuff bricks'),
('chorus flower'),
('chorus fruit'),
('chorus plant'),
('clay'),
('clay ball'),
('clock'),
('closed eyeblossom'),
('coal'),
('coal block'),
('coal ore'),
('coarse dirt'),
('coast armor trim smithing template'),
('cobbled deepslate'),
('cobbled deepslate slab'),
('cobbled deepslate stairs'),
('cobbled deepslate wall'),
('cobblestone'),
('cobblestone slab'),
('cobblestone stairs'),
('cobblestone wall'),
('cobweb'),
('cocoa beans'),
('cod'),
('cod bucket'),
('cod spawn egg'),
('command block minecart'),
('comparator'),
('compass'),
('composter'),
('conduit'),
('cooked beef'),
('cooked chicken'),
('cooked cod'),
('cooked mutton'),
('cooked porkchop'),
('cooked rabbit'),
('cooked salmon'),
('cookie'),
('copper axe'),
('copper bars'),
('copper block'),
('copper boots'),
('copper bulb'),
('copper chain'),
('copper chest'),
('copper chestplate'),
('copper door'),
('copper golem spawn egg'),
('copper golem statue'),
('copper grate'),
('copper helmet'),
('copper hoe'),
('copper horse armor'),
('copper ingot'),
('copper lantern'),
('copper leggings'),
('copper nugget'),
('copper ore'),
('copper pickaxe'),
('copper shovel'),
('copper sword'),
('copper torch'),
('copper trapdoor'),
('cornflower'),
('cow spawn egg'),
('cracked deepslate bricks'),
('cracked deepslate tiles'),
('cracked nether bricks'),
('cracked polished blackstone bricks'),
('cracked stone bricks'),
('crafter'),
('crafting table'),
('creaking heart'),
('creaking spawn egg'),
('creeper banner pattern'),
('creeper head'),
('creeper spawn egg'),
('crimson button'),
('crimson door'),
('crimson fence'),
('crimson fence gate'),
('crimson fungus'),
('crimson hanging sign'),
('crimson hyphae'),
('crimson nylium'),
('crimson planks'),
('crimson pressure plate'),
('crimson roots'),
('crimson shelf'),
('crimson sign'),
('crimson slab'),
('crimson stairs'),
('crimson stem'),
('crimson trapdoor'),
('crossbow'),
('crying obsidian'),
('cut copper'),
('cut copper slab'),
('cut copper stairs'),
('cut red sandstone'),
('cut red sandstone slab'),
('cut sandstone'),
('cut sandstone slab'),
('cyan banner'),
('cyan bed'),
('cyan bundle'),
('cyan candle'),
('cyan carpet'),
('cyan concrete'),
('cyan concrete powder'),
('cyan dye'),
('cyan glazed terracotta'),
('cyan harness'),
('cyan shulker box'),
('cyan stained glass'),
('cyan stained glass pane'),
('cyan terracotta'),
('cyan wool'),
('damaged anvil'),
('dandelion'),
('danger pottery sherd'),
('dark oak boat'),
('dark oak button'),
('dark oak chest boat'),
('dark oak door'),
('dark oak fence'),
('dark oak fence gate'),
('dark oak hanging sign'),
('dark oak leaves'),
('dark oak log'),
('dark oak planks'),
('dark oak pressure plate'),
('dark oak sapling'),
('dark oak shelf'),
('dark oak sign'),
('dark oak slab'),
('dark oak stairs'),
('dark oak trapdoor'),
('dark oak wood'),
('dark prismarine'),
('dark prismarine slab'),
('dark prismarine stairs'),
('daylight detector'),
('dead brain coral'),
('dead brain coral block'),
('dead brain coral fan'),
('dead bubble coral'),
('dead bubble coral block'),
('dead bubble coral fan'),
('dead bush'),
('dead fire coral'),
('dead fire coral block'),
('dead fire coral fan'),
('dead horn coral'),
('dead horn coral block'),
('dead horn coral fan'),
('dead tube coral'),
('dead tube coral block'),
('dead tube coral fan'),
('debug stick'),
('decorated pot'),
('deepslate'),
('deepslate brick slab'),
('deepslate brick stairs'),
('deepslate brick wall'),
('deepslate bricks'),
('deepslate coal ore'),
('deepslate copper ore'),
('deepslate diamond ore'),
('deepslate emerald ore'),
('deepslate gold ore'),
('deepslate iron ore'),
('deepslate lapis ore'),
('deepslate redstone ore'),
('deepslate tile slab'),
('deepslate tile stairs'),
('deepslate tile wall'),
('deepslate tiles'),
('detector rail'),
('diamond'),
('diamond axe'),
('diamond block'),
('diamond boots'),
('diamond chestplate'),
('diamond helmet'),
('diamond hoe'),
('diamond horse armor'),
('diamond leggings'),
('diamond ore'),
('diamond pickaxe'),
('diamond shovel'),
('diamond sword'),
('diorite'),
('diorite slab'),
('diorite stairs'),
('diorite wall'),
('dirt'),
('dirt path'),
('disc fragment 5'),
('dispenser'),
('dolphin spawn egg'),
('donkey spawn egg'),
('dragon breath'),
('dragon egg'),
('dragon head'),
('dried ghast'),
('dried kelp'),
('dried kelp block'),
('dripstone block'),
('dropper'),
('drowned spawn egg'),
('dune armor trim smithing template'),
('echo shard'),
('egg'),
('elder guardian spawn egg'),
('elytra'),
('emerald'),
('emerald block'),
('emerald ore'),
('enchanted book'),
('enchanting table'),
('end crystal'),
('end portal frame'),
('end rod'),
('end stone'),
('end stone brick slab'),
('end stone brick stairs'),
('end stone brick wall'),
('end stone bricks'),
('ender chest'),
('ender dragon spawn egg'),
('ender pearl'),
('enderman spawn egg'),
('endermite spawn egg'),
('evoker spawn egg'),
('experience bottle'),
('explorer pottery sherd'),
('exposed chiseled copper'),
('exposed copper'),
('exposed copper bars'),
('exposed copper bulb'),
('exposed copper chain'),
('exposed copper chest'),
('exposed copper door'),
('exposed copper golem statue'),
('exposed copper grate'),
('exposed copper lantern'),
('exposed copper trapdoor'),
('exposed cut copper'),
('exposed cut copper slab'),
('exposed cut copper stairs'),
('exposed lightning rod'),
('eye armor trim smithing template'),
('farmland'),
('feather'),
('fermented spider eye'),
('fern'),
('field masoned banner pattern'),
('filled map'),
('fire charge'),
('fire coral'),
('fire coral block'),
('fire coral fan'),
('firefly bush'),
('firework rocket'),
('firework star'),
('fishing rod'),
('fletching table'),
('flint'),
('flint and steel'),
('flow armor trim smithing template'),
('flow banner pattern'),
('flow pottery sherd'),
('flower banner pattern'),
('flower pot'),
('flowering azalea'),
('flowering azalea leaves'),
('fossil'),
('fox spawn egg'),
('friend pottery sherd'),
('frog spawn egg'),
('frogspawn'),
('furnace'),
('furnace minecart'),
('ghast spawn egg'),
('ghast tear'),
('gilded blackstone'),
('glass'),
('glass bottle'),
('glass pane'),
('glistering melon slice'),
('globe banner pattern'),
('glow berries'),
('glow ink sac'),
('glow item frame'),
('glow lichen'),
('glow squid spawn egg'),
('glowstone'),
('glowstone dust'),
('goat horn'),
('goat spawn egg'),
('gold block'),
('gold ingot'),
('gold nugget'),
('gold ore'),
('golden apple'),
('golden axe'),
('golden boots'),
('golden carrot'),
('golden chestplate'),
('golden helmet'),
('golden hoe'),
('golden horse armor'),
('golden leggings'),
('golden pickaxe'),
('golden shovel'),
('golden sword'),
('granite'),
('granite slab'),
('granite stairs'),
('granite wall'),
('grass block'),
('gravel'),
('gray banner'),
('gray bed'),
('gray bundle'),
('gray candle'),
('gray carpet'),
('gray concrete'),
('gray concrete powder'),
('gray dye'),
('gray glazed terracotta'),
('gray harness'),
('gray shulker box'),
('gray stained glass'),
('gray stained glass pane'),
('gray terracotta'),
('gray wool'),
('green banner'),
('green bed'),
('green bundle'),
('green candle'),
('green carpet'),
('green concrete'),
('green concrete powder'),
('green dye'),
('green glazed terracotta'),
('green harness'),
('green shulker box'),
('green stained glass'),
('green stained glass pane'),
('green terracotta'),
('green wool'),
('grindstone'),
('guardian spawn egg'),
('gunpowder'),
('guster banner pattern'),
('guster pottery sherd'),
('hanging roots'),
('happy ghast spawn egg'),
('hay block'),
('heart of the sea'),
('heart pottery sherd'),
('heartbreak pottery sherd'),
('heavy core'),
('heavy weighted pressure plate'),
('hoglin spawn egg'),
('honey block'),
('honey bottle'),
('honeycomb'),
('honeycomb block'),
('hopper'),
('hopper minecart'),
('horn coral'),
('horn coral block'),
('horn coral fan'),
('horse spawn egg'),
('host armor trim smithing template'),
('howl pottery sherd'),
('husk spawn egg'),
('ice'),
('infested chiseled stone bricks'),
('infested cobblestone'),
('infested cracked stone bricks'),
('infested deepslate'),
('infested mossy stone bricks'),
('infested stone'),
('infested stone bricks'),
('ink sac'),
('iron axe'),
('iron bars'),
('iron block'),
('iron boots'),
('iron chain'),
('iron chestplate'),
('iron door'),
('iron golem spawn egg'),
('iron helmet'),
('iron hoe'),
('iron horse armor'),
('iron ingot'),
('iron leggings'),
('iron nugget'),
('iron ore'),
('iron pickaxe'),
('iron shovel'),
('iron sword'),
('iron trapdoor'),
('item frame'),
('jack o lantern'),
('jigsaw'),
('jukebox'),
('jungle boat'),
('jungle button'),
('jungle chest boat'),
('jungle door'),
('jungle fence'),
('jungle fence gate'),
('jungle hanging sign'),
('jungle leaves'),
('jungle log'),
('jungle planks'),
('jungle pressure plate'),
('jungle sapling'),
('jungle shelf'),
('jungle sign'),
('jungle slab'),
('jungle stairs'),
('jungle trapdoor'),
('jungle wood'),
('kelp'),
('knowledge book'),
('ladder'),
('lantern'),
('lapis block'),
('lapis lazuli'),
('lapis ore'),
('large amethyst bud'),
('large fern'),
('lava bucket'),
('lead'),
('leaf litter'),
('leather'),
('leather boots'),
('leather cap'),
('leather chestplate'),
('leather helmet'),
('leather horse armor'),
('leather leggings'),
('leather pants'),
('leather tunic'),
('lectern'),
('lever'),
('light'),
('light blue banner'),
('light blue bed'),
('light blue bundle'),
('light blue candle'),
('light blue carpet'),
('light blue concrete'),
('light blue concrete powder'),
('light blue dye'),
('light blue glazed terracotta'),
('light blue harness'),
('light blue shulker box'),
('light blue stained glass'),
('light blue stained glass pane'),
('light blue terracotta'),
('light blue wool'),
('light gray banner'),
('light gray bed'),
('light gray bundle'),
('light gray candle'),
('light gray carpet'),
('light gray concrete'),
('light gray concrete powder'),
('light gray dye'),
('light gray glazed terracotta'),
('light gray harness'),
('light gray shulker box'),
('light gray stained glass'),
('light gray stained glass pane'),
('light gray terracotta'),
('light gray wool'),
('light weighted pressure plate'),
('lightning rod'),
('lilac'),
('lily of the valley'),
('lily pad'),
('lime banner'),
('lime bed'),
('lime bundle'),
('lime candle'),
('lime carpet'),
('lime concrete'),
('lime concrete powder'),
('lime dye'),
('lime glazed terracotta'),
('lime harness'),
('lime shulker box'),
('lime stained glass'),
('lime stained glass pane'),
('lime terracotta'),
('lime wool'),
('lingering potion'),
('llama spawn egg'),
('lodestone'),
('loom'),
('mace'),
('magenta banner'),
('magenta bed'),
('magenta bundle'),
('magenta candle'),
('magenta carpet'),
('magenta concrete'),
('magenta concrete powder'),
('magenta dye'),
('magenta glazed terracotta'),
('magenta harness'),
('magenta shulker box'),
('magenta stained glass'),
('magenta stained glass pane'),
('magenta terracotta'),
('magenta wool'),
('magma block'),
('magma cream'),
('magma cube spawn egg'),
('mangrove boat'),
('mangrove button'),
('mangrove chest boat'),
('mangrove door'),
('mangrove fence'),
('mangrove fence gate'),
('mangrove hanging sign'),
('mangrove leaves'),
('mangrove log'),
('mangrove planks'),
('mangrove pressure plate'),
('mangrove propagule'),
('mangrove roots'),
('mangrove shelf'),
('mangrove sign'),
('mangrove slab'),
('mangrove stairs'),
('mangrove trapdoor'),
('mangrove wood'),
('map'),
('medium amethyst bud'),
('melon'),
('melon seeds'),
('melon slice'),
('milk bucket'),
('minecart'),
('miner pottery sherd'),
('mojang banner pattern'),
('mooshroom spawn egg'),
('moss block'),
('moss carpet'),
('mossy cobblestone'),
('mossy cobblestone slab'),
('mossy cobblestone stairs'),
('mossy cobblestone wall'),
('mossy stone brick slab'),
('mossy stone brick stairs'),
('mossy stone brick wall'),
('mossy stone bricks'),
('mourner pottery sherd'),
('mud'),
('mud brick slab'),
('mud brick stairs'),
('mud brick wall'),
('mud bricks'),
('muddy mangrove roots'),
('mule spawn egg'),
('mushroom stem'),
('mushroom stew'),
('music disc 11'),
('music disc 13'),
('music disc 5'),
('music disc blocks'),
('music disc cat'),
('music disc chirp'),
('music disc creator'),
('music disc creator music box'),
('music disc far'),
('music disc lava chicken'),
('music disc mall'),
('music disc mellohi'),
('music disc otherside'),
('music disc pigstep'),
('music disc precipice'),
('music disc relic'),
('music disc stal'),
('music disc strad'),
('music disc tears'),
('music disc wait'),
('music disc ward'),
('mutton'),
('mycelium'),
('name tag'),
('nautilus shell'),
('nether brick'),
('nether brick fence'),
('nether brick slab'),
('nether brick stairs'),
('nether brick wall'),
('nether bricks'),
('nether gold ore'),
('nether quartz ore'),
('nether sprouts'),
('nether star'),
('nether wart'),
('nether wart block'),
('netherite axe'),
('netherite block'),
('netherite boots'),
('netherite chestplate'),
('netherite helmet'),
('netherite hoe'),
('netherite ingot'),
('netherite leggings'),
('netherite pickaxe'),
('netherite scrap'),
('netherite shovel'),
('netherite sword'),
('netherite upgrade smithing template'),
('netherrack'),
('note block'),
('oak boat'),
('oak button'),
('oak chest boat'),
('oak door'),
('oak fence'),
('oak fence gate'),
('oak hanging sign'),
('oak leaves'),
('oak log'),
('oak planks'),
('oak pressure plate'),
('oak sapling'),
('oak shelf'),
('oak sign'),
('oak slab'),
('oak stairs'),
('oak trapdoor'),
('oak wood'),
('observer'),
('obsidian'),
('ocelot spawn egg'),
('ochre froglight'),
('ominous bottle'),
('ominous trial key'),
('open eyeblossom'),
('orange banner'),
('orange bed'),
('orange bundle'),
('orange candle'),
('orange carpet'),
('orange concrete'),
('orange concrete powder'),
('orange dye'),
('orange glazed terracotta'),
('orange harness'),
('orange shulker box'),
('orange stained glass'),
('orange stained glass pane'),
('orange terracotta'),
('orange tulip'),
('orange wool'),
('oxeye daisy'),
('oxidized chiseled copper'),
('oxidized copper'),
('oxidized copper bars'),
('oxidized copper bulb'),
('oxidized copper chain'),
('oxidized copper chest'),
('oxidized copper door'),
('oxidized copper golem statue'),
('oxidized copper grate'),
('oxidized copper lantern'),
('oxidized copper trapdoor'),
('oxidized cut copper'),
('oxidized cut copper slab'),
('oxidized cut copper stairs'),
('oxidized lightning rod'),
('packed ice'),
('packed mud'),
('painting'),
('pale hanging moss'),
('pale moss block'),
('pale moss carpet'),
('pale oak boat'),
('pale oak button'),
('pale oak chest boat'),
('pale oak door'),
('pale oak fence'),
('pale oak fence gate'),
('pale oak hanging sign'),
('pale oak leaves'),
('pale oak log'),
('pale oak planks'),
('pale oak pressure plate'),
('pale oak sapling'),
('pale oak shelf'),
('pale oak sign'),
('pale oak slab'),
('pale oak stairs'),
('pale oak trapdoor'),
('pale oak wood'),
('panda spawn egg'),
('paper'),
('parrot spawn egg'),
('pearlescent froglight'),
('peony'),
('petrified oak slab'),
('phantom membrane'),
('phantom spawn egg'),
('pig spawn egg'),
('piglin banner pattern'),
('piglin brute spawn egg'),
('piglin head'),
('piglin spawn egg'),
('pillager spawn egg'),
('pink banner'),
('pink bed'),
('pink bundle'),
('pink candle'),
('pink carpet'),
('pink concrete'),
('pink concrete powder'),
('pink dye'),
('pink glazed terracotta'),
('pink harness'),
('pink petals'),
('pink shulker box'),
('pink stained glass'),
('pink stained glass pane'),
('pink terracotta'),
('pink tulip'),
('pink wool'),
('piston'),
('pitcher plant'),
('pitcher pod'),
('player head'),
('plenty pottery sherd'),
('podzol'),
('pointed dripstone'),
('poisonous potato'),
('polar bear spawn egg'),
('polished andesite'),
('polished andesite slab'),
('polished andesite stairs'),
('polished basalt'),
('polished blackstone'),
('polished blackstone brick slab'),
('polished blackstone brick stairs'),
('polished blackstone brick wall'),
('polished blackstone bricks'),
('polished blackstone button'),
('polished blackstone pressure plate'),
('polished blackstone slab'),
('polished blackstone stairs'),
('polished blackstone wall'),
('polished deepslate'),
('polished deepslate slab'),
('polished deepslate stairs'),
('polished deepslate wall'),
('polished diorite'),
('polished diorite slab'),
('polished diorite stairs'),
('polished granite'),
('polished granite slab'),
('polished granite stairs'),
('polished tuff'),
('polished tuff slab'),
('polished tuff stairs'),
('polished tuff wall'),
('popped chorus fruit'),
('poppy'),
('porkchop'),
('potato'),
('potion'),
('powder snow bucket'),
('powered rail'),
('prismarine'),
('prismarine brick slab'),
('prismarine brick stairs'),
('prismarine bricks'),
('prismarine crystals'),
('prismarine shard'),
('prismarine slab'),
('prismarine stairs'),
('prismarine wall'),
('prize pottery sherd'),
('pufferfish'),
('pufferfish bucket'),
('pufferfish spawn egg'),
('pumpkin'),
('pumpkin pie'),
('pumpkin seeds'),
('purple banner'),
('purple bed'),
('purple bundle'),
('purple candle'),
('purple carpet'),
('purple concrete'),
('purple concrete powder'),
('purple dye'),
('purple glazed terracotta'),
('purple harness'),
('purple shulker box'),
('purple stained glass'),
('purple stained glass pane'),
('purple terracotta'),
('purple wool'),
('purpur block'),
('purpur pillar'),
('purpur slab'),
('purpur stairs'),
('quartz'),
('quartz block'),
('quartz bricks'),
('quartz pillar'),
('quartz slab'),
('quartz stairs'),
('rabbit'),
('rabbit foot'),
('rabbit hide'),
('rabbit spawn egg'),
('rabbit stew'),
('rail'),
('raiser armor trim smithing template'),
('ravager spawn egg'),
('raw copper'),
('raw copper block'),
('raw gold'),
('raw gold block'),
('raw iron'),
('raw iron block'),
('raw salmon'),
('recovery compass'),
('red banner'),
('red bed'),
('red bundle'),
('red candle'),
('red carpet'),
('red concrete'),
('red concrete powder'),
('red dye'),
('red glazed terracotta'),
('red harness'),
('red mushroom'),
('red mushroom block'),
('red nether brick slab'),
('red nether brick stairs'),
('red nether brick wall'),
('red nether bricks'),
('red sand'),
('red sandstone'),
('red sandstone slab'),
('red sandstone stairs'),
('red sandstone wall'),
('red shulker box'),
('red stained glass'),
('red stained glass pane'),
('red terracotta'),
('red tulip'),
('red wool'),
('redstone'),
('redstone block'),
('redstone comparator'),
('redstone dust'),
('redstone lamp'),
('redstone ore'),
('redstone torch'),
('reinforced deepslate'),
('repeater'),
('repeating command block'),
('resin block'),
('resin brick'),
('resin brick slab'),
('resin brick stairs'),
('resin brick wall'),
('resin bricks'),
('resin clump'),
('respawn anchor'),
('rib armor trim smithing template'),
('rooted dirt'),
('rose bush'),
('rotten flesh'),
('saddle'),
('salmon'),
('salmon bucket'),
('salmon spawn egg'),
('sand'),
('sandstone'),
('sandstone slab'),
('sandstone stairs'),
('sandstone wall'),
('scaffolding'),
('scrape pottery sherd'),
('sculk'),
('sculk catalyst'),
('sculk sensor'),
('sculk shrieker'),
('sculk vein'),
('sea lantern'),
('sea pickle'),
('seagrass'),
('sentry armor trim smithing template'),
('shaper armor trim smithing template'),
('sheaf pottery sherd'),
('shears'),
('sheep spawn egg'),
('shelter pottery sherd'),
('shield'),
('short dry grass'),
('short grass'),
('shroomlight'),
('shulker box'),
('shulker shell'),
('shulker spawn egg'),
('silence armor trim smithing template'),
('silverfish spawn egg'),
('skeleton horse spawn egg'),
('skeleton skull'),
('skeleton spawn egg'),
('skull banner pattern'),
('skull pottery sherd'),
('slime ball'),
('slime block'),
('slime spawn egg'),
('slimeball'),
('small amethyst bud'),
('small dripleaf'),
('smithing table'),
('smoker'),
('smooth basalt'),
('smooth quartz'),
('smooth quartz slab'),
('smooth quartz stairs'),
('smooth red sandstone'),
('smooth red sandstone slab'),
('smooth red sandstone stairs'),
('smooth sandstone'),
('smooth sandstone slab'),
('smooth sandstone stairs'),
('smooth stone'),
('smooth stone slab'),
('sniffer egg'),
('sniffer spawn egg'),
('snort pottery sherd'),
('snout armor trim smithing template'),
('snow'),
('snow block'),
('snow golem spawn egg'),
('snowball'),
('soul campfire'),
('soul lantern'),
('soul sand'),
('soul soil'),
('soul torch'),
('spawner'),
('spectral arrow'),
('spider eye'),
('spider spawn egg'),
('spire armor trim smithing template'),
('splash potion'),
('sponge'),
('spore blossom'),
('spruce boat'),
('spruce button'),
('spruce chest boat'),
('spruce door'),
('spruce fence'),
('spruce fence gate'),
('spruce hanging sign'),
('spruce leaves'),
('spruce log'),
('spruce planks'),
('spruce pressure plate'),
('spruce sapling'),
('spruce shelf'),
('spruce sign'),
('spruce slab'),
('spruce stairs'),
('spruce trapdoor'),
('spruce wood'),
('spyglass'),
('squid spawn egg'),
('stick'),
('sticky piston'),
('stone'),
('stone axe'),
('stone brick slab'),
('stone brick stairs'),
('stone brick wall'),
('stone bricks'),
('stone button'),
('stone hoe'),
('stone pickaxe'),
('stone pressure plate'),
('stone shovel'),
('stone slab'),
('stone stairs'),
('stone sword'),
('stonecutter'),
('stray spawn egg'),
('strider spawn egg'),
('string'),
('stripped acacia log'),
('stripped acacia wood'),
('stripped bamboo block'),
('stripped birch log'),
('stripped birch wood'),
('stripped cherry log'),
('stripped cherry wood'),
('stripped crimson hyphae'),
('stripped crimson stem'),
('stripped dark oak log'),
('stripped dark oak wood'),
('stripped jungle log'),
('stripped jungle wood'),
('stripped mangrove log'),
('stripped mangrove wood'),
('stripped oak log'),
('stripped oak wood'),
('stripped pale oak log'),
('stripped pale oak wood'),
('stripped spruce log'),
('stripped spruce wood'),
('stripped warped hyphae'),
('stripped warped stem'),
('structure block'),
('structure void'),
('sugar'),
('sugar cane'),
('sunflower'),
('suspicious gravel'),
('suspicious sand'),
('suspicious stew'),
('sweet berries'),
('tadpole bucket'),
('tadpole spawn egg'),
('tall dry grass'),
('tall grass'),
('target'),
('terracotta'),
('test block'),
('test instance block'),
('tide armor trim smithing template'),
('tinted glass'),
('tipped arrow'),
('tnt'),
('tnt minecart'),
('torch'),
('torchflower'),
('torchflower seeds'),
('totem of undying'),
('trader llama spawn egg'),
('trapped chest'),
('trial key'),
('trial spawner'),
('trident'),
('tripwire hook'),
('tropical fish'),
('tropical fish bucket'),
('tropical fish spawn egg'),
('tube coral'),
('tube coral block'),
('tube coral fan'),
('tuff'),
('tuff brick slab'),
('tuff brick stairs'),
('tuff brick wall'),
('tuff bricks'),
('tuff slab'),
('tuff stairs'),
('tuff wall'),
('turtle egg'),
('turtle helmet'),
('turtle scute'),
('turtle spawn egg'),
('twisting vines'),
('vault'),
('verdant froglight'),
('vex armor trim smithing template'),
('vex spawn egg'),
('villager spawn egg'),
('vindicator spawn egg'),
('vine'),
('vines'),
('wandering trader spawn egg'),
('ward armor trim smithing template'),
('warden spawn egg'),
('warped button'),
('warped door'),
('warped fence'),
('warped fence gate'),
('warped fungus'),
('warped fungus on a stick'),
('warped hanging sign'),
('warped hyphae'),
('warped nylium'),
('warped planks'),
('warped pressure plate'),
('warped roots'),
('warped shelf'),
('warped sign'),
('warped slab'),
('warped stairs'),
('warped stem'),
('warped trapdoor'),
('warped wart block'),
('water bucket'),
('waxed chiseled copper'),
('waxed copper bars'),
('waxed copper block'),
('waxed copper bulb'),
('waxed copper chain'),
('waxed copper chest'),
('waxed copper door'),
('waxed copper golem statue'),
('waxed copper grate'),
('waxed copper lantern'),
('waxed copper trapdoor'),
('waxed cut copper'),
('waxed cut copper slab'),
('waxed cut copper stairs'),
('waxed exposed chiseled copper'),
('waxed exposed copper'),
('waxed exposed copper bars'),
('waxed exposed copper bulb'),
('waxed exposed copper chain'),
('waxed exposed copper chest'),
('waxed exposed copper door'),
('waxed exposed copper golem statue'),
('waxed exposed copper grate'),
('waxed exposed copper lantern'),
('waxed exposed copper trapdoor'),
('waxed exposed cut copper'),
('waxed exposed cut copper slab'),
('waxed exposed cut copper stairs'),
('waxed exposed lightning rod'),
('waxed lightning rod'),
('waxed oxidized chiseled copper'),
('waxed oxidized copper'),
('waxed oxidized copper bars'),
('waxed oxidized copper bulb'),
('waxed oxidized copper chain'),
('waxed oxidized copper chest'),
('waxed oxidized copper door'),
('waxed oxidized copper golem statue'),
('waxed oxidized copper grate'),
('waxed oxidized copper lantern'),
('waxed oxidized copper trapdoor'),
('waxed oxidized cut copper'),
('waxed oxidized cut copper slab'),
('waxed oxidized cut copper stairs'),
('waxed oxidized lightning rod'),
('waxed weathered chiseled copper'),
('waxed weathered copper'),
('waxed weathered copper bars'),
('waxed weathered copper bulb'),
('waxed weathered copper chain'),
('waxed weathered copper chest'),
('waxed weathered copper door'),
('waxed weathered copper golem statue'),
('waxed weathered copper grate'),
('waxed weathered copper lantern'),
('waxed weathered copper trapdoor'),
('waxed weathered cut copper'),
('waxed weathered cut copper slab'),
('waxed weathered cut copper stairs'),
('waxed weathered lightning rod'),
('wayfinder armor trim smithing template'),
('weathered chiseled copper'),
('weathered copper'),
('weathered copper bars'),
('weathered copper bulb'),
('weathered copper chain'),
('weathered copper chest'),
('weathered copper door'),
('weathered copper golem statue'),
('weathered copper grate'),
('weathered copper lantern'),
('weathered copper trapdoor'),
('weathered cut copper'),
('weathered cut copper slab'),
('weathered cut copper stairs'),
('weathered lightning rod'),
('weeping vines'),
('wet sponge'),
('wheat'),
('wheat seeds'),
('white banner'),
('white bed'),
('white bundle'),
('white candle'),
('white carpet'),
('white concrete'),
('white concrete powder'),
('white dye'),
('white glazed terracotta'),
('white harness'),
('white shulker box'),
('white stained glass'),
('white stained glass pane'),
('white terracotta'),
('white tulip'),
('white wool'),
('wild armor trim smithing template'),
('wildflowers'),
('wind charge'),
('witch spawn egg'),
('wither rose'),
('wither skeleton skull'),
('wither skeleton spawn egg'),
('wither spawn egg'),
('wolf armor'),
('wolf spawn egg'),
('wooden axe'),
('wooden hoe'),
('wooden pickaxe'),
('wooden shovel'),
('wooden sword'),
('writable book'),
('written book'),
('yellow banner'),
('yellow bed'),
('yellow bundle'),
('yellow candle'),
('yellow carpet'),
('yellow concrete'),
('yellow concrete powder'),
('yellow dye'),
('yellow glazed terracotta'),
('yellow harness'),
('yellow shulker box'),
('yellow stained glass'),
('yellow stained glass pane'),
('yellow terracotta'),
('yellow wool'),
('zoglin spawn egg'),
('zombie head'),
('zombie horse spawn egg'),
('zombie spawn egg'),
('zombie villager spawn egg'),
('zombified piglin spawn egg')
on conflict (item) do nothing;

create or replace function public.market_item_variant(
 p_item text, p_other text, p_notes text, p_group text default null, p_bundle jsonb default null
) returns text
language plpgsql stable
set search_path to 'public', 'pg_temp'
as $function$
declare
 base text := lower(btrim(coalesce(p_item,'')));
 o text := lower(btrim(coalesce(p_other,'')));
 n text;
 g text := lower(btrim(coalesce(p_group,'')));
 nn text;
 m text[];
 other_standard boolean;
 has_bundle boolean := false;
begin
 if p_item is null then return null; end if;
 if p_bundle is not null then
   if jsonb_typeof(p_bundle)='array' then has_bundle := jsonb_array_length(p_bundle)>0; end if;
 end if;
 if coalesce(btrim(p_notes),'')='' and g='' and not has_bundle and base <> 'written book' then
   return p_item;
 end if;

 n := lower(btrim(regexp_replace(coalesce(p_notes,''),'\s+',' ','g')));
 if base='chest' and n='crate' then return 'crate'; end if;
 if base in ('eye of ender','ender eye') and n in ('essence','player essence') then return 'essence'; end if;
 if not exists(select 1 from public.market_standard_items s where s.item=base) then return p_item; end if;
 if base='written book' or has_bundle then return p_item || ' (custom)'; end if;

 select coalesce(string_agg(part, '; ' order by ord),'') into n
 from (
   select btrim(regexp_replace(x,'\s+',' ','g')) part, ord
   from regexp_split_to_table(lower(coalesce(p_notes,'')), '[;\n\r]+') with ordinality t(x,ord)
 ) z
 where part<>''
   and part !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
   and part <> 'activity reward used to fuel pearls'
   and part !~ '^group:'
   and part !~ '^(condition:[[:space:]]*)?(un)?damaged[.]?$'
   and part !~ '^repair level [0-9]+( or less)?[.]?$';

 other_standard := o='diamond' or exists(select 1 from public.market_standard_items s where s.item=o);

 if base in ('map','filled map') and n<>'' and n !~ '^(empty|plain|normal|blank|vanilla)( map)?[.]?$' then
   return p_item || ' (custom)';
 end if;

 if other_standard or o='' then
   if n ~ '\ycopy protected by\y' then return p_item || ' (custom)'; end if;
   if position('this world is unforgiving' in n)>0 and position('be sure to get a good night' in n)>0 then
      return p_item || ' (custom)';
   end if;
   if n ~ '§[tuvwypq]' then return p_item || ' (custom)'; end if;
 end if;

 if position('gift from the admins' in n)>0 then
   if base='cookie' or o='diamond' or o='' then return p_item || ' (custom)'; end if;
   if other_standard and o<>'cookie' then return p_item || ' (custom)'; end if;
 end if;

 nn := regexp_replace(n,'\y(not|no|non)[ -]+(a )?(custom|renamed|token|tokens)\y','','g');
 if nn ~ '\y(custom|renamed|nickname|nicknamed|token|tokens|voucher|vouchers|coupon|coupons|ticket|tickets|wordbank|map art|limited edition|redeem|redeemable|scavenger)\y' then
   if o<>'diamond' and o ~ '(token|ticket|voucher|coupon)' and nn !~ '\y(custom|renamed)\y' then
      null;
   elsif other_standard or o='' or nn ~ '\y(custom|renamed|nickname|nicknamed)\y' then
      return p_item || ' (custom)';
   end if;
 end if;

 m := regexp_match(n, '^(.+?)[.][[:space:]]*(?:condition:[[:space:]]*)?(?:un)?damaged\y');
 if m is not null and btrim(m[1]) not in ('','condition','new','brand new','used','fully repaired','repaired') then
   return p_item || ' (custom)';
 end if;

 if n ~ '^(custom name|item name|name|title|book title)[[:space:]]*[:=][[:space:]]*[^[:space:]]' then
   return p_item || ' (custom)';
 end if;
 if base in ('book','book and quill','writable book') and n ~ '\y(author|written by|signed by|original|copy of)\y' then
   return p_item || ' (custom)';
 end if;
 if base like '%shulker box' and n ~ '\y(filled|contains|contents|packed|loaded)\y' and n !~ '\yempty\y' then
   return p_item || ' (custom)';
 end if;
 if g ~ '\y(custom|tokens?|vouchers?|tickets?|map art)\y' then return p_item || ' (custom)'; end if;
 return p_item;
end
$function$;

create or replace function public.market_array_quantile(v double precision[], q double precision)
returns double precision language plpgsql immutable
set search_path to 'public','pg_temp'
as $function$
declare
 n integer := coalesce(cardinality(v),0);
 pos double precision;
 lo integer;
 hi integer;
begin
 if n=0 then return null; end if;
 pos := (n-1)*q;
 lo := floor(pos)::integer;
 hi := ceil(pos)::integer;
 return v[lo+1] + (v[hi+1]-v[lo+1])*(pos-lo);
end
$function$;

create or replace function public.market_legacy_filter(v double precision[])
returns double precision[] language plpgsql immutable
set search_path to 'public','pg_temp'
as $function$
declare
 q1 double precision; med double precision; q3 double precision; sp double precision;
 kept double precision[]; banded double precision[];
begin
 if coalesce(cardinality(v),0)=0 then return array[]::double precision[]; end if;
 q1:=public.market_array_quantile(v,.25);
 med:=public.market_array_quantile(v,.5);
 q3:=public.market_array_quantile(v,.75);
 sp:=greatest(1.5*(q3-q1),.3*med);
 select coalesce(array_agg(x order by ord),array[]::double precision[]) into kept
 from unnest(v) with ordinality t(x,ord) where x>=q1-sp and x<=q3+sp;
 if cardinality(kept)<3 then return kept; end if;
 med:=public.market_array_quantile(kept,.5);
 if not (med>0) then return kept; end if;
 select coalesce(array_agg(x order by ord),array[]::double precision[]) into banded
 from unnest(kept) with ordinality t(x,ord) where x<=4*med and x>=med/4;
 if cardinality(banded)>0 then return banded; end if;
 return kept;
end
$function$;

create or replace function public.market_cluster_center(p double precision[])
returns double precision language plpgsql immutable
set search_path to 'public','pg_temp'
as $function$
declare
 v double precision[];
 i integer; st integer:=1; n integer;
 best_st integer:=1; best_n integer:=0;
begin
 select array_agg(x order by x) into v from unnest(p) x;
 n:=coalesce(cardinality(v),0);
 if n=0 then return null; end if;
 for i in 2..n+1 loop
   if i=n+1 then
     if i-st>best_n then best_st:=st; best_n:=i-st; end if;
   elsif v[i]/v[i-1]>=4 then
     if i-st>best_n then best_st:=st; best_n:=i-st; end if;
     st:=i;
   end if;
 end loop;
 return public.market_array_quantile(v[best_st:best_st+best_n-1],.5);
end
$function$;

create or replace function public.market_item_family(p_item text)
returns text language sql immutable
set search_path to 'public','pg_temp'
as $function$
 select case
 when p_item in ('egg','brown egg','blue egg') then '* egg'
 when p_item in ('big dripleaf','small dripleaf') then '* dripleaf'
 when p_item ~ '^(light blue|light gray|white|orange|magenta|yellow|lime|pink|gray|cyan|purple|blue|brown|green|red|black) (wool|concrete|concrete powder|terracotta|carpet|stained glass|stained glass pane|candle|bed|banner|dye|glazed terracotta|shulker box)$'
   then '* ' || substring(p_item from '^(?:light blue|light gray|white|orange|magenta|yellow|lime|pink|gray|cyan|purple|blue|brown|green|red|black) (.+)$')
 when p_item ~ '^(pale oak|dark oak|oak|spruce|birch|jungle|acacia|mangrove|cherry|bamboo) (log|wood|planks|leaves|sapling|slab|stairs|fence|door|button|pressure plate)$'
   then '* ' || substring(p_item from '^(?:pale oak|dark oak|oak|spruce|birch|jungle|acacia|mangrove|cherry|bamboo) (.+)$')
 else null end
$function$;

create or replace function public.market_filter_rates(
 p_side text,
 p_values double precision[],
 p_other double precision[] default null,
 p_barter double precision[] default null,
 p_family double precision[] default null,
 p_craft double precision[] default null
) returns double precision[]
language plpgsql immutable
set search_path to 'public','pg_temp'
as $function$
declare
 v double precision[];
 n integer;
 i integer; j integer; k integer; st integer;
 starts integer[] := array[]::integer[];
 ends integer[] := array[]::integer[];
 nc integer := 0;
 scores double precision[] := array[]::double precision[];
 refs double precision[];
 src integer;
 w double precision;
 ref double precision;
 d double precision;
 best_d double precision;
 nearest integer;
 hits integer;
 cm double precision;
 best integer;
 largest integer;
 chosen double precision[];
 existing double precision[];
 extreme boolean := true;
 ref_count integer := 0;
 center_value double precision;
begin
 select array_agg(x order by x) into v from unnest(p_values) x where x>0 and x<'Infinity'::double precision;
 n:=coalesce(cardinality(v),0);
 if n=0 then return array[]::double precision[]; end if;

 if n=1 then
   for src in 1..3 loop
     refs:=case src when 1 then p_other when 2 then p_barter else p_craft end;
     if coalesce(cardinality(refs),0)>0 then
       center_value:=public.market_cluster_center(refs);
       ref_count:=ref_count+cardinality(refs);
       if v[1]/center_value<32 then extreme:=false; end if;
     end if;
   end loop;
   if ref_count>=2 and extreme then return array[]::double precision[]; end if;
   return v;
 end if;

 st:=1;
 for i in 2..n+1 loop
   if i=n+1 then
      starts:=array_append(starts,st); ends:=array_append(ends,n);
   elsif v[i]/v[i-1]>=4 then
      starts:=array_append(starts,st); ends:=array_append(ends,i-1); st:=i;
   end if;
 end loop;
 nc:=cardinality(starts);
 if nc=1 then return public.market_legacy_filter(v); end if;

 if v[n]/v[1]<8 then
   existing:=public.market_legacy_filter(v);
   if cardinality(existing)>=n/2.0 then return existing; end if;
 end if;

 for k in 1..nc loop
   scores:=array_append(scores,(ends[k]-starts[k]+1)::double precision);
 end loop;

 for src in 1..4 loop
   refs:=case src when 1 then p_other when 2 then p_barter when 3 then p_family else p_craft end;
   if coalesce(cardinality(refs),0)=0 then continue; end if;
   w:=case src
      when 1 then case when cardinality(refs)>=2 then 2.0 else 1.0 end
      when 2 then case when cardinality(refs)>=2 then 1.5 else .75 end
      when 3 then .75
      else 2.0 end;
   for k in 1..nc loop
     hits:=0;
     cm:=public.market_array_quantile(v[starts[k]:ends[k]],.5);
     foreach ref in array refs loop
       nearest:=1;
       best_d:='Infinity'::double precision;
       for j in 1..nc loop
         if v[starts[j]]<=ref and ref<=v[ends[j]] then d:=0;
         else d:=least(abs(ln(ref/v[starts[j]])),abs(ln(ref/v[ends[j]])));
         end if;
         if d<best_d then best_d:=d; nearest:=j; end if;
       end loop;
       if nearest=k and best_d<=ln(4::double precision) then
         if src=1 and p_side='buy' and cm>ref*3 then continue; end if;
         if src=1 and p_side='sell' and cm<ref/4 then continue; end if;
         hits:=hits+1;
       end if;
     end loop;
     scores[k]:=scores[k]+w*hits/cardinality(refs);
   end loop;
 end loop;

 best:=1; largest:=1;
 for k in 2..nc loop
   if scores[k]>scores[best]+0.000000001
      or (abs(scores[k]-scores[best])<=0.000000001 and (ends[k]-starts[k])>(ends[best]-starts[best])) then
      best:=k;
   end if;
   if (ends[k]-starts[k])>(ends[largest]-starts[largest]) then largest:=k; end if;
 end loop;

 if (ends[largest]-starts[largest]+1)>n/2.0
    and (ends[largest]-starts[largest]+1)>=3
    and best<>largest then
   if (ends[largest]-starts[largest]+1)>=2*(ends[best]-starts[best]+1)
      or scores[best]<scores[largest]+1 then
      best:=largest;
   end if;
 end if;

 chosen:=v[starts[best]:ends[best]];
 if cardinality(chosen)>=3 and chosen[cardinality(chosen)]/chosen[1]>4 then
   return public.market_legacy_filter(chosen);
 end if;
 return chosen;
end
$function$;

create or replace function public.market_now(include_unknown boolean default false)
 returns table(item text, side text, median numeric, low numeric, high numeric, n integer, outliers integer)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
 with active as materialized (
   select 's'::text as src, l.id, s.id::text as sid,
          l.sell_item, l.sell_amount, l.sell_unit, l.want_item, l.want_amount, l.want_unit,
          l.notes, l.group_name, l.bundle_contents, l.updated_at
   from listings l
   join shops s on s.id=l.shop_id
   join profiles p on p.id=s.owner_id
   where l.in_stock and not l.timed_out and not s.timed_out and not s.archived and s.is_open and not p.timed_out
     and l.sell_item !~* '\ybundle\y' and l.want_item !~* '\ybundle\y'
     and (l.enchants is null or btrim(l.enchants)='')
     and l.sell_amount>0 and l.want_amount>0
     and unit_mult(l.sell_unit)>0 and unit_mult(l.want_unit)>0
   union all
   select 'u'::text, u.id, ('chest:' || u.x::text || ':' || u.y::text || ':' || u.z::text),
          u.sell_item,u.sell_amount,u.sell_unit,u.want_item,u.want_amount,u.want_unit,
          u.notes,null::text,null::jsonb,u.updated_at
   from unknown_listings u
   where include_unknown and coalesce(u.in_stock,true)
     and u.sell_item !~* '\ybundle\y' and u.want_item !~* '\ybundle\y'
     and (u.enchants is null or btrim(u.enchants)='')
     and u.sell_amount>0 and u.want_amount>0
     and unit_mult(u.sell_unit)>0 and unit_mult(u.want_unit)>0
 ),
 direct_raw as materialized (
   select a.src,a.id,a.sid,a.updated_at,
          public.market_item_variant(t.item,t.other,a.notes,a.group_name,a.bundle_contents) as item,
          t.side,t.rate::double precision as rate
   from active a
   cross join lateral (
     select a.sell_item as item,a.want_item as other,'sell'::text as side,
            (a.want_amount*unit_mult(a.want_unit)*c.diamonds)/(a.sell_amount*unit_mult(a.sell_unit)) as rate
     from market_currency c
     where c.item=a.want_item and not exists(select 1 from market_currency mc where mc.item=a.sell_item)
     union all
     select a.want_item,a.sell_item,'buy'::text,
            (a.sell_amount*unit_mult(a.sell_unit)*c.diamonds)/(a.want_amount*unit_mult(a.want_unit))
     from market_currency c
     where c.item=a.sell_item and not exists(select 1 from market_currency mc where mc.item=a.want_item)
   ) t
   where t.rate is not null and t.rate>0 and t.rate<'Infinity'::numeric
 ),
 direct as (
   select d.item,d.side,d.sid,d.rate from direct_raw d where d.src='s'
   union all
   select z.item,z.side,z.sid,z.rate from (
     select distinct on (d.sid,d.item,d.side) d.item,d.side,d.sid,d.rate
     from direct_raw d where d.src='u'
     order by d.sid,d.item,d.side,d.updated_at desc nulls last,d.id desc
   ) z
 ),
 per_shop as (
   select d.item,d.side,d.sid,percentile_cont(.5) within group(order by d.rate) as rate
   from direct d group by d.item,d.side,d.sid
 ),
 groups as materialized (
   select p.item,p.side,array_agg(p.rate order by p.rate) as vals
   from per_shop p group by p.item,p.side
 ),
 combined as materialized (
   select g.item,array_agg(x.rate order by x.rate) as vals
   from groups g cross join lateral unnest(g.vals) x(rate)
   group by g.item
 ),
 currency_prices as materialized (
   select c.item,public.market_cluster_center(c.vals) as price
   from combined c where c.item in ('iron ingot','emerald','essence','gold ingot')
   union all
   select 'diamond block',9::double precision
 ),
 barter_raw as (
   select a.sid,a.src,
          public.market_item_variant(t.item,t.other,a.notes,a.group_name,a.bundle_contents) as item,
          t.other,t.rate
   from active a
   cross join lateral (
     select a.sell_item as item,a.want_item as other,
            ((a.want_amount*unit_mult(a.want_unit))::double precision /
             (a.sell_amount*unit_mult(a.sell_unit))::double precision)*cp.price as rate
     from currency_prices cp where cp.item=a.want_item
     union all
     select a.want_item,a.sell_item,
            ((a.sell_amount*unit_mult(a.sell_unit))::double precision /
             (a.want_amount*unit_mult(a.want_unit))::double precision)*cp.price
     from currency_prices cp where cp.item=a.sell_item
   ) t
   where not exists(select 1 from market_currency mc where mc.item in (a.sell_item,a.want_item))
     and a.sell_item<>a.want_item
     and t.rate>0 and t.rate<'Infinity'::double precision
 ),
 barter as materialized (
   select b.item,array_agg(b.rate order by b.rate) as vals
   from (select distinct src,sid,item,other,rate from barter_raw) b
   group by b.item
 ),
 family_items as materialized (
   select c.item,public.market_item_family(c.item) as family,
          public.market_cluster_center(c.vals) as price,
          c.vals
   from combined c
   where public.market_item_family(c.item) is not null
 ),
 family_valid as materialized (
   select f.item,f.family,f.price
   from family_items f
   where (
     select count(*) from (
       select z.val,lag(z.val) over(order by z.val) prev
       from unnest(f.vals) z(val)
     ) gaps where gaps.prev is not null and gaps.val/gaps.prev>=4
   )=0
   or (
     with numbered as (
       select z.val,z.ord,
              sum(case when z.prev is not null and z.val/z.prev>=4 then 1 else 0 end)
                over(order by z.ord) as cluster
       from (
         select x.val,x.ord,lag(x.val) over(order by x.ord) prev
         from unnest(f.vals) with ordinality x(val,ord)
       ) z
     ), counts as (
       select cluster,count(*) cnt from numbered group by cluster
     )
     select max(cnt)>=2 and count(*) filter(where cnt=(select max(c2.cnt) from counts c2))=1
     from counts
   )
 ),
 craft_map(item,src,factor) as (
   values ('paper','sugar cane',1.0::double precision),('sugar','sugar cane',1.0::double precision),('book','sugar cane',3.0::double precision),('stick','oak log',0.125::double precision),('stick','spruce log',0.125::double precision),('stick','birch log',0.125::double precision),('stick','jungle log',0.125::double precision),('stick','acacia log',0.125::double precision),('stick','dark oak log',0.125::double precision)
 ),
 craft as materialized (
   select m.item,array_agg(public.market_cluster_center(c.vals)*m.factor order by m.src) as vals
   from craft_map m join combined c on c.item=m.src
   where cardinality(c.vals)>=2
   group by m.item
 ),
 family_refs as materialized (
   select f.item,array_agg(o.price order by o.price) as vals
   from family_items f
   join family_valid o on o.family=f.family and o.item<>f.item
   group by f.item
 ),
 filtered as materialized (
   select g.item,g.side,cardinality(g.vals) as total,
          public.market_filter_rates(g.side,g.vals,o.vals,b.vals,fr.vals,cr.vals) as kept
   from groups g
   left join groups o on o.item=g.item and o.side<>g.side
   left join barter b on b.item=g.item
   left join craft cr on cr.item=g.item
   left join family_refs fr on fr.item=g.item
 )
 select f.item,f.side,
        public.market_array_quantile(f.kept,.5)::numeric,
        f.kept[1]::numeric,
        f.kept[cardinality(f.kept)]::numeric,
        cardinality(f.kept)::integer,
        (f.total-cardinality(f.kept))::integer
 from filtered f
 where cardinality(f.kept)>0;
$function$;

revoke all on function public.market_now(boolean) from public;
grant execute on function public.market_now(boolean) to anon, authenticated, service_role;

revoke all on function public.market_item_variant(text,text,text,text,jsonb) from public,anon,authenticated;
revoke all on function public.market_array_quantile(double precision[],double precision) from public,anon,authenticated;
revoke all on function public.market_legacy_filter(double precision[]) from public,anon,authenticated;
revoke all on function public.market_cluster_center(double precision[]) from public,anon,authenticated;
revoke all on function public.market_item_family(text) from public,anon,authenticated;
revoke all on function public.market_filter_rates(text,double precision[],double precision[],double precision[],double precision[],double precision[]) from public,anon,authenticated;

with current_market as materialized (
 select * from public.market_now(true)
), removed as (
 delete from public.market_history h
 where h.day=current_date
   and not exists(select 1 from current_market m where m.item=h.item and m.side=h.side)
 returning h.item
)
insert into public.market_history(day,item,side,median,low,high,n)
select current_date,m.item,m.side,m.median,m.low,m.high,m.n from current_market m
on conflict(day,item,side) do update
set median=excluded.median,low=excluded.low,high=excluded.high,n=excluded.n,updated_at=now();
