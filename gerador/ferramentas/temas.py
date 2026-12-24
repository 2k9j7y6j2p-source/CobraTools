"""Tabela escolhida à mão: temas, estruturas e papéis do gerador. Melhores opções primeiro.
P(c, frente, lado, w, pilha, passo): frente = giro com a face para +y; lado = giro com a face para +x; w = comprimento."""

def P(c, frente=4, lado=2, w=1, pilha=1, passo=None):
    d = dict(c=c, frente=frente, lado=lado, w=w, pilha=pilha)
    if pilha > 1: d['passo'] = passo or 1
    return d
def B(n): return P('bc_block_1*%d' % n, 0, 2, 1, 4)                        # parede lisa colorida (4 blocos)
def D(c, frente=4, lado=2, w=1, alt=1): return dict(c=c, frente=frente, lado=lado, w=w, alt=alt)
def DB(n): return D('bc_block_1*%d' % n, 0, 2)                             # meia-parede de um bloco
def J(c, modo, z=0, w=1, frente=4, lado=2): return dict(c=c, modo=modo, z=z, w=w, frente=frente, lado=lado)
def T(c, cor): return dict(c=c, passo=0.5, cor=cor)

TIJOLO = P('FT_city_oosoo_celine_mbrique', 2, 4, 2)
PEDRA = P('hween_c19_stonewall', 4, 2, 2)
PEDRA_TOCHA = P('murop_h17_wall2', 4, 2, 2)
ARDOSIA = P('hygge_c25_wall2', 2, 0, 2)
TIJ_ESCURO = P('habbox_hotel_fbnncls_mur1')
TIJ_CLARO = P('Habblet_Finesse_82')
LADRILHO = P('gracie_24_wall_01')
MARMORE = P('concrio_23_wall_01')
LODGE = P('lodge_brickwall', 4, 2, 2)
TIJ_BRANCO = P('habbox_linette_mur_briques', 4, 2, 2)
CARTIER = P('cartierparedealta')
CONCRETO = P('Habblet_haaziq_135', 4, 2, 2)
ANTIGA = P('hween_c25_oldwall', 0, 2, 2)
OURO = P('goldenwall', 2, 0, 2)
BAMBU = P('jungle_c16_wall', 2, 0, 2)
CASTELO = P('Bletween26_44', 4, 2, 2)
NEVADA = P('xmas_c17_wall', 0, 2, 2)
FACH_AMARELA = P('br_c25_building', 2, 0, 2)
FACH_LARANJA = P('br_c25_building2', 2, 0, 2)
FACH_AZUL = P('br_c25_building3', 2, 0, 2)

VIDRO = J('suncity_c19_glasswall', 'vao', 0, 2)
MR06 = J('Habblet_MR_06', 'frente', 1)
JBR = J('br_c25_janelabrasileira', 'frente', 1)
HPW = J('hp_window', 'vao')
VITRAL = J('Bletween26_37', 'vao', 0, 3)
GOTICA = J('hween_c22_gothicwindow', 'vao', 0, 2, 2, 0)
JNATAL = J('xmas_c17_bigwindows1', 'vao', 0, 2, 0, 2)
PORTA_BR = J('br_c25_portabrasileira', 'frente')
PORTA_ESC = J('door_neat_02', 'frente')
PORTAO = J('asth_wooddoor1', 'vao', 0, 3)
PVIDRO = J('val14_gate', 'vao', 0, 2, 0, 2)
PCASTELO = J('hween13_castledoor', 'vao', 0, 2, 2, 0)
PGREGA = J('greek_gate_realm', 'vao', 0, 2, 0, 6)
ARCO = J('Bletween26_45', 'vao', 0, 3)

VERMELHO = T('cutiezor_roof_recolor_2', 'vermelho'); BARRO = T('br_c25_telhabaixa', 'barro'); MARROM = T('nify_toit_marron_chalet', 'marrom')
PRETO = T('nify_toit_noir_chalet', 'preto'); ROXO = T('nify_toit_violet_chalet', 'roxo'); BRANCO = T('hcity_toitbavarois2', 'branco')
ROSA = T('xmas_pink_roof', 'rosa'); PALHA = T('Atlanta_Japandi_Roof_2', 'palha'); TELHADINHO = T('BW_BrownRoof', 'marrom-escuro')

G_VIDRO = D('Habblet_haaziq_05', 4, 2, 2); G_METAL = D('ShokinhoLaint_cerca_metal'); G_VITORIANA = D('Timeturnerbalustrade'); G_MADEIRA = D('homify_23_railing_01')

GRAMA = 'kasja_g2_grass Habblet_green25_24'

