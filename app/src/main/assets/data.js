// Base de dados: ingredientes (por 100 g), receitas, pequenos-almoços, lanches e treinos.
// Valores nutricionais aproximados (tabelas INSA/USDA arredondadas).

const ING = {
  // nome, kcal, proteína, hidratos, gordura, secção, tags, gramas por unidade (opcional), unidade de lista
  arroz:        { n: 'Arroz (cru)', k: 360, p: 7, c: 79, f: 0.7, s: 'Mercearia' },
  massa:        { n: 'Massa (crua)', k: 357, p: 12, c: 72, f: 1.5, s: 'Mercearia', t: ['gluten'] },
  cuscuz:       { n: 'Cuscuz', k: 360, p: 13, c: 72, f: 1, s: 'Mercearia', t: ['gluten'] },
  aveia:        { n: 'Flocos de aveia', k: 380, p: 13, c: 60, f: 7, s: 'Mercearia', t: ['gluten'] },
  pao:          { n: 'Pão', k: 265, p: 9, c: 49, f: 3.2, s: 'Padaria', t: ['gluten'] },
  pao_int:      { n: 'Pão integral', k: 247, p: 13, c: 41, f: 3.4, s: 'Padaria', t: ['gluten'] },
  tortilha:     { n: 'Tortilhas (wraps)', k: 300, p: 8, c: 50, f: 7, s: 'Padaria', t: ['gluten'], u: 60, un: 'un.' },
  batata:       { n: 'Batata', k: 77, p: 2, c: 17, f: 0.1, s: 'Frutas e legumes' },
  batata_doce:  { n: 'Batata-doce', k: 86, p: 1.6, c: 20, f: 0.1, s: 'Frutas e legumes' },
  frango:       { n: 'Peito de frango', k: 110, p: 23, c: 0, f: 1.5, s: 'Talho', t: ['carne'] },
  frango_coxa:  { n: 'Coxas de frango', k: 180, p: 18, c: 0, f: 12, s: 'Talho', t: ['carne'] },
  peru:         { n: 'Bifes de peru', k: 105, p: 23, c: 0, f: 1.5, s: 'Talho', t: ['carne'] },
  picada:       { n: 'Carne picada de vaca', k: 175, p: 20, c: 0, f: 10, s: 'Talho', t: ['carne'] },
  vaca:         { n: 'Bifes de vaca', k: 130, p: 22, c: 0, f: 4.5, s: 'Talho', t: ['carne'] },
  porco:        { n: 'Lombo de porco', k: 140, p: 22, c: 0, f: 5.5, s: 'Talho', t: ['carne', 'porco'] },
  chourico:     { n: 'Chouriço', k: 400, p: 22, c: 2, f: 34, s: 'Talho', t: ['carne', 'porco'] },
  fiambre:      { n: 'Fiambre de peru', k: 105, p: 18, c: 2, f: 2.5, s: 'Charcutaria', t: ['carne'] },
  bacalhau:     { n: 'Bacalhau demolhado', k: 80, p: 18, c: 0, f: 0.7, s: 'Peixaria', t: ['peixe'] },
  salmao:       { n: 'Salmão', k: 200, p: 20, c: 0, f: 13, s: 'Peixaria', t: ['peixe'] },
  pescada:      { n: 'Pescada', k: 80, p: 17, c: 0, f: 1, s: 'Peixaria', t: ['peixe'] },
  dourada:      { n: 'Dourada', k: 120, p: 20, c: 0, f: 4.5, s: 'Peixaria', t: ['peixe'] },
  atum:         { n: 'Atum em lata (natural)', k: 110, p: 25, c: 0, f: 1, s: 'Mercearia', t: ['peixe'] },
  camarao:      { n: 'Camarão', k: 85, p: 18, c: 0, f: 1, s: 'Peixaria', t: ['marisco'] },
  polvo:        { n: 'Polvo', k: 82, p: 15, c: 2, f: 1, s: 'Peixaria', t: ['marisco'] },
  ovos:         { n: 'Ovos', k: 145, p: 12.5, c: 0.7, f: 10, s: 'Laticínios e ovos', t: ['ovo'], u: 60, un: 'un.' },
  leite:        { n: 'Leite meio-gordo', k: 47, p: 3.3, c: 4.8, f: 1.6, s: 'Laticínios e ovos', t: ['lactose'], ml: true },
  iogurte:      { n: 'Iogurte skyr natural', k: 63, p: 11, c: 4, f: 0.2, s: 'Laticínios e ovos', t: ['lactose'] },
  queijo_fresco:{ n: 'Queijo fresco', k: 160, p: 11, c: 3, f: 11, s: 'Laticínios e ovos', t: ['lactose'] },
  feijao:       { n: 'Feijão cozido (frasco)', k: 100, p: 7, c: 14, f: 0.5, s: 'Mercearia' },
  grao:         { n: 'Grão cozido (frasco)', k: 130, p: 7, c: 18, f: 2.5, s: 'Mercearia' },
  lentilhas:    { n: 'Lentilhas (secas)', k: 350, p: 24, c: 50, f: 1.5, s: 'Mercearia' },
  ervilhas:     { n: 'Ervilhas congeladas', k: 80, p: 5, c: 10, f: 0.4, s: 'Congelados' },
  brocolos:     { n: 'Brócolos', k: 34, p: 2.8, c: 4, f: 0.4, s: 'Frutas e legumes' },
  espinafres:   { n: 'Espinafres', k: 23, p: 2.9, c: 1.4, f: 0.4, s: 'Frutas e legumes' },
  cenoura:      { n: 'Cenoura', k: 41, p: 0.9, c: 8, f: 0.2, s: 'Frutas e legumes' },
  cebola:       { n: 'Cebola', k: 40, p: 1.1, c: 9, f: 0.1, s: 'Frutas e legumes' },
  alho:         { n: 'Alho', k: 150, p: 6, c: 33, f: 0.5, s: 'Frutas e legumes' },
  tomate:       { n: 'Tomate', k: 18, p: 0.9, c: 3.5, f: 0.2, s: 'Frutas e legumes' },
  tomate_lata:  { n: 'Tomate pelado (lata)', k: 25, p: 1.2, c: 4, f: 0.2, s: 'Mercearia' },
  pimento:      { n: 'Pimento', k: 25, p: 1, c: 5, f: 0.3, s: 'Frutas e legumes' },
  courgette:    { n: 'Courgette', k: 17, p: 1.2, c: 3, f: 0.3, s: 'Frutas e legumes' },
  alface:       { n: 'Alface / salada', k: 15, p: 1.4, c: 2, f: 0.2, s: 'Frutas e legumes' },
  couve:        { n: 'Couve', k: 30, p: 2, c: 5, f: 0.3, s: 'Frutas e legumes' },
  cogumelos:    { n: 'Cogumelos', k: 22, p: 3, c: 3, f: 0.3, s: 'Frutas e legumes' },
  feijao_verde: { n: 'Feijão-verde', k: 31, p: 1.8, c: 7, f: 0.1, s: 'Frutas e legumes' },
  abobora:      { n: 'Abóbora', k: 26, p: 1, c: 6, f: 0.1, s: 'Frutas e legumes' },
  azeite:       { n: 'Azeite', k: 884, p: 0, c: 0, f: 100, s: 'Mercearia', ml: true },
  banana:       { n: 'Bananas', k: 89, p: 1.1, c: 23, f: 0.3, s: 'Frutas e legumes', u: 120, un: 'un.' },
  maca:         { n: 'Maçãs', k: 52, p: 0.3, c: 14, f: 0.2, s: 'Frutas e legumes', u: 150, un: 'un.' },
  laranja:      { n: 'Laranjas', k: 47, p: 0.9, c: 12, f: 0.1, s: 'Frutas e legumes', u: 160, un: 'un.' },
  frutos_verm:  { n: 'Frutos vermelhos (congelados)', k: 50, p: 1, c: 11, f: 0.3, s: 'Congelados' },
  manteiga_amend:{ n: 'Manteiga de amendoim', k: 590, p: 25, c: 20, f: 50, s: 'Mercearia', t: ['frutos_secos'] },
  frutos_secos: { n: 'Nozes / amêndoas', k: 600, p: 18, c: 15, f: 52, s: 'Mercearia', t: ['frutos_secos'] },
  acucar:       { n: 'Açúcar', k: 400, p: 0, c: 100, f: 0, s: 'Mercearia' },
  manteiga:     { n: 'Manteiga', k: 740, p: 0.6, c: 0.1, f: 82, s: 'Laticínios e ovos', t: ['lactose'] },
  queijo:       { n: 'Queijo flamengo', k: 330, p: 25, c: 1, f: 25, s: 'Laticínios e ovos', t: ['lactose'] },
  iog_nat:      { n: 'Iogurtes naturais', k: 62, p: 4, c: 5, f: 3, s: 'Laticínios e ovos', t: ['lactose'], u: 125, un: 'un.' },
  cereais:      { n: 'Cereais', k: 380, p: 8, c: 80, f: 3, s: 'Mercearia', t: ['gluten'] },
  sumo:         { n: 'Sumo de laranja', k: 45, p: 0.7, c: 10, f: 0.2, s: 'Frutas e legumes', ml: true },
  croissant:    { n: 'Croissants', k: 406, p: 8, c: 46, f: 21, s: 'Padaria', t: ['gluten'], u: 60, un: 'un.' },
  pastel:       { n: 'Bolos / pastéis', k: 400, p: 6, c: 48, f: 20, s: 'Padaria', t: ['gluten'], u: 75, un: 'un.' },
  bolacha:      { n: 'Bolachas Maria', k: 440, p: 7, c: 75, f: 13, s: 'Mercearia', t: ['gluten'] },
  compota:      { n: 'Compota sem açúcares adicionados', k: 130, p: 0.5, c: 30, f: 0.2, s: 'Mercearia' },
  mel:          { n: 'Mel', k: 304, p: 0.3, c: 82, f: 0, s: 'Mercearia' },
};

// Receitas de almoço/jantar: gramas por 1 dose de adulto.
const RECEITAS = [
  { id: 'r1', n: 'Frango grelhado com arroz e salada', ing: { frango: 150, arroz: 75, alface: 60, tomate: 80, azeite: 8 }, prep: 'Tempera o frango com alho, sal e limão e grelha. Coze o arroz. Salada de alface e tomate com um fio de azeite.' },
  { id: 'r2', n: 'Esparguete à bolonhesa', ing: { massa: 90, picada: 120, tomate_lata: 120, cebola: 40, cenoura: 40, alho: 5, azeite: 7 }, prep: 'Refoga cebola, alho e cenoura ralada no azeite, junta a carne e depois o tomate. Deixa apurar 15 min e serve com a massa.' },
  { id: 'r3', n: 'Bacalhau à Brás (versão leve)', ing: { bacalhau: 130, batata: 150, ovos: 60, cebola: 60, azeite: 15 }, prep: 'Batata em palha no forno (com metade do azeite) em vez de frita. Refoga a cebola, junta o bacalhau desfiado, a batata e os ovos batidos.' },
  { id: 'r4', n: 'Salmão no forno com batata-doce e brócolos', ing: { salmao: 140, batata_doce: 200, brocolos: 120, azeite: 5 }, prep: 'Batata-doce aos cubos no forno 25 min, junta o salmão e os brócolos nos últimos 15 min.' },
  { id: 'r5', n: 'Arroz de frango', ing: { frango_coxa: 150, arroz: 75, ervilhas: 50, cebola: 40, chourico: 15, azeite: 7 }, prep: 'Coze o frango e usa o caldo para o arroz. Refoga cebola e chouriço, junta o arroz, o caldo, as ervilhas e o frango desfiado.' },
  { id: 'r6', n: 'Feijoada de peru', ing: { peru: 130, feijao: 150, cenoura: 50, couve: 60, arroz: 50, cebola: 40, chourico: 15, azeite: 6 }, prep: 'Refoga cebola e chouriço, junta o peru aos cubos, a cenoura, a couve e o feijão. Serve com arroz branco.' },
  { id: 'r7', n: 'Pescada cozida com todos', ing: { pescada: 170, batata: 200, cenoura: 60, brocolos: 80, ovos: 60, azeite: 10 }, prep: 'Coze tudo junto (a pescada só nos últimos 8 min). Tempera com azeite no prato.' },
  { id: 'r8', n: 'Lombo de porco assado com batata e esparregado', ing: { porco: 150, batata: 200, espinafres: 100, alho: 5, azeite: 10 }, prep: 'Lombo marinado em alho e louro, forno 50 min com as batatas. Esparregado de espinafres salteados com alho.' },
  { id: 'r9', n: 'Caril de grão e legumes', ing: { grao: 150, arroz: 70, courgette: 80, cenoura: 50, tomate_lata: 80, cebola: 40, espinafres: 40, azeite: 8 }, prep: 'Refoga cebola com caril em pó, junta legumes, tomate e grão. 15 min em lume brando. Serve com arroz.' },
  { id: 'r10', n: 'Bifes de peru com cogumelos e arroz', ing: { peru: 150, cogumelos: 100, arroz: 75, cebola: 30, alface: 60, azeite: 8 }, prep: 'Grelha os bifes. Salteia cebola e cogumelos e serve por cima. Arroz e salada a acompanhar.' },
  { id: 'r11', n: 'Hambúrguer no prato com batata-doce', ing: { picada: 150, batata_doce: 200, alface: 50, tomate: 60, azeite: 5 }, prep: 'Molda os hambúrgueres e grelha. Batata-doce em gomos no forno. Salada a acompanhar.' },
  { id: 'r12', n: 'Dourada grelhada com batata e feijão-verde', ing: { dourada: 180, batata: 200, feijao_verde: 120, azeite: 10 }, prep: 'Grelha a dourada. Coze a batata e o feijão-verde. Azeite e alho no prato.' },
  { id: 'r13', n: 'Massa com atum e tomate', ing: { massa: 90, atum: 80, tomate_lata: 120, cebola: 30, alho: 4, azeite: 7 }, prep: 'Molho de tomate com cebola e alho, junta o atum no fim e mistura com a massa.' },
  { id: 'r14', n: 'Omelete de legumes com salada e pão', ing: { ovos: 180, cogumelos: 50, pimento: 50, espinafres: 40, queijo_fresco: 40, alface: 60, pao_int: 50, azeite: 5 }, prep: 'Salteia os legumes, junta os ovos batidos e o queijo fresco às migalhas. Serve com salada e pão.' },
  { id: 'r15', n: 'Wraps de frango', ing: { tortilha: 120, frango: 130, pimento: 50, alface: 40, tomate: 50, iogurte: 50, azeite: 5 }, prep: 'Frango em tiras salteado com pimento. Molho de iogurte com alho e orégãos. Monta os wraps.' },
  { id: 'r16', n: 'Strogonoff de vaca leve com arroz', ing: { vaca: 140, cogumelos: 80, cebola: 40, iogurte: 60, arroz: 70, azeite: 7 }, prep: 'Vaca em tiras salteada, junta cebola e cogumelos e, fora do lume, o iogurte com mostarda e colorau.' },
  { id: 'r17', n: 'Camarão salteado com arroz e legumes', ing: { camarao: 150, arroz: 75, ervilhas: 50, pimento: 50, alho: 5, azeite: 10 }, prep: 'Salteia o camarão com alho, junta pimento e ervilhas e depois o arroz já cozido.' },
  { id: 'r18', n: 'Lentilhas estufadas com arroz e ovo', ing: { lentilhas: 70, arroz: 50, cenoura: 50, tomate_lata: 80, cebola: 40, ovos: 60, azeite: 8 }, prep: 'Estufa as lentilhas com cebola, cenoura e tomate (25 min). Serve com arroz e um ovo cozido.' },
  { id: 'r19', n: 'Frango no forno com batata e legumes', ing: { frango_coxa: 200, batata: 200, cebola: 40, pimento: 50, alho: 5, azeite: 8 }, prep: 'Tudo no tabuleiro com alho, colorau e vinho branco. Forno a 200 °C durante 50 min.' },
  { id: 'r20', n: 'Polvo à lagareiro', ing: { polvo: 200, batata: 200, couve: 80, alho: 8, azeite: 20 }, prep: 'Coze o polvo e assa-o com as batatas a murro. Rega com azeite e alho. Couve cozida a acompanhar.' },
  { id: 'r21', n: 'Cuscuz com frango e legumes', ing: { cuscuz: 70, frango: 140, courgette: 80, cenoura: 40, grao: 50, azeite: 8 }, prep: 'Hidrata o cuscuz em água a ferver. Salteia frango e legumes, junta o grão e mistura tudo.' },
  { id: 'r22', n: 'Bife grelhado com arroz, ovo e salada', ing: { vaca: 150, arroz: 70, ovos: 60, alface: 60, tomate: 60, azeite: 6 }, prep: 'Grelha o bife, estrela o ovo em pouca gordura. Arroz e salada a acompanhar.' },
  { id: 'r23', n: 'Bacalhau com grão', ing: { bacalhau: 140, grao: 120, batata: 150, ovos: 60, cebola: 20, azeite: 15 }, prep: 'Coze o bacalhau e as batatas, aquece o grão. Serve com ovo cozido, cebola picada e azeite.' },
  { id: 'r24', n: 'Salada de atum com grão e ovo', ing: { atum: 100, grao: 120, ovos: 60, alface: 80, tomate: 80, cebola: 20, azeite: 8 }, prep: 'Mistura tudo numa taça grande. Tempera com azeite, vinagre e salsa.' },
  { id: 'r25', n: 'Massa com frango e espinafres', ing: { massa: 90, frango: 130, espinafres: 80, queijo_fresco: 30, alho: 4, azeite: 7 }, prep: 'Salteia o frango com alho, junta os espinafres e o queijo fresco, e mistura com a massa.' },
  { id: 'r26', n: 'Peru com feijão-verde e batata-doce', ing: { peru: 150, feijao_verde: 120, batata_doce: 180, azeite: 7 }, prep: 'Grelha o peru. Batata-doce no forno. Feijão-verde salteado com alho.' },
  { id: 'r27', n: 'Arroz de pescada com legumes', ing: { pescada: 150, arroz: 70, tomate_lata: 80, pimento: 40, cebola: 40, azeite: 8 }, prep: 'Refogado de cebola, pimento e tomate, junta o arroz e a água e, a meio da cozedura, a pescada aos pedaços.' },
  { id: 'r28', n: 'Empadão de carne leve', ing: { picada: 120, batata: 220, leite: 50, cebola: 40, cenoura: 40, tomate_lata: 60, azeite: 6 }, prep: 'Puré de batata com leite (sem manteiga). Recheio de carne refogada com cebola, cenoura e tomate. 20 min no forno.' },
];