# (nome, sinônimos, paredes, divisória, pisos, telhados, torre, janela, porta, guarda, degrau, pilar, papéis)
TEMAS = {
 'moderno': dict(nome='Moderno', sinonimos='contemporâneo clean minimalista atual urbano apartamento loft-branco',
  paredes=[MARMORE, CONCRETO, LADRILHO, B(14), B(13)], divisoria=DB(14),
  piso=dict(padrao='belmondfolasade_woodenfloor homify_23_floor_01', quarto='belmondfolasade_woodenfloor hc16_7', cozinha='gracie_24_floor_01_01', banheiro='bathroom_floortile1 gracie_24_floor_01_01', externo='suelo_concreto bathspa_23_floor_01', caminho='suelo_concreto', grama=GRAMA),
  telhado=[PRETO, MARROM], torre=None, janela=MR06, porta=PVIDRO, guarda=G_VIDRO, degrau='bc_block_1*14', pilar='concrio_23_wall_01',
  papeis=dict(cama='sleepy_24_bed_01', criado='gracie_24_side_table_01_01', guardaRoupa='sleepy_24_modular_storage_01 cartiergrespelhado', tapeteG='gracie_24_rug_04_01 js_exe_rug', tapeteP='usva_rug',
   sofa='gracie_24_sofa_01 hc26_5 js_exe_sofa', poltrona='mivi_23_living_chair_01 simsek_22_chair_01_01', mesaCentro='sleepy_24_coffee_table_01 flexy_23_table_01 simsek_22_coffee_table_01', tv='gracie_24_tv_01', rack='gracie_24_tv_table_01', estante='kahan_25_bookshelf_01',
   mesaJantar='Habblet_haaziq_213 concrio_23_table_01', cadeira='simsek_22_chair_02_01 habbox_chairs_vennuz Habblet_haaziq_89', balcao='gracie_24_counter_01 flexy_23_counter_01', pia='gracie_24_sink_01', fogao='gracie_24_kitchen_range_01', geladeira='gracie_24_fridge_01 Hellsinore_Sierra_37', armarioCozinha='gracie_24_cabinet_01 gracie_24_cabinet_01_01', banqueta='sheji_barchair',
   escrivaninha='gracie_24_desk_01', computador='gracie_24_pc_01 uni_laptop', cadeiraEscritorio='gracie_24_desk_chair_01', planta='concrio_23_plant_02_01 concrio_23_plant_05_01', plantaG='banyo_22_plant_01 kitchen_kit_22_plant_03_01', churrasqueira='concrio_23_bbq_01', espreguicadeira='Hellsinore_Sierra_24', carro='habblet_sportcar_01 habblet_sportcar_02')),

 'luxo': dict(nome='Luxo', sinonimos='luxuoso rico mansão chique elegante milionário glamour nobre dourado',
  paredes=[CARTIER, MARMORE, OURO], divisoria=D('cartierblocomarmore'),
  piso=dict(padrao='belmondfolasade_floor Habblet_persia_23', quarto='belmondfolasade_floor', cozinha='gracie_24_floor_01_01', banheiro='bathroom_floortile1', externo='bathspa_23_floor_01', caminho='bathspa_23_floor_01', grama=GRAMA),
  telhado=[PRETO, BARRO], torre=None, janela=MR06, porta=PVIDRO, guarda=G_VITORIANA, degrau='bc_block_1*14', pilar='Habblet_haaziq_146',
  papeis=dict(cama='belmondfolasade_doublebed2', criado='gracie_24_side_table_01_01', luzMesa='Isa_thegala_velas_01', abajur='Bellarose_Chase_candelabro', guardaRoupa='cartiergraberto cartiergrespelhado cartiergr', tapeteG='belmondfolasade_rug1', sofa='xmas11_luxsofa1 js_bling11_sofa js_exe_sofa', poltrona='belmondfolasade_armchair belmondblaira_roundarmchair',
   mesaCentro='Habblet_haaziq_228 hc26_3', mesaJantar='Habblet_haaziq_213', cadeira='belmondfolasade_chair', balcao='gracie_24_counter_01 Habblet_loveadv_06', estatua='Bellarose_Chase_estatua2 TimeturnerOrnamentAngels', trono='hc22_1', planta='belmondfolasade_flowers', plantaG='belmondfolasade_vase banyo_22_plant_01', flor='belmondfolasade_flowers belmondfolasade_ornatevase',
   espreguicadeira='belmondfolasade_sunlounge', guardaSol='belmondfolasade_parasol', instrumento='grand_piano*5', vitrine='Habblet_carter_07', bebida='belmondfolasade_sirdavis Habblet_haaziq_14', fonte='suncity_r19_glassfountain', carro='MB_slr MB_g63')),

 'rustico': dict(nome='Rústico', sinonimos='cabana fazenda campo madeira chalé sítio roça rancho celeiro',
  paredes=[LODGE, TIJOLO, B(6)], divisoria=DB(6),
  piso=dict(padrao='belmondfolasade_woodenfloor hc16_7', quarto='belmondfolasade_woodenfloor', cozinha='hygge_c25_floor1', banheiro='hygge_c25_floor1', externo='br_c25_stonefloor', caminho='br_c25_stonefloor hween_c21_stonefloor', grama=GRAMA),
  telhado=[MARROM, BARRO], torre=None, janela=MR06, porta=PORTA_ESC, guarda=G_MADEIRA, degrau='bc_block_1*6', pilar='Bletween26_36',
  evita='tv rack computador jogo', papeis=dict(cadeiraEscritorio='cstm_modern_chair01', camaSolteiro='lodge_dark_bed', escrivaninha='lodge_dark_desk', cama='lodge_dark_doublebed', criado='lodge_dark_endtable', abajur='lodge_dark_lamp', guardaRoupa='lodge_dark_bookcase', tapeteG='habbox_couture_grand_tapis', sofa='lodge_dark_bench Habblet_MR_14', poltrona='hvirt_h17_silla4', mesaCentro='alaska_arosa_table2', estante='lodge_dark_bookcase', lareira='lodge_dark_fireplace', mesaJantar='lodge_dark_diningtable lizzy_table_01', cadeira='cstm_modern_chair01', balcao='drinky_23_counter_01 concrio_23_counter_01',
   banqueta='hygge_c25_barstool Diofante_BancoII', barril='origins_c25_cabin_barrel fantasy_c22_barrel', bancoExterno='betty_24_bench_01 country_log', poste='wildwest_light', planta='babyboo_23_plant_02_01')),

 'gotico': dict(nome='Gótico', sinonimos='vampiro sombrio halloween assombrado dark terror trevas mansão-assombrada',
  paredes=[ARDOSIA, PEDRA, ANTIGA, CASTELO], divisoria=D('hween_c22_gothicblock', 0, 2),
  piso=dict(padrao='hween_c22_marblefloor val12_marble2', quarto='hween_c22_marblefloor', cozinha='suelo_marmol', banheiro='suelo_marmol', externo='hween_c15_pavement', caminho='hween_c15_pavement hween_c21_stonefloor', grama='val13_grass'),
  telhado=[PRETO, ROXO], torre=None, janela=GOTICA, porta=PCASTELO, guarda=D('gothrailing', 0, 2, 2), degrau='bc_block_1*18', pilar='Bletween26_38',
  evita='tv rack computador caixaSom esporte carro espreguicadeira guardaSol vitrine jogo churrasqueira', papeis=dict(cadeiraEscritorio='hween_c22_gothicchair', mesaCentro='lodge_dark_endtable', camaSolteiro='lodge_dark_bed', guardaRoupa='lodge_dark_bookcase', escrivaninha='lodge_dark_desk', sofa='hween_c22_gothicsofa', cama='hween_c22_gothicbed', criado='lodge_dark_endtable', abajur='hween_c22_gothiclamp gothiccandelabra', luzMesa='hween_c22_darkcandles hween_c26_gothcandle candelabroprata_gotico', tapeteP='hween_c22_gothicrug', tapeteG='hween_c22_gothicrug', estante='hween_c22_gothicbookshelf', mesaJantar='hween_c22_gothictable', cadeira='hween_c22_gothicchair gothic_stool*4', poltrona='gothic_chair*4', trono='gothic_chair*4 gothic_chair*3', estandarte='hween_c22_gothicbanner', estatua='hween_c22_gothicstatue hween_c15_angel BW_GargoyleStatue', louca='hween_c22_gothicteaset',
   arvore='hween_c15_tree yufex_StrangerThings_tree hween_c20_crookedtree', instrumento='hween_r16_grandpiano', altar='olympus_c25_hadesalter', caldeirao='hween_c19_bewitchedcauldron', livros='hween_c22_bookofdead', poste='Stark_antiquity_16')),

 'medieval': dict(nome='Medieval', sinonimos='castelo rei rainha reino cavaleiro fortaleza realeza viking masmorra',
  paredes=[PEDRA, PEDRA_TOCHA, ARDOSIA, CASTELO], divisoria=D('Mut_bloque_piedra1'),
  piso=dict(padrao='leheart_hogwartspiso2 leheart_hogwartspiso6 xmas12_floortile', quarto='belmondfolasade_woodenfloor', cozinha='hygge_c25_floor1', banheiro='hygge_c25_floor1', externo='suelo1_castillo1', caminho='suelo1_castillo1', grama=GRAMA),
  telhado=[VERMELHO, MARROM], torre=dict(c='Atlanta_Fantasy_Roof_1', w=4, d=4), janela=VITRAL, porta=PORTAO, guarda=D('Mut_bloque_piedra1'), degrau='bc_block_1*19', pilar='Bletween26_42',
  evita='tv rack computador caixaSom esporte carro espreguicadeira guardaSol vitrine jogo churrasqueira', papeis=dict(cadeiraEscritorio='gothic_stool*3', mesaCentro='lodge_dark_endtable', camaSolteiro='lodge_dark_bed', guardaRoupa='lodge_dark_bookcase', escrivaninha='lodge_dark_desk', estante='lodge_dark_bookcase', sofa='lodge_dark_bench', cama='lodge_dark_doublebed', criado='lodge_dark_endtable', abajur='gothiccandelabra', luzMesa='candelabroprata_gotico hween_c26_gothcandle', tapeteG='carpet_valentine', tapeteP='habbox_couture_tapis_rouge', lareira='xmas12_fireplace lodge_dark_fireplace', mesaJantar='lodge_dark_diningtable', cadeira='gothic_stool*3', poltrona='gothic_chair*3', trono='ads_bej_chair hc22_1 BW_HeadmasterChair', tocha='VanTassel_antorcha_Castelo bw_walltorch xmas12_torch_floor', estandarte='Mut_Castle_Banderola yufex_gameofthrones_sancak', estatua='hogwartsknight cstm_j21_golden_lion', armadura='Armadura co_rinn_as4 wonderland_c25_armadura',
   bau='pirate_chest1 yufex_gameofthrones_ymrtsn', barril='fantasy_c22_barrel Yvess5_Western_Baril', fonte='country_well', poste='leheart_hogwartsposte1')),

 'pirata': dict(nome='Pirata', sinonimos='navio barco corsário tesouro taverna marujo mar caribe',
  paredes=[B(6), LODGE, PEDRA], divisoria=D('origins_c24_pirate_div', 2, 4, 2),
  piso=dict(padrao='belmondfolasade_woodenfloor vikings_floor hween09_floor', quarto='belmondfolasade_woodenfloor', cozinha='hygge_c25_floor1', banheiro='hygge_c25_floor1', externo='seaside_c26_sand', caminho='seaside_c26_sand', grama=GRAMA),
  telhado=[MARROM, PALHA], torre=None, janela=MR06, porta=PORTA_ESC, guarda=D('origins_c24_pirate_div', 2, 4, 2), degrau='bc_block_1*6', pilar='Bletween26_36',
  evita='tv rack computador caixaSom esporte carro vitrine jogo churrasqueira', papeis=dict(cadeiraEscritorio='origins_c24_pirate_chair', poltrona='cstm_modern_chair01', mesaCentro='lodge_dark_endtable', guardaRoupa='lodge_dark_bookcase', escrivaninha='lodge_dark_desk', sofa='origins_c24_pirate_bench lodge_dark_bench', cama='lodge_dark_doublebed', camaSolteiro='origins_c24_pirate_bed_one origins_c24_pirate_bed_two', criado='origins_c24_pirate_table_small', abajur='origins_c24_pirate_lamp', luzMesa='origins_c24_pirate_candle', estante='lodge_dark_bookcase', mesaJantar='origins_c24_pirate_table', cadeira='origins_c24_pirate_chair', balcao='origins_c24_pirate_bartable', banqueta='origins_c24_pirate_stool origins_c24_pirate_chair', barril='origins_c25_cabin_keg origins_c25_cabin_barrel origins_c24_pirate_bar', bau='coralking_c18_treasureches2 pirate_chest1 coralking_r18_goldenchest2', bebida='origins_c24_pirate_bar origins_c25_cabin_keg', bancoExterno='origins_c24_pirate_bench', brinquedo='origins_c24_pirate_bunny', armadura='pirate_swordrack', estatua='coralking_c18_anchor', arvore='seasidehabblet_34 vwave_c21_palm')),

 'praia': dict(nome='Praia', sinonimos='praiano litoral verão tropical havaí quiosque beira-mar surf ilha',
  paredes=[B(14), B(12), BAMBU], divisoria=D('cstm_luanda23_blue_fence'),
  piso=dict(padrao='belmondfolasade_woodenfloor homify_23_floor_01', quarto='belmondfolasade_woodenfloor', cozinha='gracie_24_floor_01_01', banheiro='bathroom_floortile1', externo='seaside_c26_sand', caminho='seaside_c26_sand', grama=GRAMA),
  telhado=[PALHA, BARRO], torre=None, janela=MR06, porta=PORTA_BR, guarda=D('cstm_luanda23_blue_fence'), degrau='bc_block_1*14', pilar='Bletween26_36',
  papeis=dict(cama='sleepy_24_bed_01', sofa='Habblet_MR_14', poltrona='seasidehabblet_33', mesaJantar='xmas14_table', cadeira='xmas14_chair', balcao='Yvess5_Pool_Bar tiki_bardesk', banqueta='seasidehabblet_25 tiki_bench', tocha='tiki_torch', planta='Planta_Banano_Cheapy4', plantaG='vwave_c21_palm', arvore='seasidehabblet_34 vwave_c21_palm', arbusto='seasidehabblet_06', espreguicadeira='seasidehabblet_33 Transat_Recep bobbassa_swd_yellowbeachseat', guardaSol='styx_plage_parasol hbt_summerparasol tiki_parasol habbox_finley_parasol', bebida='styx_plage_cocktail', esporte='surff01_blever falque_ete1 Hellsinore_Esportes_05', brinquedo='seaside_c26_sandcastle seasidehabblet_32 seasidehabblet_37', estatua='tiki_statue')),

 'brasileiro': dict(nome='Brasileiro', sinonimos='brasil favela colonial boteco nordeste junina carnaval casinha interior mineiro',
  paredes=[B(2), B(12), B(3), TIJOLO], divisoria=D('habbox_hotel_fbnncls_mur2'),
  piso=dict(padrao='bobbassa_swd_dottedfloor belmondfolasade_woodenfloor', quarto='belmondfolasade_woodenfloor', cozinha='bobbassa_swd_dottedfloor', banheiro='bathroom_floortile1', externo='br_c25_ptfloor', caminho='br_c25_ptfloor br_c25_stonefloor br_c25_wavymosaicfloor', grama=GRAMA),
  telhado=[BARRO, VERMELHO], torre=None, janela=JBR, porta=PORTA_BR, guarda=G_METAL, degrau='bc_block_1*2', pilar='bc_block_1*14',
  papeis=dict(sofa='Habblet_MR_14', poltrona='aconchego_nordestino_hammock', mesaJantar='bobbassa_swd_plastictable lizzy_table_01', cadeira='bobbassa_swd_yellowchair bobbassa_swd_whitechair bobbassa_swd_redchair', banqueta='Diofante_BancoII', balcao='bobbassa_swd_smoothbarrier', churrasqueira='bobbassa_swd_redgrill alp_piknik_mangal', bebida='bobbassa_swd_redstockbeer bobbassa_swd_yellowstockbeer', comida='br_c25_comidasbr br_c25_sweetfood br_c25_fruitstore', planta='br_c25_vasogrande', plantaG='Planta_Banano_Cheapy4', arbusto='br_c25_arbusto', arvore='br_c25_cocoatree Planta_Banano_Cheapy4', poste='br_c25_lamppost', bancoExterno='br_c25_stonebench', instrumento='studio_guitar Tambor_1', caixaSom='TeAmoRockDoido_Caixa', carro='br_c25_bikes', espreguicadeira='bobbassa_swd_yellowbeachseat')),

 'natal': dict(nome='Natal', sinonimos='natalino noel inverno neve papai-noel xmas presente',
  paredes=[LODGE, NEVADA, B(5), TIJOLO], divisoria=DB(5),
  piso=dict(padrao='belmondfolasade_woodenfloor hc16_7', quarto='belmondfolasade_woodenfloor', cozinha='suelo_marmol', banheiro='bathroom_floortile1', externo='xmas_c17_cobbleroad', caminho='xmas_c17_cobbleroad', grama='xmas_c17_snowygrass'),
  telhado=[VERMELHO, MARROM], torre=None, janela=MR06, porta=PORTA_ESC, guarda=D('xmas_c17_fence', 0, 2, 2), degrau='bc_block_1*5', pilar='xmas_c17_pillar',
  papeis=dict(cadeiraEscritorio='cstm_modern_chair01', cadeira='cstm_modern_chair01', camaSolteiro='lodge_dark_bed', guardaRoupa='lodge_dark_bookcase', escrivaninha='lodge_dark_desk', cama='lodge_dark_doublebed', sofa='lodge_dark_bench Habblet_MR_14', poltrona='hvirt_h17_silla4 runway_bigchr_2', lareira='lodge_dark_fireplace xmas12_fireplace', arvore='Chase_ArvoreNatalina_arvoreM xmas_c25_snowytree xmas_c17_tree', plantaG='Chase_ArvoreNatalina_arvoreM small_xmastree', planta='small_xmastree xmas_plant_small_cactus', arbusto='small_xmastree', brinquedo='tn_christmas_cadeau kasja_c_present1 Habblet_natal26_01 tn_christmas_cadeau3', estante='lodge_dark_bookcase', poste='xmas_c17_lamp', bancoExterno='xmas_c17_bench', estatua='xmas_c18_snowman hlive_r24_shtrdl_xmasdeer', bebida='xmas_drinks', comida='Habblet_natal26_44')),

 'oriental': dict(nome='Oriental', sinonimos='japonês chinês asiático zen samurai dojo templo onsen coreano',
  paredes=[B(1), BAMBU, ARDOSIA], divisoria=D('sheji_divider2', 0, 2, 2),
  piso=dict(padrao='belmondfolasade_woodenfloor hc16_7', quarto='belmondfolasade_woodenfloor', cozinha='hween_c21_stonefloor', banheiro='bathroom_floortile1', externo='hween_c21_stonefloor', caminho='hween_c21_stonefloor', grama=GRAMA),
  telhado=[PRETO, VERMELHO, PALHA], torre=None, janela=MR06, porta=PORTAO, guarda=D('sheji_singledivider', 0, 2), degrau='bc_block_1*6', pilar='asth_pilar2',
  papeis=dict(cama='hfdiy_Draftbed_Azzicat', criado='sheji_table_small', abajur='hfdiy_Lilylightwhite_azzicat sheji_cnlamp', luzMesa='city_haaziq_lanterne3 Sprfestival_lantern_Fufu', sofa='sheji_cnsofa sheji_sofa', poltrona='sheji_sofachair', mesaCentro='sheji_table_med', estante='sheji_shelves', mesaJantar='sheji_table_med', cadeira='sheji_cnchair sheji_chair', banqueta='sheji_barchair', louca='habbox_izakaya_tea_cups', planta='habbox_hotel_fbnncls_bambou4 city_haaziq_planteblanche', plantaG='habbox_hotel_fbnncls_bambou4', arbusto='kasja_sghibli_shrub', arvore='hween_c21_giantbamboo', estatua='china_dragonstatue', piscina='kasja_sghibli_bathtub')),

 'floresta': dict(nome='Floresta', sinonimos='mata selva natureza elfo duende cabana-na-floresta jângal bosque jurássico',
  paredes=[BAMBU, B(6), B(7)], divisoria=DB(6),
  piso=dict(padrao='belmondfolasade_woodenfloor hween_c25_mossyfloor', quarto='belmondfolasade_woodenfloor', cozinha='hygge_c25_floor1', banheiro='hygge_c25_floor1', externo='br_c25_stonefloor', caminho='br_c25_stonefloor hween_c21_stonefloor', grama=GRAMA),
  telhado=[PALHA, MARROM], torre=None, janela=MR06, porta=PORTA_ESC, guarda=D('jungle_c16_bush', 0, 2, 2), degrau='bc_block_1*6', pilar='Bletween26_36',
  evita='tv rack computador jogo caixaSom esporte carro', papeis=dict(estante='lodge_dark_bookcase', cadeiraEscritorio='cstm_modern_chair01', camaSolteiro='lodge_dark_bed', guardaRoupa='lodge_dark_bookcase', escrivaninha='lodge_dark_desk', cama='lodge_dark_doublebed', tapeteG='jungle_c16_mat', tapeteP='jungle_c16_mat', sofa='lodge_dark_bench', cadeira='cstm_modern_chair01', banqueta='boite_bois', bancoExterno='country_log', planta='jungle_c16_plant', plantaG='jungle_c16_plant Planta_Banano_Cheapy4', arvore='W08_Palmeira_Jurassica hween_c19_birchtree br_c25_cocoatree', arbusto='jungle_c16_bush kasja_sghibli_shrub br_c25_arbusto', flor='jungle_c16_flowerd1 jungle_c16_flowerd2', fonte='Habblet_blue25_25 country_well', tocha='tiki_torch fest_c19_brazier', piscina='Atlanta_Japandi_Pool_1')),

 'magia': dict(nome='Magia', sinonimos='mágico bruxo bruxa feiticeiro hogwarts harry-potter poção encantado',
  paredes=[PEDRA, CASTELO, ARDOSIA], divisoria=D('leheart_hogwartstijolo2'),
  piso=dict(padrao='leheart_hogwartspiso2 leheart_hogwartspiso4 leheart_hogwartspiso5', quarto='belmondfolasade_woodenfloor', cozinha='leheart_hogwartspiso5', banheiro='leheart_hogwartspiso5', externo='leheart_hogwartspiso3', caminho='leheart_hogwartspiso3 hogwarts_floor2', grama=GRAMA),
  telhado=[ROXO, PRETO], torre=dict(c='Atlanta_Fantasy_Roof_1', w=4, d=4), janela=VITRAL, porta=PORTAO, guarda=D('leheart_hogwartstijolo2'), degrau='bc_block_1*19', pilar='Bletween26_42',
  evita='tv rack computador caixaSom esporte carro espreguicadeira guardaSol vitrine jogo churrasqueira', papeis=dict(cadeiraEscritorio='hween_c22_gothicchair', poltrona='gothic_chair*4', criado='lodge_dark_endtable', mesaCentro='lodge_dark_endtable', camaSolteiro='lodge_dark_bed', guardaRoupa='lodge_dark_bookcase', escrivaninha='lodge_dark_desk', sofa='hween_c22_gothicsofa', cama='hween_c22_gothicbed lodge_dark_doublebed', abajur='gothiccandelabra', luzMesa='hween_c19_bewitchedcandles', estante='hween_c22_gothicbookshelf lodge_dark_bookcase', cadeira='hween_c22_gothicchair gothic_stool*4', mesaJantar='hween_c22_gothictable', trono='BW_HeadmasterChair Diofante_CadeiraBruxo', estatua='leheart_hogwartsestatue4 leheart_hogwartsestatue1 patty10', armadura='wonderland_c25_armadura Armadura', tocha='bw_walltorch hp_bigtorch', estandarte='leheart_hogwartsflagslytherin1', caldeirao='hween_c19_bewitchedcauldron caldero_hirviendo', livros='hp_bookstack patty38 patty36', altar='hween_c19_witchcraft', vitrine='hween_c19_potions hween_c19_crystalball', poste='leheart_hogwartsposte1', bau='hp_stonechest', balcao='ktchn11_block')),

 'grego': dict(nome='Grego', sinonimos='grécia olimpo romano mármore templo-grego deuses mitologia',
  paredes=[MARMORE, CARTIER, B(14)], divisoria=D('greek_block_realm', 0, 2, 2),
  piso=dict(padrao='belmondfolasade_floor Habblet_persia_23', quarto='belmondfolasade_floor', cozinha='olympus_c25_floor1', banheiro='olympus_c25_floor1', externo='olympus_c25_floor1', caminho='olympus_c25_floor1', grama=GRAMA),
  telhado=[BARRO, VERMELHO], torre=None, janela=MR06, porta=PGREGA, guarda=D('greek_block_realm', 0, 2, 2), degrau='bc_block_1*14', pilar='greek_corner_realm',
  evita='tv rack computador caixaSom esporte carro espreguicadeira guardaSol vitrine jogo churrasqueira', papeis=dict(cama='belmondfolasade_doublebed2', mesaJantar='greek_table2_realm', mesaCentro='greek_table_realm', criado='greek_stool_realm', banqueta='greek_stool_realm', planta='greek_vase_realm greek_vase_thebes', plantaG='belmondfolasade_vase', tocha='Habblet_detalhegrego_13 fest_c19_brazier', estatua='eglise_ange hp_icarus TimeturnerOrnamentAngels', altar='Habblet_grego_16 olympus_c25_plinth', armadura='Apo_Grec_Bouclier Habblet_detalhegrego_09', fonte='suncity_r19_glassfountain', trono='hc22_1', comida='olympus_c25_pomegranate')),

 'retro': dict(nome='Retrô', sinonimos='anos-80 anos-70 vintage lanchonete diner antigo disco clássico',
  paredes=[B(12), B(3), TIJ_BRANCO], divisoria=D('habbox_demi_mur_linette'),
  piso=dict(padrao='suelo_marmol lizzy_floor_01_01', quarto='belmondfolasade_woodenfloor', cozinha='suelo_marmol', banheiro='suelo_marmol', externo='suelo_concreto', caminho='suelo_concreto', grama=GRAMA),
  telhado=[VERMELHO, BARRO], torre=None, janela=MR06, porta=PORTA_BR, guarda=G_METAL, degrau='bc_block_1*14', pilar='bc_block_1*14',
  papeis=dict(sofa='soft_sofa_norja*9 sofa_silo*9 soft_sofa_norja*4', poltrona='runway_bigchr_2', cadeira='chair_norja*9 chair_norja*4', mesaJantar='leheart_table_retro', balcao='habbox_xiaomin_70s_bloc1 classic8_bar', banqueta='classic8_chair', tv='EquipamentoVintage', computador='emerald_typewriter_rip', tapeteP='hs_carpet_blk', jogo='falling_furni_arcade AChase_Omerta_Sinuca Hellsinore_Sierra_54', caixaSom='living_boxes1 bocina_de_disco', instrumento='hc_djset hblooza_guitar11', bebida='origins_funky_cola_orange Habblet_HN_05', carro='hween_c25_retrocar1', geladeira='habbox_fridge_xiaomin')),

 'kawaii': dict(nome='Kawaii', sinonimos='fofo rosa cute princesa boneca doce pastel infantil',
  paredes=[B(4), B(14), B(12)], divisoria=DB(4),
  piso=dict(padrao='norja_c24_floor*1 belmondfolasade_woodenfloor', quarto='norja_c24_floor*1', cozinha='norja_c24_floor*1', banheiro='bathroom_floortile1', externo='bathspa_23_floor_01', caminho='bathspa_23_floor_01', grama=GRAMA),
  telhado=[ROSA, ROXO], torre=None, janela=MR06, porta=PORTA_BR, guarda=DB(4), degrau='bc_block_1*4', pilar='bc_block_1*14',
  papeis=dict(sofa='soft_sofa_norja*5 sofa_silo*5 icedblk_c16_sofa*5', cadeira='chair_norja*5', tapeteP='glaciara_tapis mel_kitchen_carpet', tapeteG='babyboo_23_rug_01_01', poltrona='pura_mdl3*2', brinquedo='teddy_bear val_teddy*2 uni_plushpile', instrumento='grand_piano*1', planta='pink_plants', flor='pink_plants room_hall15_plant1', comida='Isa_thegala_cupcake Isa_thegala_bolocasamento', banqueta='romantique_pianochair*1', estatua='pink_flamingo')),

 'industrial': dict(nome='Industrial', sinonimos='loft galpão fábrica tijolo-aparente metal armazém steampunk',
  paredes=[TIJOLO, TIJ_ESCURO, CONCRETO, TIJ_CLARO], divisoria=D('habbox_hotel_fbnncls_mur2'),
  piso=dict(padrao='suelo_concreto bathspa_23_floor_01', quarto='suelo_concreto belmondfolasade_woodenfloor', cozinha='bathroom_floortile2', banheiro='bathroom_floortile2', externo='suelo_concreto', caminho='suelo_concreto', grama=GRAMA),
  telhado=[PRETO, MARROM], torre=None, janela=MR06, porta=PORTA_ESC, guarda=G_METAL, degrau='bc_block_1*13', pilar='pilarazul_kdh_25',
  papeis=dict(sofa='hc2_sofa bling_sofa soft_sofa_norja*2', poltrona='army_c15_leatherchr', abajur='habbox_finley_lampe', estante='army_c15_bookshelf', mesaJantar='concrio_23_table_01', cadeira='simsek_22_chair_01_01', balcao='concrio_23_counter_01 drinky_23_counter_01', banqueta='hygge_c25_barstool', fogao='BW_Stufette hvirt_h17_hornolen', geladeira='habbox_fridge_xiaomin', barril='W2_Barril_de_oleo', caixaSom='living_boxes1 studio_amp1', bau='army_c15_crate')),
}