const SOPA = { id: 'sopa', n: 'Sopa de legumes', ing: { batata: 60, cenoura: 50, abobora: 60, couve: 40, cebola: 30, azeite: 5 } };

// Pequenos-almoços e lanches (só para ti).
const PEQ = [
  { id: 'p1', n: 'Papas de aveia com banana e manteiga de amendoim', ing: { aveia: 60, leite: 250, banana: 120, manteiga_amend: 15 } },
  { id: 'p2', n: 'Pão integral com ovos mexidos + laranja', ing: { pao_int: 80, ovos: 120, laranja: 160, azeite: 3 } },
  { id: 'p3', n: 'Skyr com aveia, frutos vermelhos e mel', ing: { iogurte: 250, aveia: 40, frutos_verm: 100, mel: 10 } },
  { id: 'p4', n: 'Tosta de fiambre de peru e queijo fresco + maçã', ing: { pao_int: 80, fiambre: 60, queijo_fresco: 50, maca: 150 } },
];
const LANCHES = {
  pre: [
    { id: 'a1', n: 'Banana + skyr', ing: { banana: 120, iogurte: 150 } },
    { id: 'a2', n: 'Pão com mel', ing: { pao: 60, mel: 15 } },
    { id: 'a3', n: 'Tosta de fiambre de peru', ing: { pao_int: 60, fiambre: 40 } },
    { id: 'a4', n: 'Maçã + punhado de amêndoas', ing: { maca: 150, frutos_secos: 15 } },
  ],
  pos: [
    { id: 'b1', n: 'Skyr com banana', ing: { iogurte: 250, banana: 120 } },
    { id: 'b2', n: 'Batido de leite, banana e aveia', ing: { leite: 300, banana: 120, aveia: 30 } },
    { id: 'b3', n: 'Wrap de atum', ing: { tortilha: 60, atum: 80, alface: 20 } },
    { id: 'b4', n: 'Pão integral com ovos cozidos', ing: { pao_int: 60, ovos: 120 } },
  ],
  lanche: [
    { id: 'c1', n: 'Skyr com nozes', ing: { iogurte: 200, frutos_secos: 20 } },
    { id: 'c2', n: 'Maçã com manteiga de amendoim', ing: { maca: 150, manteiga_amend: 15 } },
    { id: 'c3', n: 'Pão integral com queijo fresco', ing: { pao_int: 60, queijo_fresco: 50 } },
    { id: 'c4', n: 'Laranja + ovo cozido', ing: { laranja: 160, ovos: 60 } },
    { id: 'c5', n: 'Iogurte natural + maçã', ing: { iog_nat: 125, maca: 150 } },
    { id: 'c6', n: 'Banana + 3 nozes', ing: { banana: 120, frutos_secos: 12 } },
    { id: 'c7', n: 'Tosta de fiambre de peru', ing: { pao_int: 40, fiambre: 30 } },
    { id: 'c8', n: 'Skyr com frutos vermelhos', ing: { iogurte: 150, frutos_verm: 80 } },
    { id: 'c9', n: 'Maçã + queijo fresco', ing: { maca: 150, queijo_fresco: 40 } },
  ],
};

// Treinos de ginásio (40 min) em rotação A → B → C → D.
// Cada treino: aquecimento (3 min) → circuito funcional (≈9 min) → máquinas (≈18 min) → cardio para queimar gordura (≈10 min).
// Fotos: free-exercise-db (domínio público). bloco: func | maq | cardio
const TREINOS = [
  { id: 'A', n: 'A · Peito, ombros e tríceps', foco: 'Empurrar + HIIT na bicicleta', ex: [
    { b: 'func', n: 'Flexões', img: 'Pushups', s: 3, r: [40, 40], d: 20, como: ['Mãos um pouco mais abertas que os ombros, corpo em linha reta.', 'Desce até o peito quase tocar no chão e empurra.', 'Se custar, apoia os joelhos.'] },
    { b: 'func', n: 'Mountain climbers', img: 'Mountain_Climbers', s: 3, r: [40, 40], d: 20, como: ['Posição de flexão, braços esticados.', 'Leva um joelho ao peito e troca de perna depressa.', 'Anca baixa, sem subir o rabo.'] },
    { b: 'func', n: 'Saltos em estrela', img: 'Star_Jump', s: 3, r: [40, 40], d: 60, como: ['Agacha ligeiramente e salta abrindo braços e pernas.', 'Aterra suave, com os joelhos fletidos.', 'Ritmo constante durante os 40 s.'] },
    { b: 'maq', n: 'Máquina de peito (chest press)', img: 'Leverage_Chest_Press', s: 3, r: [10, 12], d: 60, big: true, como: ['Ajusta o banco para as pegas ficarem à altura do meio do peito.', 'Empurra sem trancar os cotovelos no fim.', 'Volta devagar (2 s) até sentires o peito a esticar.'] },
    { b: 'maq', n: 'Máquina de ombros (shoulder press)', img: 'Machine_Shoulder_Military_Press', s: 3, r: [10, 12], d: 60, como: ['Costas bem apoiadas, pegas à altura dos ombros.', 'Empurra para cima sem arquear a lombar.', 'Desce controlado até à altura do queixo.'] },
    { b: 'maq', n: 'Peck deck (aberturas)', img: 'Butterfly', s: 3, r: [12, 15], d: 45, como: ['Cotovelos ligeiramente fletidos e fixos.', 'Junta os braços à frente do peito e aperta 1 s.', 'Abre devagar sem passar a linha dos ombros.'] },
    { b: 'maq', n: 'Tríceps na polia com corda', img: 'Triceps_Pushdown_-_Rope_Attachment', s: 3, r: [12, 15], d: 45, como: ['Cotovelos colados ao corpo.', 'Empurra a corda para baixo e abre-a no fim.', 'Sobe só até o antebraço ficar paralelo ao chão.'] },
    { b: 'cardio', n: 'Bicicleta: HIIT', img: 'Bicycling_Stationary', s: 1, r: [10, 10], d: 30, plano: '2 min leve → 6 × (30 s a fundo + 60 s leve) → 1 min a abrandar', como: ['Banco à altura da anca, joelho quase esticado em baixo.', 'Nos 30 s rápidos: resistência média-alta e pedalar o mais rápido que conseguires.', 'Nos 60 s leves: recupera o fôlego.'] },
  ]},
  { id: 'B', n: 'B · Pernas e glúteos', foco: 'Pernas + elíptica a ritmo constante', ex: [
    { b: 'func', n: 'Agachamento goblet (kettlebell)', img: 'Goblet_Squat', s: 3, r: [40, 40], d: 20, kg: true, como: ['Segura a kettlebell junto ao peito.', 'Desce com o peito para cima até as coxas ficarem paralelas.', 'Joelhos na direção dos pés.'] },
    { b: 'func', n: 'Afundos a andar', img: 'Bodyweight_Walking_Lunge', s: 3, r: [40, 40], d: 20, como: ['Passo largo para a frente e desce até o joelho de trás quase tocar no chão.', 'Empurra com o calcanhar da frente e avança com a outra perna.', 'Tronco direito.'] },
    { b: 'func', n: 'Prancha', img: 'Plank', s: 3, r: [40, 40], d: 60, como: ['Antebraços no chão, cotovelos debaixo dos ombros.', 'Corpo em linha reta da cabeça aos pés.', 'Aperta abdominais e glúteos, respira normalmente.'] },
    { b: 'maq', n: 'Prensa de pernas (leg press)', img: 'Leg_Press', s: 3, r: [10, 12], d: 75, big: true, como: ['Pés à largura dos ombros, a meio da plataforma.', 'Desce até os joelhos fazerem 90°, sem tirar a lombar do banco.', 'Empurra sem trancar os joelhos.'] },
    { b: 'maq', n: 'Curl femoral sentado', img: 'Seated_Leg_Curl', s: 3, r: [10, 12], d: 60, como: ['Rolo acima dos calcanhares, joelhos alinhados com o eixo da máquina.', 'Puxa para baixo e para trás, aperta 1 s.', 'Volta devagar. Ajuda a prevenir lesões no futebol.'] },
    { b: 'maq', n: 'Extensão de pernas', img: 'Leg_Extensions', s: 3, r: [12, 15], d: 45, como: ['Rolo em cima dos tornozelos.', 'Estica as pernas e aperta 1 s em cima.', 'Desce controlado, sem deixar o peso bater.'] },
    { b: 'maq', n: 'Gémeos em pé (máquina)', img: 'Standing_Calf_Raises', s: 3, r: [15, 15], d: 45, como: ['Pontas dos pés na plataforma, calcanhares de fora.', 'Sobe o máximo possível, pausa 1 s.', 'Desce até sentir esticar.'] },
    { b: 'cardio', n: 'Elíptica: ritmo constante', img: 'Elliptical_Trainer', s: 1, r: [10, 10], d: 30, plano: '10 min a ritmo moderado (consegues falar, mas não cantar)', como: ['Postura direita, sem te apoiares demasiado nas pegas.', 'Mantém a mesma intensidade os 10 minutos.', 'Usa os braços para gastar mais.'] },
  ]},
  { id: 'C', n: 'C · Costas e bíceps', foco: 'Puxar + intervalos no remo', ex: [
    { b: 'func', n: 'Swing com kettlebell', img: 'One-Arm_Kettlebell_Swings', s: 3, r: [40, 40], d: 20, kg: true, como: ['Podes usar as duas mãos. Pés à largura dos ombros.', 'Leva a kettlebell entre as pernas com a anca para trás (não é agachamento).', 'Empurra a anca à frente com força e deixa a kettlebell subir até ao peito.'] },
    { b: 'func', n: 'Agachamento com salto', img: 'Freehand_Jump_Squat', s: 3, r: [40, 40], d: 20, como: ['Agacha até meio e salta explosivo.', 'Aterra suave e encadeia logo o próximo.', 'Se os joelhos se queixarem, faz agachamento normal rápido.'] },
    { b: 'func', n: 'Dead bug', img: 'Dead_Bug', s: 3, r: [40, 40], d: 60, como: ['Deitado, braços para cima e joelhos a 90°.', 'Estica o braço e a perna opostos devagar, sem tirar a lombar do chão.', 'Volta e troca de lado.'] },
    { b: 'maq', n: 'Puxada à frente (pega larga)', img: 'Wide-Grip_Lat_Pulldown', s: 3, r: [10, 12], d: 60, big: true, como: ['Pega mais larga que os ombros, coxas presas no apoio.', 'Puxa a barra até ao queixo com o peito para cima.', 'Sobe devagar até esticar os braços.'] },
    { b: 'maq', n: 'Remada sentada na polia', img: 'Seated_Cable_Rows', s: 3, r: [10, 12], d: 60, como: ['Costas direitas, joelhos ligeiramente fletidos.', 'Puxa a pega até ao umbigo e junta as omoplatas.', 'Não balances o tronco.'] },
    { b: 'maq', n: 'Peck deck invertido (deltoide posterior)', img: 'Reverse_Machine_Flyes', s: 3, r: [12, 15], d: 45, como: ['Sentado de frente para a máquina, peito no apoio.', 'Abre os braços para trás com os cotovelos quase esticados.', 'Bom para a postura e os ombros.'] },
    { b: 'maq', n: 'Máquina de bíceps', img: 'Machine_Bicep_Curl', s: 3, r: [12, 15], d: 45, como: ['Braços apoiados, cotovelos alinhados com o eixo.', 'Sobe a contrair o bíceps.', 'Desce devagar até quase esticar.'] },
    { b: 'cardio', n: 'Remo: intervalos', img: 'Rowing_Stationary', s: 1, r: [10, 10], d: 60, plano: '5 × (1 min forte + 1 min leve)', como: ['Ordem: pernas → tronco → braços. No regresso ao contrário.', 'A força vem das pernas, não dos braços.', 'Costas direitas durante todo o movimento.'] },
  ]},
  { id: 'D', n: 'D · Corpo inteiro e core', foco: 'Corpo todo + caminhada inclinada', ex: [
    { b: 'func', n: 'Step-up com elevação do joelho', img: 'Step-up_with_Knee_Raise', s: 3, r: [40, 40], d: 20, como: ['Sobe a um banco ou caixa com uma perna.', 'Lá em cima, leva o outro joelho ao peito.', 'Desce controlado; troca de perna a meio dos 40 s.'] },
    { b: 'func', n: 'Prancha lateral', img: 'Side_Bridge', s: 3, r: [40, 40], d: 20, como: ['Apoiado no antebraço, corpo de lado em linha reta.', 'Anca levantada, sem deixar cair.', '20 s de cada lado.'] },
    { b: 'func', n: 'Ponte de glúteos', img: 'Butt_Lift_Bridge', s: 3, r: [40, 40], d: 60, como: ['Deitado, joelhos fletidos e pés no chão.', 'Sobe a anca a apertar os glúteos, pausa 1 s.', 'Desce sem pousar totalmente.'] },
    { b: 'maq', n: 'Máquina de peito inclinado', img: 'Leverage_Incline_Chest_Press', s: 3, r: [10, 12], d: 60, big: true, como: ['Pegas à altura da parte de cima do peito.', 'Empurra para cima e para a frente.', 'Volta devagar.'] },
    { b: 'maq', n: 'Máquina de remada', img: 'Leverage_Iso_Row', s: 3, r: [10, 12], d: 60, como: ['Peito encostado ao apoio.', 'Puxa os cotovelos para trás e junta as omoplatas.', 'Estica os braços devagar.'] },
    { b: 'maq', n: 'Pallof press na polia', img: 'Pallof_Press', s: 3, r: [12, 12], d: 45, como: ['De lado para a polia, pega junto ao peito.', 'Estica os braços à frente sem deixar o tronco rodar.', '12 de cada lado.'] },
    { b: 'maq', n: 'Máquina de abdominais', img: 'Ab_Crunch_Machine', s: 3, r: [12, 15], d: 45, como: ['Enrola o tronco com os abdominais, não com os braços.', 'Expira ao fechar.', 'Volta devagar.'] },
    { b: 'cardio', n: 'Passadeira: caminhada inclinada', img: 'Walking_Treadmill', s: 1, r: [10, 10], d: 30, plano: '10–12 min a 5–6 km/h com 8–12 % de inclinação, sem te agarrares', como: ['Passo firme, tronco direito.', 'Não te agarres às pegas (gastas muito menos).', 'Ótimo para queimar gordura sem cansar as pernas para o futebol.'] },
  ]},
];
const BLOCOS = {
  func: { t: '1 · Circuito funcional', info: 'Faz os 3 exercícios seguidos: 40 s de trabalho e 20 s de pausa. No fim de cada volta descansa 1 min. Faz 3 voltas.' },
  maq: { t: '2 · Máquinas', info: '3 séries por máquina. Escolhe um peso que te deixe 1–2 repetições "na reserva".' },
  cardio: { t: '3 · Cardio para queimar gordura', info: 'Fecha o treino aqui: é aqui que gastas mais calorias.' },
};
// Alternativas por exercício (chave = foto do original). A primeira é a recomendada (a mais parecida).
const ALT = {
  Pushups: [
    { img: 'Incline_Push-Up', n: 'Flexões inclinadas (mãos no banco)', por: 'Mesmo movimento, mais fácil', como: ['Mãos num banco ou barra, corpo em linha reta.', 'Desce o peito até ao banco e empurra.', 'Quanto mais baixo o apoio, mais difícil.'] },
    { img: 'Push-Up_Wide', n: 'Flexões com mãos afastadas', por: 'Mais peito, mais exigente', como: ['Mãos bem mais abertas que os ombros.', 'Desce controlado até perto do chão.', 'Corpo firme, sem deixar a anca cair.'] },
  ],
  Mountain_Climbers: [
    { img: 'Air_Bike', n: 'Abdominal bicicleta', por: 'Core e ritmo, sem apoio nos pulsos', como: ['Deitado, mãos atrás da cabeça, pernas no ar.', 'Leva o cotovelo ao joelho oposto, alternando.', 'Lombar sempre encostada ao chão.'] },
    { img: 'Star_Jump', n: 'Saltos em estrela', por: 'Mais cardio', como: ['Agacha ligeiramente e salta abrindo braços e pernas.', 'Aterra suave.', 'Ritmo constante.'] },
  ],
  Star_Jump: [
    { img: 'Rope_Jumping', n: 'Saltar à corda', por: 'Cardio equivalente', como: ['Saltos baixos na ponta dos pés.', 'Roda a corda com os pulsos, não com os braços.', 'Se falhares, continua logo.'] },
    { img: 'Freehand_Jump_Squat', n: 'Agachamento com salto', por: 'Mais pernas, mais intenso', como: ['Agacha até meio e salta explosivo.', 'Aterra suave e encadeia.', 'Joelhos na direção dos pés.'] },
  ],
  Leverage_Chest_Press: [
    { img: 'Machine_Bench_Press', n: 'Supino na máquina (deitado)', por: 'Outra máquina, mesmo músculo', como: ['Pegas à altura do meio do peito.', 'Empurra sem trancar os cotovelos.', 'Volta devagar.'] },
    { img: 'Dumbbell_Bench_Press', n: 'Supino com halteres', por: 'Se as máquinas estiverem ocupadas', como: ['Deitado no banco, halteres à altura do peito.', 'Empurra para cima e junta-os no topo.', 'Desce controlado (2 s).'] },
    { img: 'Cable_Chest_Press', n: 'Press de peito na polia (em pé)', por: 'Polia, mais estabilidade', como: ['De costas para a polia, um pé à frente.', 'Empurra as pegas à frente do peito.', 'Volta devagar sem perder a postura.'] },
  ],
  Machine_Shoulder_Military_Press: [
    { img: 'Leverage_Shoulder_Press', n: 'Outra máquina de ombros', por: 'Mesmo movimento', como: ['Costas apoiadas, pegas à altura dos ombros.', 'Empurra para cima sem arquear.', 'Desce controlado.'] },
    { img: 'Dumbbell_Shoulder_Press', n: 'Press de ombros com halteres', por: 'Sem máquina', como: ['Sentado com encosto, halteres à altura das orelhas.', 'Empurra para cima até quase esticar.', 'Desce devagar.'] },
    { img: 'Seated_Cable_Shoulder_Press', n: 'Press de ombros na polia', por: 'Polia', como: ['Sentado entre as polias.', 'Empurra as pegas para cima.', 'Desce até à altura do queixo.'] },
  ],
  Butterfly: [
    { img: 'Flat_Bench_Cable_Flyes', n: 'Aberturas na polia (deitado)', por: 'Mesmo movimento, na polia', como: ['Deitado num banco entre as polias.', 'Cotovelos ligeiramente fletidos, junta as mãos por cima do peito.', 'Abre devagar.'] },
    { img: 'Dumbbell_Flyes', n: 'Aberturas com halteres', por: 'Sem máquina', como: ['Deitado, halteres por cima do peito.', 'Abre os braços em arco até à linha do peito.', 'Fecha a apertar o peito.'] },
  ],
  'Triceps_Pushdown_-_Rope_Attachment': [
    { img: 'Triceps_Pushdown', n: 'Tríceps na polia com barra', por: 'Mesma polia, outro acessório', como: ['Cotovelos colados ao corpo.', 'Empurra a barra até esticar.', 'Sobe controlado.'] },
    { img: 'Machine_Triceps_Extension', n: 'Máquina de tríceps', por: 'Se a polia estiver ocupada', como: ['Braços apoiados, cotovelos alinhados com o eixo.', 'Estica os braços.', 'Volta devagar.'] },
    { img: 'Dip_Machine', n: 'Máquina de dips (fundos)', por: 'Mais carga', como: ['Tronco direito, cotovelos para trás.', 'Empurra as pegas para baixo.', 'Sobe devagar.'] },
  ],
  Bicycling_Stationary: [
    { img: 'Recumbent_Bike', n: 'Bicicleta reclinada: HIIT', por: 'Mesmo plano, mais confortável', plano: '2 min leve → 6 × (30 s a fundo + 60 s leve) → 1 min a abrandar', como: ['Banco ajustado para o joelho quase esticar.', 'Costas apoiadas.', 'Nos 30 s, resistência alta.'] },
    { img: 'Running_Treadmill', n: 'Passadeira: intervalos', por: 'Sem bicicleta livre', plano: '2 min a andar → 6 × (30 s a correr + 60 s a andar) → 1 min a andar', como: ['Começa devagar.', 'Nos 30 s corre a um ritmo forte.', 'Não te agarres às pegas.'] },
  ],
  Goblet_Squat: [
    { img: 'Dumbbell_Squat', n: 'Agachamento com halteres', por: 'Sem kettlebell', kg: true, como: ['Um haltere em cada mão, ao lado do corpo.', 'Desce com o peito para cima.', 'Empurra com os calcanhares.'] },
    { img: 'Bodyweight_Squat', n: 'Agachamento sem peso', por: 'Mais rápido, sem material', como: ['Braços à frente.', 'Desce até as coxas ficarem paralelas.', 'Ritmo rápido mas controlado.'] },
  ],
  Bodyweight_Walking_Lunge: [
    { img: 'Split_Squats', n: 'Afundos no sítio', por: 'Pouco espaço', como: ['Um pé à frente e outro atrás, fixos.', 'Desce o joelho de trás até perto do chão.', 'Troca de perna a meio dos 40 s.'] },
    { img: 'Dumbbell_Lunges', n: 'Afundos com halteres', por: 'Mais difícil', kg: true, como: ['Halteres ao lado do corpo.', 'Passo à frente e desce.', 'Volta e troca de perna.'] },
  ],
  Plank: [
    { img: 'Dead_Bug', n: 'Dead bug', por: 'Core sem apoiar os cotovelos', como: ['Deitado, braços para cima, joelhos a 90°.', 'Estica braço e perna opostos devagar.', 'Lombar no chão.'] },
    { img: 'Side_Bridge', n: 'Prancha lateral', por: 'Trabalha os oblíquos', como: ['Apoiado no antebraço, de lado.', 'Anca levantada.', '20 s de cada lado.'] },
  ],
  Leg_Press: [
    { img: 'Hack_Squat', n: 'Hack squat (máquina)', por: 'Outra máquina, mesmos músculos', como: ['Costas e ombros apoiados.', 'Desce até 90° nos joelhos.', 'Empurra com os pés inteiros.'] },
    { img: 'Smith_Machine_Squat', n: 'Agachamento na Smith', por: 'Se as máquinas estiverem ocupadas', como: ['Barra nos trapézios, pés ligeiramente à frente.', 'Desce até as coxas ficarem paralelas.', 'Sobe a empurrar o chão.'] },
    { img: 'Goblet_Squat', n: 'Agachamento goblet pesado', por: 'Só com uma kettlebell ou haltere', como: ['Peso junto ao peito.', 'Desce fundo com o peito para cima.', 'Sobe controlado.'] },
  ],
  Seated_Leg_Curl: [
    { img: 'Lying_Leg_Curls', n: 'Curl femoral deitado', por: 'Outra máquina, mesmo músculo', como: ['Deitado de barriga para baixo, rolo nos calcanhares.', 'Puxa até perto dos glúteos.', 'Desce devagar.'] },
    { img: 'Standing_Leg_Curl', n: 'Curl femoral em pé', por: 'Uma perna de cada vez', como: ['Rolo atrás do tornozelo.', 'Dobra o joelho sem mexer a anca.', '10–12 de cada perna.'] },
    { img: 'Stiff-Legged_Dumbbell_Deadlift', n: 'Peso morto com halteres', por: 'Sem máquina', como: ['Halteres à frente das coxas.', 'Anca para trás, costas direitas, joelhos quase esticados.', 'Sobe a apertar os glúteos.'] },
  ],
  Leg_Extensions: [
    { img: 'Single-Leg_Leg_Extension', n: 'Extensão de pernas, uma de cada vez', por: 'Mesma máquina, corrige desequilíbrios', como: ['Uma perna de cada vez.', 'Estica e aperta 1 s.', 'Desce controlado.'] },
    { img: 'Dumbbell_Step_Ups', n: 'Step-ups com halteres', por: 'Sem máquina', como: ['Sobe a um banco com uma perna.', 'Empurra com o calcanhar de cima.', 'Desce devagar e troca.'] },
  ],
  Standing_Calf_Raises: [
    { img: 'Calf_Press_On_The_Leg_Press_Machine', n: 'Gémeos na prensa', por: 'Usa a leg press', como: ['Só as pontas dos pés na plataforma.', 'Empurra com a ponta dos pés.', 'Volta até sentir esticar.'] },
    { img: 'Seated_Calf_Raise', n: 'Gémeos sentado', por: 'Outra máquina', como: ['Apoio em cima dos joelhos.', 'Sobe os calcanhares ao máximo.', 'Desce devagar.'] },
  ],
  Elliptical_Trainer: [
    { img: 'Stairmaster', n: 'Escadas (stairmaster)', por: 'Ritmo constante, gasta mais', plano: '10 min a ritmo moderado e constante', como: ['Passos completos, tronco direito.', 'Não te apoies com o peso nas pegas.', 'Ritmo em que ainda consegues falar.'] },
    { img: 'Walking_Treadmill', n: 'Passadeira: caminhada inclinada', por: 'Baixo impacto', plano: '10 min a 5–6 km/h com 8–10 % de inclinação', como: ['Passo firme.', 'Sem te agarrares.', 'Mesmo ritmo durante todo o tempo.'] },
    { img: 'Recumbent_Bike', n: 'Bicicleta reclinada', por: 'Mais leve para as pernas', plano: '10 min a ritmo moderado', como: ['Costas apoiadas.', 'Resistência média.', 'Ritmo constante.'] },
  ],
  'One-Arm_Kettlebell_Swings': [
    { img: 'Vertical_Swing', n: 'Swing com haltere', por: 'Sem kettlebell', kg: true, como: ['Segura um haltere com as duas mãos.', 'Anca para trás e depois à frente com força.', 'O haltere sobe até ao peito.'] },
    { img: 'Kettlebell_Dead_Clean', n: 'Clean com kettlebell', por: 'Mais técnico', kg: true, como: ['Kettlebell no chão entre os pés.', 'Puxa com a anca e apanha-a junto ao ombro.', 'Alterna os braços.'] },
  ],
  Freehand_Jump_Squat: [
    { img: 'Bodyweight_Squat', n: 'Agachamento rápido sem salto', por: 'Sem impacto nos joelhos', como: ['Desce até as coxas ficarem paralelas.', 'Sobe rápido.', 'Ritmo constante.'] },
    { img: 'Split_Jump', n: 'Afundos com salto', por: 'Mais intenso', como: ['Posição de afundo.', 'Salta e troca de perna no ar.', 'Aterra suave.'] },
  ],
  Dead_Bug: [
    { img: 'Plank', n: 'Prancha', por: 'Core clássico', como: ['Antebraços no chão.', 'Corpo em linha reta.', 'Aperta abdominais e glúteos.'] },
    { img: 'Reverse_Crunch', n: 'Abdominal invertido', por: 'Abdominal inferior', como: ['Deitado, joelhos fletidos no ar.', 'Leva os joelhos ao peito e levanta a anca.', 'Desce devagar.'] },
  ],
  'Wide-Grip_Lat_Pulldown': [
    { img: 'Close-Grip_Front_Lat_Pulldown', n: 'Puxada com pega fechada', por: 'Mesma máquina, outra pega', como: ['Pega à largura dos ombros.', 'Puxa até ao peito.', 'Sobe devagar.'] },
    { img: 'Leverage_High_Row', n: 'Máquina de puxada (high row)', por: 'Se a polia estiver ocupada', como: ['Peito no apoio.', 'Puxa as pegas para baixo e para trás.', 'Volta devagar.'] },
  ],
  Seated_Cable_Rows: [
    { img: 'Leverage_Iso_Row', n: 'Máquina de remada', por: 'Mesmo movimento, outra máquina', como: ['Peito no apoio.', 'Puxa os cotovelos para trás.', 'Junta as omoplatas.'] },
    { img: 'One-Arm_Dumbbell_Row', n: 'Remada com haltere (1 braço)', por: 'Sem máquina', como: ['Joelho e mão no banco.', 'Puxa o haltere até à anca.', 'Desce devagar. 10–12 por braço.'] },
    { img: 'Seated_One-arm_Cable_Pulley_Rows', n: 'Remada na polia, 1 braço', por: 'Corrige desequilíbrios', como: ['Sentado, uma pega.', 'Puxa até à cintura sem rodar o tronco.', 'Troca de braço.'] },
  ],
  Reverse_Machine_Flyes: [
    { img: 'Face_Pull', n: 'Face pull na polia', por: 'Mesmos músculos, melhor para os ombros', como: ['Corda na polia alta.', 'Puxa até à cara, cotovelos altos.', 'Volta devagar.'] },
    { img: 'Cable_Rear_Delt_Fly', n: 'Aberturas invertidas na polia', por: 'Polia', como: ['Polias cruzadas à altura dos ombros.', 'Abre os braços para trás.', 'Controla o regresso.'] },
  ],
  Machine_Bicep_Curl: [
    { img: 'Standing_Biceps_Cable_Curl', n: 'Curl de bíceps na polia', por: 'Tensão constante', como: ['Polia baixa, barra curta.', 'Cotovelos colados ao corpo.', 'Sobe e desce devagar.'] },
    { img: 'Dumbbell_Bicep_Curl', n: 'Curl com halteres', por: 'Sem máquina', como: ['Halteres ao lado do corpo.', 'Sobe rodando as palmas para cima.', 'Sem balançar o tronco.'] },
    { img: 'Hammer_Curls', n: 'Curl martelo', por: 'Também trabalha o antebraço', como: ['Palmas viradas uma para a outra.', 'Sobe sem mexer os cotovelos.', 'Desce devagar.'] },
  ],
  Rowing_Stationary: [
    { img: 'Bicycling_Stationary', n: 'Bicicleta: intervalos', por: 'Mesmo plano', plano: '5 × (1 min forte + 1 min leve)', como: ['Resistência alta no minuto forte.', 'Leve no minuto de recuperação.', 'Joelho quase esticado em baixo.'] },
    { img: 'Running_Treadmill', n: 'Passadeira: intervalos', por: 'Mais intenso', plano: '5 × (1 min a correr + 1 min a andar)', como: ['Corre a um ritmo forte no minuto rápido.', 'Anda depressa a recuperar.', 'Sem te agarrares.'] },
  ],
  'Step-up_with_Knee_Raise': [
    { img: 'Dumbbell_Step_Ups', n: 'Step-ups com halteres', por: 'Mais força', kg: true, como: ['Halteres na mão, sobe ao banco.', 'Empurra com o calcanhar.', 'Troca de perna a meio.'] },
    { img: 'Bodyweight_Walking_Lunge', n: 'Afundos a andar', por: 'Sem banco', como: ['Passo largo à frente.', 'Desce o joelho de trás.', 'Avança com a outra perna.'] },
  ],
  Side_Bridge: [
    { img: 'Plank', n: 'Prancha', por: 'Core clássico', como: ['Antebraços no chão.', 'Corpo em linha reta.', 'Aperta abdominais.'] },
    { img: 'Dead_Bug', n: 'Dead bug', por: 'Mais fácil para os ombros', como: ['Deitado, braços para cima.', 'Estica braço e perna opostos.', 'Lombar no chão.'] },
  ],
  Butt_Lift_Bridge: [
    { img: 'Single_Leg_Glute_Bridge', n: 'Ponte de glúteos com uma perna', por: 'Mais difícil', como: ['Uma perna esticada no ar.', 'Sobe a anca com a outra.', 'Troca a meio dos 40 s.'] },
    { img: 'Split_Squats', n: 'Afundos no sítio', por: 'Em pé', como: ['Um pé à frente e outro atrás.', 'Desce o joelho de trás.', 'Troca de perna a meio.'] },
  ],
  Leverage_Incline_Chest_Press: [
    { img: 'Smith_Machine_Incline_Bench_Press', n: 'Supino inclinado na Smith', por: 'Mesmo ângulo', como: ['Banco a 30°, barra à altura da parte de cima do peito.', 'Empurra para cima.', 'Desce controlado.'] },
    { img: 'Incline_Dumbbell_Press', n: 'Supino inclinado com halteres', por: 'Sem máquina', como: ['Banco a 30°.', 'Empurra os halteres para cima e junta-os.', 'Desce até ao peito.'] },
  ],
  Leverage_Iso_Row: [
    { img: 'Seated_Cable_Rows', n: 'Remada sentada na polia', por: 'Mesmo movimento', como: ['Costas direitas.', 'Puxa até ao umbigo.', 'Junta as omoplatas.'] },
    { img: 'One-Arm_Dumbbell_Row', n: 'Remada com haltere (1 braço)', por: 'Sem máquina', como: ['Joelho e mão no banco.', 'Puxa até à anca.', 'Troca de braço.'] },
  ],
  Pallof_Press: [
    { img: 'Side_Bridge', n: 'Prancha lateral', por: 'Sem polia, mesmo objetivo', como: ['Apoiado no antebraço, de lado.', 'Anca levantada.', '20–30 s de cada lado.'] },
    { img: 'Dead_Bug', n: 'Dead bug', por: 'Estabilidade do core', como: ['Deitado, braços para cima.', 'Estica braço e perna opostos.', '12 de cada lado.'] },
  ],
  Ab_Crunch_Machine: [
    { img: 'Cable_Crunch', n: 'Abdominal na polia (ajoelhado)', por: 'Com carga, na polia', como: ['Ajoelhado, corda junto à cabeça.', 'Enrola o tronco para baixo.', 'Volta devagar.'] },
    { img: 'Reverse_Crunch', n: 'Abdominal invertido', por: 'Sem máquina', como: ['Deitado, joelhos ao peito.', 'Levanta a anca do chão.', 'Desce devagar.'] },
    { img: 'Crunches', n: 'Abdominais clássicos', por: 'Sem material', como: ['Deitado, joelhos fletidos.', 'Sobe os ombros do chão.', 'Não puxes a cabeça.'] },
  ],
  Walking_Treadmill: [
    { img: 'Stairmaster', n: 'Escadas (stairmaster)', por: 'Gasta ainda mais', plano: '10 min a ritmo moderado', como: ['Passos completos.', 'Sem te apoiares nas pegas.', 'Ritmo constante.'] },
    { img: 'Step_Mill', n: 'Step mill', por: 'Parecido com escadas', plano: '10 min a ritmo moderado', como: ['Tronco direito.', 'Passos completos.', 'Ritmo constante.'] },
    { img: 'Elliptical_Trainer', n: 'Elíptica', por: 'Baixo impacto', plano: '10–12 min a ritmo moderado', como: ['Postura direita.', 'Usa os braços.', 'Ritmo constante.'] },
  ],
};