# opções neutras: entram depois das do tema
PAPEIS = dict(
 cama='sleepy_24_bed_01 belmondfolasade_doublebed2 lodge_dark_doublebed',
 camaSolteiro='origins_c24_pirate_bed_one',
 criado='gracie_24_side_table_01_01 sheji_table_small lodge_dark_endtable',
 abajur='lodge_dark_lamp sheji_cnlamp habbox_finley_lampe',
 luzMesa='babyboo_23_lamp_01 Isa_thegala_velas_01 candelabroprata_gotico',
 guardaRoupa='sleepy_24_modular_storage_01 cartiergrespelhado Leabeauty_Glam_06',
 tapeteG='gracie_24_rug_04_01 js_exe_rug babyboo_23_rug_01_01',
 tapeteP='usva_rug hs_carpet_blk usva2_rug',
 sofa='gracie_24_sofa_01 soft_sofa_norja*3 js_exe_sofa',
 poltrona='mivi_23_living_chair_01 belmondfolasade_armchair hvirt_h17_silla4',
 mesaCentro='sleepy_24_coffee_table_01 flexy_23_table_01 Habblet_haaziq_228',
 tv='gracie_24_tv_01 army_c15_screen Hellsinore_Sierra_01',
 rack='gracie_24_tv_table_01 flexy_23_table_01 babyboo_23_cabinet_01_01',
 estante='kahan_25_bookshelf_01 lodge_dark_bookcase sheji_shelves',
 lareira='lodge_dark_fireplace xmas12_fireplace',
 mesaJantar='concrio_23_table_01 lizzy_table_01 Habblet_haaziq_213',
 cadeira='simsek_22_chair_02_01 chair_norja*3 cstm_modern_chair01',
 balcao='gracie_24_counter_01 flexy_23_counter_01 aeki_23_counter_01',
 pia='gracie_24_sink_01 Habblet_haaziq_175 aeki_23_sink_01',
 fogao='gracie_24_kitchen_range_01 habbox_four_xiaomin',
 geladeira='gracie_24_fridge_01 aeki_23_fridge_01 habbox_fridge_xiaomin Hellsinore_Sierra_37',
 armarioCozinha='gracie_24_cabinet_01 aeki_23_cabinet_oven_01 gracie_24_cabinet_02_01',
 banqueta='sheji_barchair hygge_c25_barstool belmondblaira_stoolclassic',
 vasoSanitario='badrum_24_toilet_01',
 piaBanheiro='badrum_24_sink_01',
 banheira='badrum_24_bath_01 Habblet_haaziq_127',
 chuveiro='badrum_24_shower_01 Atlanta_Japandi_Shower habbox_douche_linette',
 escrivaninha='gracie_24_desk_01 hc_dsk aeki_23_table_01',
 computador='gracie_24_pc_01 uni_laptop',
 cadeiraEscritorio='gracie_24_desk_chair_01 army_c15_leatherchr',
 trono='hc22_1 ads_bej_chair BW_HeadmasterChair',
 tocha='xmas12_torch_floor fest_c19_brazier VanTassel_antorcha_Castelo',
 estandarte='yufex_gameofthrones_sancak Mut_Castle_Banderola hween_c22_gothicbanner',
 estatua='cstm_j21_golden_lion eglise_ange TimeturnerOrnamentAngels',
 armadura='Armadura wonderland_c25_armadura co_rinn_as4',
 bau='pirate_chest1 coralking_c18_treasureches2 hc22_6',
 barril='fantasy_c22_barrel Yvess5_Western_Baril origins_c25_cabin_barrel',
 planta='concrio_23_plant_02_01 babyboo_23_plant_02_01 br_c25_vasogrande',
 plantaG='banyo_22_plant_01 kitchen_kit_22_plant_03_01 room_wl15_tree',
 arvore='br_c25_cocoatree Planta_Banano_Cheapy4 vwave_c21_palm',
 arbusto='br_c25_arbusto Atlanta_Japandi_Plant_8 TimeturnerHedge',
 flor='belmondfolasade_flowers room_hall15_plant1 beautyspot_vase',
 poste='br_c25_lamppost Stark_antiquity_16 leheart_hogwartsposte1',
 bancoExterno='es_bench br_c25_stonebench xmas_c17_bench',
 fonte='suncity_r19_glassfountain ads_twi_fountn country_well',
 piscina='Yvess5_Piscine_1 Yvess5_Piscine_2 Yvess5_Piscine_3',
 espreguicadeira='Hellsinore_Sierra_24 Transat_Recep belmondfolasade_sunlounge',
 guardaSol='styx_plage_parasol belmondfolasade_parasol hbt_summerparasol',
 churrasqueira='alp_piknik_mangal Hellsinore_Sierra_31 concrio_23_bbq_01',
 carro='habblet_sportcar_01 habblet_sportcar_02 TokyoDriftBlue_AChase_Habblet',
 instrumento='grand_piano*5 studio_guitar hv_drums2020',
 caixaSom='living_boxes1 TeAmoRockDoido_Caixa studio_amp1',
 mesaCafe='room_hcl15_table1 FbnNcls_InteriorRustico_21 anc_c15_table',
 vitrine='Habblet_carter_07 Leabeauty_Glam_08 Habblet_haaziq_222',
 livros='gracie_24_books_01 kahan_25_books_01 betty_24_books_02_01',
 bebida='Habblet_haaziq_14 Isa_thegala_bandejadrink tray_champagne',
 louca='gracie_24_mugs_01 city_haaziq_assiettes1 cstm_kitchen_bowls',
 brinquedo='teddy_bear val_teddy*4 uni_plushpile',
 esporte='olympics_c16_crosstrainer olympics_c16_weightrack olympics_c16_swissball*1 olympics_c16_trampoline',
 jogo='AChase_Omerta_Sinuca Hellsinore_Sierra_54 falling_furni_arcade',
 altar='Habblet_grego_16 olympus_c25_hadesalter',
 caldeirao='hween_c19_bewitchedcauldron caldero_hirviendo',
 comida='Hellsinore_Culinaria_01 cstm_cait_broodmandje Isab_blet_20 Hellsinore_Culinaria_11',
)

# nunca usar, mesmo medido
PROIBIDOS = 'carro_azulmar seaside_c26_lighthouse Yvess5_Lumi_Cyan'.split()