// Peças para montares o teu pequeno-almoço habitual (quantidade por unidade).
const PEQ_ITENS = [
  { id: 'cafe', n: 'Café (sem açúcar)', ing: {} },
  { id: 'acucar', n: 'Pacote de açúcar', ing: { acucar: 6 } },
  { id: 'galao', n: 'Galão / meia de leite', ing: { leite: 200 } },
  { id: 'leite', n: 'Copo de leite', ing: { leite: 250 } },
  { id: 'pao_mant', n: 'Pão com manteiga', ing: { pao: 60, manteiga: 8 } },
  { id: 'pao_fiambre', n: 'Pão com fiambre', ing: { pao: 60, fiambre: 30 } },
  { id: 'pao_queijo', n: 'Pão com queijo', ing: { pao: 60, queijo: 25 } },
  { id: 'tosta', n: 'Tosta mista', ing: { pao: 70, fiambre: 30, queijo: 25, manteiga: 5 } },
  { id: 'torradas', n: 'Torradas com manteiga (2 fatias)', ing: { pao: 70, manteiga: 12 } },
  { id: 'torrada_compota', n: 'Torrada com compota (sem açúcares adicionados)', ing: { pao: 50, compota: 20 } },
  { id: 'pao_int', n: 'Pão integral simples', ing: { pao_int: 60 } },
  { id: 'cereais', n: 'Taça de cereais com leite', ing: { cereais: 40, leite: 200 } },
  { id: 'aveia', n: 'Papas de aveia com leite', ing: { aveia: 50, leite: 200 } },
  { id: 'iogurte', n: 'Iogurte natural', ing: { iog_nat: 125 } },
  { id: 'skyr', n: 'Skyr', ing: { iogurte: 150 } },
  { id: 'ovos', n: 'Ovos mexidos (2)', ing: { ovos: 120, azeite: 3 } },
  { id: 'fruta', n: 'Peça de fruta', ing: { maca: 150 } },
  { id: 'sumo', n: 'Sumo de laranja (copo)', ing: { sumo: 200 } },
  { id: 'croissant', n: 'Croissant', ing: { croissant: 60 } },
  { id: 'pastel', n: 'Bolo / pastel', ing: { pastel: 75 } },
  { id: 'bolachas', n: 'Bolachas Maria (4)', ing: { bolacha: 26 } },
  { id: 'amendoim', n: 'Colher de manteiga de amendoim', ing: { manteiga_amend: 15 } },
];

// Receitas passo a passo (tempo total em minutos). As quantidades vêm das doses calculadas na app.
const PASSOS = {
  r1: { t: 30, p: ['Tempera o frango com sal, alho picado, sumo de limão e um fio de azeite. Deixa 10 min a marinar.', 'Coze o arroz: 2 partes de água com sal para 1 de arroz, 15 min em lume brando com tampa.', 'Aquece bem a grelhadora ou frigideira antiaderente e grelha o frango 5–6 min de cada lado, até não estar rosado por dentro.', 'Lava e corta a alface e o tomate. Tempera com o resto do azeite, vinagre e sal.', 'Deixa o frango descansar 2 min antes de cortar e serve com o arroz e a salada.'] },
  r2: { t: 35, p: ['Pica a cebola e o alho e rala a cenoura.', 'Refoga no azeite em lume médio durante 5 min, até a cebola ficar macia.', 'Junta a carne picada e mexe com uma colher de pau para a soltar, até perder a cor rosada (5 min).', 'Junta o tomate pelado, sal, pimenta e orégãos. Tapa e deixa apurar 15 min em lume brando.', 'Entretanto coze a massa em água abundante com sal, o tempo indicado no pacote. Escorre e serve com o molho por cima.'] },
  r3: { t: 40, p: ['Corta a batata em palha fina, envolve em metade do azeite e leva ao forno a 200 °C durante 20–25 min, mexendo a meio, até ficar estaladiça.', 'Desfia o bacalhau demolhado, tirando peles e espinhas.', 'Corta a cebola às meias-luas e refoga no resto do azeite até ficar alourada.', 'Junta o bacalhau e deixa 3 min. Junta a batata palha.', 'Bate os ovos com pimenta, deita por cima e mexe em lume brando só até ficarem cremosos. Serve com salsa picada e azeitonas.'] },
  r4: { t: 40, p: ['Liga o forno a 200 °C. Descasca a batata-doce e corta em cubos.', 'Espalha a batata-doce num tabuleiro com metade do azeite, sal e pimenta. Forno durante 25 min.', 'Tempera o salmão com sal, limão e ervas (endro ou salsa). Separa os brócolos em raminhos.', 'Aos 25 min, junta o salmão e os brócolos ao tabuleiro, rega com o resto do azeite e volta ao forno 12–15 min.', 'O salmão está pronto quando se separa em lascas com o garfo.'] },
  r5: { t: 45, p: ['Coze as coxas de frango em água com sal, louro e meia cebola durante 20 min. Guarda o caldo.', 'Tira a pele e os ossos e desfia o frango.', 'Pica a cebola e corta o chouriço às rodelas finas. Refoga no azeite 5 min.', 'Junta o arroz, envolve 1 min e acrescenta o caldo (2,5 partes por cada parte de arroz).', 'Aos 10 min junta as ervilhas e o frango. Deixa mais 5–7 min até o arroz ficar malandrinho. Serve logo.'] },
  r6: { t: 45, p: ['Corta o peru em cubos e tempera com sal, alho e colorau.', 'Pica a cebola e corta o chouriço às rodelas. Refoga no azeite 5 min.', 'Junta o peru e deixa alourar 5 min. Junta a cenoura às rodelas e um copo de água; tapa e coze 10 min.', 'Junta a couve cortada em tiras e o feijão escorrido. Deixa mais 10 min até a couve estar macia.', 'Coze o arroz à parte (15 min) e serve com a feijoada.'] },
  r7: { t: 30, p: ['Descasca as batatas e as cenouras e põe-nas a cozer em água com sal.', 'Passados 10 min junta os ovos (com casca) e os brócolos.', 'Nos últimos 8 min junta as postas de pescada.', 'Escorre tudo com cuidado para a pescada não se desfazer. Descasca os ovos.', 'Serve e tempera no prato com azeite, alho picado e um pouco de vinagre.'] },
  r8: { t: 75, p: ['Na véspera ou 1 h antes, esfrega o lombo com alho esmagado, sal, pimenta, colorau, louro e um pouco de vinho branco.', 'Liga o forno a 190 °C. Põe o lombo num tabuleiro com as batatas descascadas e metade do azeite.', 'Assa 50–60 min, regando com o molho de vez em quando.', 'Para o esparregado: salteia os espinafres em alho e no resto do azeite até murcharem, tempera com sal e um pouco de vinagre.', 'Deixa o lombo descansar 5 min antes de o fatiar.'] },
  r9: { t: 35, p: ['Pica a cebola, corta a courgette e a cenoura em cubos pequenos.', 'Refoga a cebola no azeite 3 min, junta 1–2 colheres de caril em pó e mexe 1 min.', 'Junta a cenoura e a courgette, o tomate pelado e meio copo de água. Tapa e coze 10 min.', 'Junta o grão escorrido e os espinafres e deixa mais 5 min. Acerta o sal.', 'Coze o arroz à parte (15 min) e serve com o caril.'] },
  r10: { t: 30, p: ['Coze o arroz (15 min).', 'Tempera os bifes de peru com sal, alho e pimenta e grelha 3–4 min de cada lado. Reserva.', 'Na mesma frigideira, salteia a cebola às meias-luas e os cogumelos laminados no azeite, 6–8 min.', 'Junta um pouco de água ou vinho branco e raspa o fundo para fazer molho.', 'Serve os bifes com os cogumelos por cima, o arroz e a salada.'] },
  r11: { t: 40, p: ['Liga o forno a 200 °C. Corta a batata-doce em gomos com casca, tempera com azeite, sal e colorau e leva ao forno 30 min.', 'Tempera a carne picada com sal, pimenta e alho picado e molda hambúrgueres com 2 cm de espessura.', 'Grelha os hambúrgueres em frigideira bem quente 4 min de cada lado.', 'Corta a alface e o tomate.', 'Serve o hambúrguer no prato (sem pão) com os gomos e a salada.'] },
  r12: { t: 35, p: ['Coze as batatas com casca em água com sal (20 min).', 'Tempera a dourada (inteira ou em filetes) com sal grosso.', 'Grelha a dourada 6–8 min de cada lado (filetes: 3–4 min).', 'Coze o feijão-verde 8 min em água com sal.', 'Serve com azeite e alho picado por cima.'] },
  r13: { t: 25, p: ['Põe água a ferver com sal para a massa.', 'Pica a cebola e o alho e refoga no azeite 3 min.', 'Junta o tomate pelado, sal, pimenta e orégãos e deixa apurar 10 min enquanto a massa coze.', 'Escorre o atum e junta-o ao molho no último minuto, só para aquecer.', 'Escorre a massa, mistura com o molho e serve.'] },
  r14: { t: 20, p: ['Lamina os cogumelos e corta o pimento em tiras.', 'Salteia os cogumelos e o pimento no azeite 5 min, junta os espinafres até murcharem.', 'Bate os ovos com sal e pimenta e deita sobre os legumes em lume médio-baixo.', 'Espalha o queijo fresco às migalhas por cima e dobra a omelete quando estiver quase firme.', 'Serve com a salada e o pão.'] },
  r15: { t: 25, p: ['Corta o frango e o pimento em tiras. Tempera o frango com sal, colorau e alho.', 'Salteia o frango no azeite 6 min e junta o pimento mais 3 min.', 'Molho: mistura o iogurte com alho picado, orégãos, sal e umas gotas de limão.', 'Aquece as tortilhas 20 s de cada lado numa frigideira seca.', 'Recheia com alface, tomate, frango e molho e enrola.'] },
  r16: { t: 30, p: ['Coze o arroz (15 min).', 'Corta a vaca em tiras finas e tempera com sal e pimenta. Salteia em lume forte no azeite 2–3 min e reserva.', 'Na mesma frigideira, refoga a cebola e os cogumelos laminados 6 min.', 'Volta a juntar a carne, 1 colher de mostarda e 1 de colorau.', 'Desliga o lume e junta o iogurte, mexendo (não pode ferver, senão talha). Serve com o arroz.'] },
  r17: { t: 25, p: ['Coze o arroz (15 min) e reserva.', 'Descasca o camarão se necessário. Pica o alho e corta o pimento em cubos.', 'Salteia o alho no azeite 30 s, junta o camarão e deixa 2 min até ficar rosado.', 'Junta o pimento e as ervilhas, mais 3 min.', 'Junta o arroz, envolve bem, acerta o sal e serve com coentros.'] },
  r18: { t: 40, p: ['Passa as lentilhas por água. Pica a cebola e corta a cenoura em cubos.', 'Refoga a cebola no azeite 3 min, junta a cenoura, o tomate pelado e as lentilhas.', 'Cobre com água (o dobro do volume) e coze 25 min em lume brando, até as lentilhas estarem macias.', 'Entretanto coze o arroz (15 min) e os ovos (10 min).', 'Serve as lentilhas com o arroz e o ovo cozido às metades.'] },
  r19: { t: 60, p: ['Liga o forno a 200 °C.', 'Tempera as coxas com sal, alho esmagado, colorau, louro e um pouco de vinho branco.', 'Corta as batatas em quartos, a cebola em gomos e o pimento em tiras.', 'Junta tudo num tabuleiro, rega com o azeite e mistura.', 'Forno 50 min, virando o frango a meio, até a pele ficar dourada.'] },
  r20: { t: 70, p: ['Coze o polvo numa panela sem água (ele larga a dele) com uma cebola, 40–50 min, até o garfo entrar facilmente.', 'Coze as batatas pequenas com casca 20 min e dá-lhes um murro para abrirem.', 'Coze a couve 8 min.', 'Põe o polvo e as batatas num tabuleiro, rega com o azeite e o alho laminado e leva ao forno a 220 °C durante 10–15 min.', 'Serve com a couve e mais um fio de azeite.'] },
  r21: { t: 25, p: ['Corta o frango em cubos, a courgette e a cenoura em cubos pequenos.', 'Salteia o frango no azeite com sal e cominhos 6 min.', 'Junta a cenoura e a courgette e deixa 5 min. Junta o grão escorrido.', 'Põe o cuscuz numa taça, cobre com o mesmo volume de água a ferver com sal, tapa 5 min e solta com um garfo.', 'Mistura tudo e serve com hortelã ou salsa.'] },
  r22: { t: 25, p: ['Coze o arroz (15 min).', 'Tira os bifes do frigorífico 10 min antes. Tempera com sal e alho.', 'Grelha em frigideira muito quente 2–3 min de cada lado (ao teu gosto).', 'Estrela o ovo em lume baixo com umas gotas de azeite.', 'Serve o bife com o ovo por cima, o arroz e a salada.'] },
  r23: { t: 30, p: ['Coze as batatas em água com sal (20 min).', 'Nos últimos 8 min junta o bacalhau demolhado e os ovos.', 'Aquece o grão escorrido na mesma água durante 2 min.', 'Pica a cebola e a salsa.', 'Serve tudo no prato com cebola picada por cima e tempera com azeite e vinagre.'] },
  r24: { t: 15, p: ['Coze os ovos 10 min e arrefece em água fria.', 'Lava e corta a alface, o tomate e a cebola.', 'Escorre o atum e o grão.', 'Junta tudo numa taça grande com os ovos às rodelas.', 'Tempera com azeite, vinagre, sal e salsa picada.'] },
  r25: { t: 25, p: ['Põe água com sal a ferver e coze a massa.', 'Corta o frango em cubos e salteia no azeite com alho 6 min.', 'Junta os espinafres até murcharem.', 'Junta o queijo fresco e 2–3 colheres da água da massa para ficar cremoso.', 'Mistura com a massa escorrida e serve com pimenta moída.'] },
  r26: { t: 35, p: ['Liga o forno a 200 °C. Corta a batata-doce em cubos, tempera com azeite e sal, forno 25–30 min.', 'Tempera os bifes de peru com sal, alho e limão.', 'Grelha o peru 3–4 min de cada lado.', 'Coze o feijão-verde 5 min e salteia-o 2 min com alho e um fio de azeite.', 'Serve tudo junto.'] },
  r27: { t: 40, p: ['Corta a pescada em pedaços e tempera com sal.', 'Refoga a cebola e o pimento picados no azeite 5 min, junta o tomate pelado e deixa 5 min.', 'Junta o arroz, envolve, e acrescenta água a ferver (3 partes por 1 de arroz).', 'Aos 8 min junta a pescada e mexe com cuidado.', 'Deixa mais 7 min até o arroz estar cozido e ainda com caldo. Serve com coentros.'] },
  r28: { t: 60, p: ['Coze as batatas descascadas 20 min. Escorre e esmaga com o leite quente e sal até fazer puré (sem manteiga).', 'Pica a cebola e rala a cenoura. Refoga no azeite 5 min.', 'Junta a carne picada até perder a cor, depois o tomate pelado. Apura 10 min.', 'Num pirex, põe metade do puré, a carne e cobre com o resto do puré.', 'Forno a 200 °C durante 20 min, até alourar por cima.'] },
};
const PASSOS_SOPA = { t: 40, p: ['Descasca e corta a batata, a cenoura, a abóbora e a cebola.', 'Coze tudo em água com sal (1 litro por cada 4 doses) durante 25 min.', 'Tritura com a varinha mágica.', 'Junta a couve em tirinhas e deixa mais 8 min.', 'Junta o azeite no fim, fora do lume.'] };

// Comida do dia a dia, restaurantes e take-away (valores aproximados por porção) — para os dias sem ementa.
const COMIDAS = [
  // Pratos
  ['Bitoque (bife, ovo, batata frita e arroz)', 950, 50], ['Francesinha com batatas fritas', 1600, 75], ['Francesinha (sem batatas)', 1100, 60],
  ['Prego no pão', 550, 30], ['Bifana no pão', 450, 25], ['Frango assado (¼) com batatas fritas', 900, 50], ['Frango assado (¼) com salada', 450, 45],
  ['Cozido à portuguesa (prato)', 1100, 60], ['Arroz de marisco (prato)', 650, 35], ['Arroz de pato (prato)', 750, 35], ['Bacalhau com natas (prato)', 750, 35],
  ['Bacalhau à Gomes de Sá (prato)', 650, 35], ['Bacalhau assado com batatas a murro', 700, 45], ['Feijoada à transmontana (prato)', 900, 45], ['Lasanha de carne (prato)', 650, 35],
  ['Esparguete à carbonara (prato)', 800, 30], ['Esparguete à bolonhesa (prato)', 650, 32], ['Pizza (1 fatia)', 280, 12], ['Pizza individual inteira', 1100, 45],
  ['Hambúrguer simples (fast food)', 300, 15], ['Menu hambúrguer grande com batatas e refrigerante', 1200, 35], ['Hambúrguer gourmet com batatas', 1100, 45],
  ['Sushi (8 peças)', 350, 14], ['Sushi (16 peças)', 700, 28], ['Kebab / shawarma no pão', 650, 35], ['Wrap de frango (take-away)', 500, 28],
  ['Salada César com frango', 450, 35], ['Salada mista simples', 80, 2], ['Bife grelhado com salada', 450, 45], ['Bife grelhado com batatas fritas', 800, 48],
  ['Peixe grelhado com batata cozida e legumes', 500, 40], ['Sardinhas assadas (5) com batata e salada', 650, 40], ['Churrasco misto (prato)', 1000, 60],
  ['Febras com arroz e batata frita', 900, 40], ['Costeletas de porco com arroz', 750, 40], ['Polvo à lagareiro (prato)', 650, 40], ['Caldeirada de peixe (prato)', 500, 35],
  ['Carne de porco à alentejana (prato)', 850, 45], ['Rojões com batatas (prato)', 900, 45], ['Tripas à moda do Porto (prato)', 700, 40], ['Alheira com ovo e batata frita', 950, 30],
  ['Omelete de queijo e fiambre', 400, 28], ['Tosta mista', 330, 17], ['Cachorro quente', 350, 12], ['Empada de frango', 300, 10],
  ['Batatas fritas (dose)', 350, 4], ['Arroz branco (dose)', 250, 5], ['Puré de batata (dose)', 200, 4],
  // Sopas
  ['Sopa de legumes (tigela)', 120, 3], ['Caldo verde (tigela)', 180, 7], ['Canja (tigela)', 150, 10], ['Sopa da pedra (tigela)', 350, 18],
  // Pão, pastelaria e petiscos
  ['Pão com manteiga', 210, 6], ['Pão simples', 150, 5], ['Croissant', 280, 6], ['Croissant com fiambre e queijo', 400, 17], ['Pastel de nata', 250, 4],
  ['Bola de Berlim', 400, 6], ['Queque', 350, 5], ['Donut', 300, 4], ['Rissol / croquete (1)', 120, 4], ['Pastel de bacalhau (1)', 120, 6], ['Chamuça (1)', 150, 3],
  ['Tremoços (tigela)', 120, 15], ['Amendoins (punhado)', 170, 7], ['Frutos secos (punhado)', 180, 6], ['Batatas fritas de pacote (pequeno)', 250, 3],
  ['Chocolate (1 barra de 50 g)', 250, 3], ['Chocolate (tablete de 100 g)', 540, 7], ['Pipocas (balde pequeno)', 350, 5], ['Queijo (2 fatias)', 140, 10], ['Presunto (3 fatias)', 120, 12],
  // Sobremesas
  ['Bolo de chocolate (fatia)', 400, 5], ['Mousse de chocolate', 300, 5], ['Arroz doce', 250, 6], ['Pudim flan', 250, 6], ['Leite creme', 250, 6],
  ['Gelado (2 bolas)', 250, 4], ['Salame de chocolate (fatia)', 350, 5], ['Bolo-rei (fatia)', 400, 6], ['Peça de fruta', 80, 1], ['Salada de fruta', 120, 1], ['Iogurte', 80, 5],
  // Bebidas
  ['Cerveja (imperial 20 cl)', 85, 1], ['Cerveja (garrafa 33 cl)', 140, 1], ['Vinho tinto ou branco (copo)', 125, 0], ['Sangria (copo)', 150, 0],
  ['Refrigerante (lata 33 cl)', 140, 0], ['Refrigerante zero (lata)', 2, 0], ['Sumo natural (copo)', 110, 1], ['Sumo de pacote (copo)', 100, 0],
  ['Café (sem açúcar)', 2, 0], ['Café com açúcar', 25, 0], ['Galão', 120, 6], ['Gin tónico', 180, 0], ['Whisky (dose)', 100, 0],
].map(([n, k, p], i) => ({ id: 'c' + i, n, k, p }));
