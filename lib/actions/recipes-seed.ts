'use server'

import { db } from '@/lib/db'
import { recipes, recipeIngredients, recipeExchanges } from '@/lib/db/schema'
import { requireRole } from '@/lib/actions/auth'
import { revalidatePath } from 'next/cache'

type SeedIngredient = {
  ingredient_name: string
  quantity: string
  unit: string
  notes?: string
}

type SeedExchange = {
  group_code: string
  exchange_count: number
}

type SeedRecipe = {
  title: string
  description: string
  category: string
  prep_time_minutes: number
  cook_time_minutes: number
  servings: number
  calories_per_serving: string
  protein_per_serving: string
  carbs_per_serving: string
  fat_per_serving: string
  tags: string[]
  is_public: boolean
  instructions: string
  ingredients: SeedIngredient[]
  exchanges: SeedExchange[]
}

const SEED_RECIPES: SeedRecipe[] = [
  // ─── ARGENTINAS COTIDIANAS (21) ──────────────────────────────────────────────
  {
    title: 'Milanesa de pollo al horno',
    description: 'La clásica milanesa argentina en versión al horno: crocante por fuera, jugosa por dentro, sin fritura.',
    category: 'almuerzo',
    prep_time_minutes: 15,
    cook_time_minutes: 25,
    servings: 2,
    calories_per_serving: '320',
    protein_per_serving: '38',
    carbs_per_serving: '18',
    fat_per_serving: '8',
    tags: ['PROT_BG', 'ALM'],
    is_public: true,
    instructions:
      '1. Precalentá el horno a 200 °C y cubrí una placa con papel manteca.\n' +
      '2. Aplaná las pechugas entre film y condimentá con ajo, perejil, sal y pimienta.\n' +
      '3. Pasá cada pechuga por huevo batido y luego por pan rallado con pimentón.\n' +
      '4. Colocá en la placa, rociá con un hilo de aceite y horneá 12 min de cada lado.\n' +
      '5. Serví con ensalada verde o puré de papa.',
    ingredients: [
      { ingredient_name: 'Pechuga de pollo', quantity: '400', unit: 'g' },
      { ingredient_name: 'Pan rallado integral', quantity: '60', unit: 'g' },
      { ingredient_name: 'Huevo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Ajo en polvo', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Pimentón dulce', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Perejil picado', quantity: '2', unit: 'cdas' },
      { ingredient_name: 'Aceite de oliva', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Sal y pimienta', quantity: 'a gusto', unit: '' },
    ],
    exchanges: [
      { group_code: 'PROT_BG', exchange_count: 3 },
      { group_code: 'ALM', exchange_count: 1 },
      { group_code: 'GR', exchange_count: 1 },
    ],
  },
  {
    title: 'Guiso de lentejas',
    description: 'El reconfortante guiso de lentejas con verduras de estación: económico, nutritivo y bien argentino.',
    category: 'almuerzo',
    prep_time_minutes: 15,
    cook_time_minutes: 40,
    servings: 4,
    calories_per_serving: '310',
    protein_per_serving: '18',
    carbs_per_serving: '48',
    fat_per_serving: '5',
    tags: ['LEG', 'VEG', 'ALM'],
    is_public: true,
    instructions:
      '1. Rehogá en aceite: cebolla, ajo, morrón rojo y zanahoria cortados en cubos.\n' +
      '2. Cuando estén blandos, agregá el tomate triturado y cocinás 5 min.\n' +
      '3. Incorporá las lentejas lavadas, papa en cubos y caldo de verduras.\n' +
      '4. Tapá y cociná a fuego bajo 30 min, revolviendo cada tanto.\n' +
      '5. Ajustá sal, pimentón y comino. Servís con pan integral.',
    ingredients: [
      { ingredient_name: 'Lentejas secas', quantity: '300', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'grande' },
      { ingredient_name: 'Morrón rojo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Zanahoria', quantity: '2', unit: 'unidades' },
      { ingredient_name: 'Papa', quantity: '2', unit: 'medianas' },
      { ingredient_name: 'Tomate triturado', quantity: '200', unit: 'g' },
      { ingredient_name: 'Caldo de verduras', quantity: '750', unit: 'ml' },
      { ingredient_name: 'Ajo', quantity: '2', unit: 'dientes' },
      { ingredient_name: 'Pimentón', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Comino', quantity: '1/2', unit: 'cdita' },
      { ingredient_name: 'Aceite de oliva', quantity: '1', unit: 'cda' },
    ],
    exchanges: [
      { group_code: 'LEG', exchange_count: 2 },
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 2 },
      { group_code: 'GR', exchange_count: 1 },
    ],
  },
  {
    title: 'Tarta de verduras sin tapa',
    description: 'Una tarta de verduras saludable con masa integral, rellena de espinaca, zapallitos y queso, sin tapa para reducir calorías.',
    category: 'cena',
    prep_time_minutes: 20,
    cook_time_minutes: 35,
    servings: 6,
    calories_per_serving: '240',
    protein_per_serving: '12',
    carbs_per_serving: '22',
    fat_per_serving: '11',
    tags: ['ALM', 'VEG', 'PROT_BG', 'LD'],
    is_public: true,
    instructions:
      '1. Preparás la masa: mezclá harina integral, sal, aceite y agua fría hasta formar bollo. Dejás reposar 15 min.\n' +
      '2. Rehogás zapallito, cebolla y espinaca; condimentás con sal, pimienta y nuez moscada.\n' +
      '3. En un bol mezclás las verduras con huevos, queso rallado y ricotta.\n' +
      '4. Estirás la masa en molde enmantecado, volcás el relleno.\n' +
      '5. Horneás a 180 °C por 30-35 min hasta dorar.',
    ingredients: [
      { ingredient_name: 'Harina integral', quantity: '200', unit: 'g' },
      { ingredient_name: 'Aceite de oliva', quantity: '3', unit: 'cdas' },
      { ingredient_name: 'Agua fría', quantity: '80', unit: 'ml' },
      { ingredient_name: 'Zapallito verde', quantity: '3', unit: 'unidades' },
      { ingredient_name: 'Espinaca', quantity: '200', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Huevos', quantity: '3', unit: 'unidades' },
      { ingredient_name: 'Queso rallado', quantity: '50', unit: 'g' },
      { ingredient_name: 'Ricotta descremada', quantity: '150', unit: 'g' },
      { ingredient_name: 'Nuez moscada', quantity: 'a gusto', unit: '' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 1.5 },
      { group_code: 'VEG', exchange_count: 2 },
      { group_code: 'PROT_BG', exchange_count: 1 },
      { group_code: 'LD', exchange_count: 0.5 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Budín de pan casero',
    description: 'El postre argentino por excelencia: tierno, aromático, hecho con pan duro y leche. Versión alivianada para el día a día.',
    category: 'merienda',
    prep_time_minutes: 15,
    cook_time_minutes: 45,
    servings: 8,
    calories_per_serving: '210',
    protein_per_serving: '8',
    carbs_per_serving: '32',
    fat_per_serving: '5',
    tags: ['ALM', 'LD', 'FR_AZ'],
    is_public: true,
    instructions:
      '1. Remojás el pan duro en la leche tibia por 15 min hasta ablandar.\n' +
      '2. Mezclás con huevos, azúcar, esencia de vainilla y ralladura de limón.\n' +
      '3. Agregás las pasas de uva.\n' +
      '4. Volcás en molde acaramelado y horneás a baño de María 180 °C por 40-45 min.\n' +
      '5. Dejás enfriar y desmoldás. Servís frío con dulce de leche diet opcional.',
    ingredients: [
      { ingredient_name: 'Pan blanco o integral duro', quantity: '300', unit: 'g' },
      { ingredient_name: 'Leche descremada', quantity: '500', unit: 'ml' },
      { ingredient_name: 'Huevos', quantity: '3', unit: 'unidades' },
      { ingredient_name: 'Azúcar', quantity: '80', unit: 'g' },
      { ingredient_name: 'Esencia de vainilla', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Ralladura de limón', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Pasas de uva', quantity: '50', unit: 'g' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'LD', exchange_count: 0.5 },
      { group_code: 'FR_AZ', exchange_count: 1 },
      { group_code: 'PROT_BG', exchange_count: 0.5 },
    ],
  },
  {
    title: 'Matambre arrollado al horno',
    description: 'El clásico matambre relleno con huevo, zanahoria y morrones, cocinado al horno para una versión más ligera.',
    category: 'cena',
    prep_time_minutes: 25,
    cook_time_minutes: 90,
    servings: 6,
    calories_per_serving: '280',
    protein_per_serving: '32',
    carbs_per_serving: '4',
    fat_per_serving: '14',
    tags: ['PROT_MG', 'VEG'],
    is_public: true,
    instructions:
      '1. Extendés el matambre, condimentás con ajo, perejil, sal y pimienta.\n' +
      '2. Distribuís zanahoria rallada, morrón en tiras, huevos duros y aceitunas.\n' +
      '3. Arrollás firmemente y atás con hilo de cocina.\n' +
      '4. Dorás en sartén de todos lados y pasás a fuente para horno.\n' +
      '5. Cubrís con caldo y horneás tapado a 160 °C por 80-90 min.\n' +
      '6. Dejás enfriar, cortás en rodajas y servís.',
    ingredients: [
      { ingredient_name: 'Matambre de novillo', quantity: '800', unit: 'g' },
      { ingredient_name: 'Zanahoria', quantity: '2', unit: 'unidades' },
      { ingredient_name: 'Morrón rojo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Huevos duros', quantity: '3', unit: 'unidades' },
      { ingredient_name: 'Aceitunas verdes', quantity: '80', unit: 'g' },
      { ingredient_name: 'Ajo', quantity: '3', unit: 'dientes' },
      { ingredient_name: 'Perejil fresco', quantity: '2', unit: 'cdas' },
      { ingredient_name: 'Caldo de carne', quantity: '250', unit: 'ml' },
    ],
    exchanges: [
      { group_code: 'PROT_MG', exchange_count: 3.5 },
      { group_code: 'VEG', exchange_count: 1 },
      { group_code: 'GR', exchange_count: 1 },
    ],
  },
  {
    title: 'Tortilla de papa española',
    description: 'La tortilla de papa, adoptada y amada en Argentina: suave por dentro, dorada por fuera, perfecta fría o caliente.',
    category: 'cena',
    prep_time_minutes: 15,
    cook_time_minutes: 25,
    servings: 4,
    calories_per_serving: '290',
    protein_per_serving: '14',
    carbs_per_serving: '28',
    fat_per_serving: '13',
    tags: ['ALM', 'PROT_BG'],
    is_public: true,
    instructions:
      '1. Cortás las papas en rodajas finas y la cebolla en plumas.\n' +
      '2. En sartén con aceite cocinás papa y cebolla a fuego bajo 15 min hasta ablandar.\n' +
      '3. Escurrís el aceite sobrante y mezclás con los huevos batidos con sal.\n' +
      '4. Volvés a la sartén con poco aceite, cocinás a fuego bajo 8 min.\n' +
      '5. Dás vuelta con un plato y terminás de cocinar 5 min más.',
    ingredients: [
      { ingredient_name: 'Papa', quantity: '500', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'grande' },
      { ingredient_name: 'Huevos', quantity: '5', unit: 'unidades' },
      { ingredient_name: 'Aceite de oliva', quantity: '3', unit: 'cdas' },
      { ingredient_name: 'Sal', quantity: 'a gusto', unit: '' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'PROT_BG', exchange_count: 1.5 },
      { group_code: 'GR', exchange_count: 2 },
    ],
  },
  {
    title: 'Sopa de fideos con pollo',
    description: 'La sopa reconfortante de los días de frío: caldo casero con pollo deshilachado y fideos, una tradición en los hogares argentinos.',
    category: 'cena',
    prep_time_minutes: 10,
    cook_time_minutes: 40,
    servings: 4,
    calories_per_serving: '280',
    protein_per_serving: '22',
    carbs_per_serving: '32',
    fat_per_serving: '6',
    tags: ['ALM', 'PROT_DESGR', 'VEG'],
    is_public: true,
    instructions:
      '1. En olla grande cociná pollo entero o pechuga con agua, cebolla, zanahoria, apio y sal.\n' +
      '2. Cociná 30 min a fuego medio; retirá el pollo, deshilachalo y reservá.\n' +
      '3. Colá el caldo, volvé al fuego y agregá los fideos y las verduras en cubos.\n' +
      '4. Cociná 10 min hasta que los fideos estén al dente.\n' +
      '5. Devolvé el pollo, ajustá sal y perejil fresco. Servís bien caliente.',
    ingredients: [
      { ingredient_name: 'Pechuga de pollo', quantity: '400', unit: 'g' },
      { ingredient_name: 'Fideos para sopa', quantity: '120', unit: 'g' },
      { ingredient_name: 'Zanahoria', quantity: '2', unit: 'unidades' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Apio', quantity: '2', unit: 'ramas' },
      { ingredient_name: 'Papa', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Perejil fresco', quantity: '2', unit: 'cdas' },
    ],
    exchanges: [
      { group_code: 'PROT_DESGR', exchange_count: 2.5 },
      { group_code: 'ALM', exchange_count: 1.5 },
      { group_code: 'VEG', exchange_count: 2 },
    ],
  },
  {
    title: 'Revuelto de acelga y huevos',
    description: 'Clásico rápido de la cocina hogareña argentina: acelga rehogada con ajo y huevos revueltos, ideal para cenas livianas.',
    category: 'cena',
    prep_time_minutes: 10,
    cook_time_minutes: 15,
    servings: 2,
    calories_per_serving: '200',
    protein_per_serving: '14',
    carbs_per_serving: '8',
    fat_per_serving: '12',
    tags: ['VEG', 'PROT_BG'],
    is_public: true,
    instructions:
      '1. Lavás y cortás la acelga en tiras; separás los tallos de las hojas.\n' +
      '2. En sartén con aceite, sofréis ajo y los tallos 3 min.\n' +
      '3. Agregás las hojas, cubrís y cociná 5 min hasta que bajen.\n' +
      '4. Batís los huevos con sal y los vertés sobre la acelga.\n' +
      '5. Revolvés suavemente hasta que cuajen. Servís con pan integral.',
    ingredients: [
      { ingredient_name: 'Acelga', quantity: '1', unit: 'atado grande' },
      { ingredient_name: 'Huevos', quantity: '3', unit: 'unidades' },
      { ingredient_name: 'Ajo', quantity: '2', unit: 'dientes' },
      { ingredient_name: 'Aceite de oliva', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Sal y pimienta', quantity: 'a gusto', unit: '' },
    ],
    exchanges: [
      { group_code: 'VEG', exchange_count: 2 },
      { group_code: 'PROT_BG', exchange_count: 1.5 },
      { group_code: 'GR', exchange_count: 1 },
    ],
  },
  {
    title: 'Arroz con leche casero',
    description: 'El postre nostálgico por excelencia: arroz cocido en leche con canela y limón, suave y cremoso como el de la abuela.',
    category: 'merienda',
    prep_time_minutes: 5,
    cook_time_minutes: 35,
    servings: 4,
    calories_per_serving: '230',
    protein_per_serving: '7',
    carbs_per_serving: '40',
    fat_per_serving: '4',
    tags: ['ALM', 'LD', 'FR_AZ'],
    is_public: true,
    instructions:
      '1. En cacerola cocinás el arroz con agua hasta que esté casi al dente.\n' +
      '2. Agregás la leche caliente, cáscara de limón y canela en rama.\n' +
      '3. Cociná a fuego bajo sin tapar, revolviendo seguido, 20 min.\n' +
      '4. Cuando espese, agregás el azúcar o edulcorante y la esencia de vainilla.\n' +
      '5. Retirás la canela y el limón. Servís frío con canela molida.',
    ingredients: [
      { ingredient_name: 'Arroz blanco', quantity: '150', unit: 'g' },
      { ingredient_name: 'Leche descremada', quantity: '700', unit: 'ml' },
      { ingredient_name: 'Azúcar', quantity: '60', unit: 'g' },
      { ingredient_name: 'Canela en rama', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Cáscara de limón', quantity: '1', unit: 'tira' },
      { ingredient_name: 'Esencia de vainilla', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'LD', exchange_count: 0.5 },
      { group_code: 'FR_AZ', exchange_count: 1 },
    ],
  },
  {
    title: 'Empanadas de carne al horno',
    description: 'Empanadas caseras horneadas, con el relleno jugoso de carne picada, cebolla y huevo duro, sin la grasa de la fritura.',
    category: 'almuerzo',
    prep_time_minutes: 40,
    cook_time_minutes: 20,
    servings: 6,
    calories_per_serving: '310',
    protein_per_serving: '18',
    carbs_per_serving: '30',
    fat_per_serving: '12',
    tags: ['ALM', 'PROT_MG'],
    is_public: true,
    instructions:
      '1. Preparás el relleno: rehogás cebolla, morrón y ajo; agregás carne molida, pimentón, comino y sal; cociná 10 min. Retirás del fuego y agregás huevo duro y aceitunas.\n' +
      '2. Mezclás harina, sal y grasa o manteca fría hasta desmigar; agregás agua fría de a poco hasta obtener masa tierna.\n' +
      '3. Estirás la masa, cortás discos de 12 cm, rellenás y repasás.\n' +
      '4. Pintás con huevo y horneás a 200 °C por 18-20 min.',
    ingredients: [
      { ingredient_name: 'Harina 0000', quantity: '400', unit: 'g' },
      { ingredient_name: 'Carne picada magra', quantity: '400', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '2', unit: 'medianas' },
      { ingredient_name: 'Morrón rojo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Huevos duros', quantity: '2', unit: 'unidades' },
      { ingredient_name: 'Aceitunas verdes', quantity: '60', unit: 'g' },
      { ingredient_name: 'Pimentón dulce', quantity: '2', unit: 'cditas' },
      { ingredient_name: 'Comino', quantity: '1/2', unit: 'cdita' },
      { ingredient_name: 'Aceite de girasol', quantity: '2', unit: 'cdas' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'PROT_MG', exchange_count: 1.5 },
      { group_code: 'VEG', exchange_count: 1 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Locro de maíz y zapallo',
    description: 'El guiso invernal más tradicional de Argentina: maíz blanco, zapallo, porotos y carne, un plato para los días de frío.',
    category: 'almuerzo',
    prep_time_minutes: 20,
    cook_time_minutes: 120,
    servings: 6,
    calories_per_serving: '380',
    protein_per_serving: '22',
    carbs_per_serving: '52',
    fat_per_serving: '8',
    tags: ['ALM', 'LEG', 'PROT_MG', 'VEG'],
    is_public: true,
    instructions:
      '1. Remojás de noche el maíz y los porotos blancos.\n' +
      '2. En olla grande, dorás la carne de cerdo o vacuna cortada en cubos.\n' +
      '3. Agregás el maíz, los porotos, zapallo en cubos grandes, cebolla, morrón y ajo.\n' +
      '4. Cubrís con agua o caldo, herví 10 min y bajás a fuego lento.\n' +
      '5. Cociná 90 min removiendo. Ajustás con pimentón, comino y sal.\n' +
      '6. Servís con grasita colorada opcional.',
    ingredients: [
      { ingredient_name: 'Maíz blanco partido', quantity: '250', unit: 'g' },
      { ingredient_name: 'Porotos blancos', quantity: '150', unit: 'g' },
      { ingredient_name: 'Zapallo criollo', quantity: '400', unit: 'g' },
      { ingredient_name: 'Carne de cerdo magra', quantity: '300', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '2', unit: 'medianas' },
      { ingredient_name: 'Morrón rojo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Ajo', quantity: '3', unit: 'dientes' },
      { ingredient_name: 'Pimentón', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Comino', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 3 },
      { group_code: 'LEG', exchange_count: 1.5 },
      { group_code: 'PROT_MG', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 1 },
    ],
  },
  {
    title: 'Pastel de papas con carne',
    description: 'El pastel de papas: capa de puré dorado encima de un sabroso picadillo de carne y verduras, directo al horno.',
    category: 'cena',
    prep_time_minutes: 25,
    cook_time_minutes: 30,
    servings: 4,
    calories_per_serving: '360',
    protein_per_serving: '26',
    carbs_per_serving: '38',
    fat_per_serving: '10',
    tags: ['ALM', 'PROT_MG', 'VEG'],
    is_public: true,
    instructions:
      '1. Preparás el picadillo: dorás carne picada con cebolla, morrón y ajo. Condimentás con pimentón, comino, sal y pimienta. Agregás aceitunas.\n' +
      '2. Hacés puré con papa hervida, leche y sal; no queda seco.\n' +
      '3. En fuente para horno volcás el picadillo, cubrís con el puré y espolvoreás queso rallado.\n' +
      '4. Horneás a 200 °C 20-25 min hasta que el puré dore.',
    ingredients: [
      { ingredient_name: 'Papa', quantity: '600', unit: 'g' },
      { ingredient_name: 'Carne picada magra', quantity: '400', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'grande' },
      { ingredient_name: 'Morrón rojo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Aceitunas', quantity: '60', unit: 'g' },
      { ingredient_name: 'Queso rallado', quantity: '40', unit: 'g' },
      { ingredient_name: 'Leche descremada', quantity: '100', unit: 'ml' },
      { ingredient_name: 'Pimentón', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2.5 },
      { group_code: 'PROT_MG', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 1 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Pollo al horno con papas',
    description: 'El domingo en Argentina huele a pollo al horno con papas y ajo. Simple, sabroso y familiar.',
    category: 'almuerzo',
    prep_time_minutes: 15,
    cook_time_minutes: 60,
    servings: 4,
    calories_per_serving: '390',
    protein_per_serving: '40',
    carbs_per_serving: '28',
    fat_per_serving: '12',
    tags: ['PROT_BG', 'ALM'],
    is_public: true,
    instructions:
      '1. En fuente para horno colocás el pollo trozado condimentado con limón, ajo, romero, pimentón, sal y aceite.\n' +
      '2. Añadís las papas cortadas en cuartos alrededor del pollo.\n' +
      '3. Cubrís con papel aluminio y horneás a 200 °C 40 min.\n' +
      '4. Sacás el papel, subís a 220 °C y cociná 20 min más para dorar.\n' +
      '5. Servís con ensalada verde fresca.',
    ingredients: [
      { ingredient_name: 'Pollo trozado', quantity: '1.2', unit: 'kg' },
      { ingredient_name: 'Papa', quantity: '600', unit: 'g' },
      { ingredient_name: 'Ajo', quantity: '6', unit: 'dientes' },
      { ingredient_name: 'Limón', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Romero fresco', quantity: '2', unit: 'ramas' },
      { ingredient_name: 'Pimentón ahumado', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Aceite de oliva', quantity: '2', unit: 'cdas' },
    ],
    exchanges: [
      { group_code: 'PROT_BG', exchange_count: 4 },
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Fideos con tuco de tomate y albahaca',
    description: 'Los fideos con tuco: el ritual del domingo argentino en versión cotidiana, con salsa de tomate casera y albahaca fresca.',
    category: 'almuerzo',
    prep_time_minutes: 10,
    cook_time_minutes: 30,
    servings: 4,
    calories_per_serving: '350',
    protein_per_serving: '12',
    carbs_per_serving: '62',
    fat_per_serving: '6',
    tags: ['ALM', 'VEG'],
    is_public: true,
    instructions:
      '1. Preparás el tuco: rehogás ajo y cebolla en aceite de oliva, agregás tomates pelados o triturados y cocinás 20 min a fuego bajo.\n' +
      '2. Condimentás con sal, azúcar (pizca) y albahaca fresca al final.\n' +
      '3. Cociná los fideos en agua hirviendo con sal al dente.\n' +
      '4. Escurrís y mezclás con la salsa.\n' +
      '5. Servís con queso parmesano rallado.',
    ingredients: [
      { ingredient_name: 'Fideos secos (tallarines o espaguetis)', quantity: '320', unit: 'g' },
      { ingredient_name: 'Tomates perita triturados', quantity: '400', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Ajo', quantity: '3', unit: 'dientes' },
      { ingredient_name: 'Albahaca fresca', quantity: '10', unit: 'hojas' },
      { ingredient_name: 'Aceite de oliva', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Queso parmesano rallado', quantity: '30', unit: 'g' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 4 },
      { group_code: 'VEG', exchange_count: 1.5 },
      { group_code: 'GR', exchange_count: 1 },
    ],
  },
  {
    title: 'Berenjenas a la napolitana',
    description: 'Rodajas de berenjena al horno cubiertas con salsa de tomate y queso. Un clásico de las trattorias porteñas.',
    category: 'cena',
    prep_time_minutes: 15,
    cook_time_minutes: 30,
    servings: 4,
    calories_per_serving: '180',
    protein_per_serving: '8',
    carbs_per_serving: '14',
    fat_per_serving: '9',
    tags: ['VEG', 'PROT_AG', 'ALM'],
    is_public: true,
    instructions:
      '1. Cortás las berenjenas en rodajas de 1 cm, espolvoreás sal y dejás drenar 10 min.\n' +
      '2. Secás con papel, pintás con aceite y dorás en sartén o grill.\n' +
      '3. Colocás en fuente, cubrís cada rodaja con salsa de tomate y queso mozzarella.\n' +
      '4. Horneás a 200 °C 15 min hasta que el queso gratine.\n' +
      '5. Espolvoreás orégano y servís.',
    ingredients: [
      { ingredient_name: 'Berenjena', quantity: '600', unit: 'g' },
      { ingredient_name: 'Salsa de tomate casera', quantity: '200', unit: 'g' },
      { ingredient_name: 'Queso mozzarella', quantity: '120', unit: 'g' },
      { ingredient_name: 'Aceite de oliva', quantity: '2', unit: 'cdas' },
      { ingredient_name: 'Orégano seco', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'VEG', exchange_count: 2.5 },
      { group_code: 'PROT_AG', exchange_count: 1 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Carbonada criolla',
    description: 'El guiso dulce-salado argentino: carne, zapallo, papa, choclo y durazno. Perfecto para los primeros días de otoño.',
    category: 'almuerzo',
    prep_time_minutes: 20,
    cook_time_minutes: 50,
    servings: 5,
    calories_per_serving: '340',
    protein_per_serving: '24',
    carbs_per_serving: '42',
    fat_per_serving: '7',
    tags: ['PROT_BG', 'ALM', 'FR_AZ', 'VEG'],
    is_public: true,
    instructions:
      '1. Dorás la carne en cubos en aceite con ajo y cebolla.\n' +
      '2. Agregás morrón, tomate, pimentón, comino y caldo.\n' +
      '3. A los 15 min sumás papa y zapallo en cubos y el choclo en trozos.\n' +
      '4. A los 30 min agregás los duraznos en mitades.\n' +
      '5. Cociná 10 min más hasta que todo esté tierno. Ajustás sal y servís.',
    ingredients: [
      { ingredient_name: 'Carne vacuna magra en cubos', quantity: '500', unit: 'g' },
      { ingredient_name: 'Zapallo criollo', quantity: '300', unit: 'g' },
      { ingredient_name: 'Papa', quantity: '300', unit: 'g' },
      { ingredient_name: 'Choclo', quantity: '2', unit: 'unidades' },
      { ingredient_name: 'Duraznos en mitades', quantity: '2', unit: 'unidades' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'grande' },
      { ingredient_name: 'Morrón rojo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Caldo de carne', quantity: '500', unit: 'ml' },
    ],
    exchanges: [
      { group_code: 'PROT_BG', exchange_count: 2.5 },
      { group_code: 'ALM', exchange_count: 2.5 },
      { group_code: 'FR_AZ', exchange_count: 0.5 },
      { group_code: 'VEG', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Albóndigas en salsa de tomate',
    description: 'Albóndigas jugosas de carne y pan remojado, nadando en una salsa de tomate con hierbas. Un clásico de cada semana.',
    category: 'almuerzo',
    prep_time_minutes: 20,
    cook_time_minutes: 30,
    servings: 4,
    calories_per_serving: '320',
    protein_per_serving: '28',
    carbs_per_serving: '20',
    fat_per_serving: '12',
    tags: ['PROT_MG', 'ALM', 'VEG'],
    is_public: true,
    instructions:
      '1. Mezclás carne picada, pan remojado en leche, ajo, perejil, huevo y sal. Formás bolitas.\n' +
      '2. Dorás las albóndigas en sartén con rocío vegetal.\n' +
      '3. En otra sartén hacés salsa: cebolla, ajo, tomate triturado, laurel, sal y orégano.\n' +
      '4. Sumergís las albóndigas en la salsa y cociná 20 min a fuego bajo.\n' +
      '5. Servís con pasta o arroz.',
    ingredients: [
      { ingredient_name: 'Carne picada magra', quantity: '500', unit: 'g' },
      { ingredient_name: 'Pan lactal remojado en leche', quantity: '2', unit: 'rebanadas' },
      { ingredient_name: 'Huevo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Ajo y perejil', quantity: '2', unit: 'dientes + 2 cdas' },
      { ingredient_name: 'Tomate triturado', quantity: '400', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Laurel', quantity: '1', unit: 'hoja' },
      { ingredient_name: 'Orégano', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'PROT_MG', exchange_count: 2.5 },
      { group_code: 'ALM', exchange_count: 0.5 },
      { group_code: 'VEG', exchange_count: 2 },
    ],
  },
  {
    title: 'Tostadas integrales con palta y tomate',
    description: 'Desayuno rápido y nutritivo: pan integral tostado con palta fresca, tomate cherry y limón. Simple y delicioso.',
    category: 'desayuno',
    prep_time_minutes: 8,
    cook_time_minutes: 3,
    servings: 1,
    calories_per_serving: '360',
    protein_per_serving: '10',
    carbs_per_serving: '38',
    fat_per_serving: '18',
    tags: ['ALM', 'VEG', 'GR'],
    is_public: true,
    instructions:
      '1. Tostás el pan integral.\n' +
      '2. Machacás la palta con jugo de limón y sal.\n' +
      '3. Untás el pan y distribuís los tomates cherry partidos al medio.\n' +
      '4. Condimentás con pimienta negra y opcionalemente semillas de sésamo.\n' +
      '5. Completás con huevo pochado o queso blanco si querés más proteína.',
    ingredients: [
      { ingredient_name: 'Pan integral', quantity: '2', unit: 'rebanadas gruesas' },
      { ingredient_name: 'Palta madura', quantity: '1/2', unit: 'unidad' },
      { ingredient_name: 'Tomates cherry', quantity: '6', unit: 'unidades' },
      { ingredient_name: 'Limón', quantity: '1/4', unit: 'unidad' },
      { ingredient_name: 'Semillas de sésamo', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Sal y pimienta negra', quantity: 'a gusto', unit: '' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 0.5 },
      { group_code: 'GR', exchange_count: 2 },
    ],
  },
  {
    title: 'Mate cocido con leche y tostadas',
    description: 'El desayuno más argentino: mate cocido con leche descremada, tostadas integrales y queso blanco 0%.',
    category: 'desayuno',
    prep_time_minutes: 5,
    cook_time_minutes: 5,
    servings: 1,
    calories_per_serving: '280',
    protein_per_serving: '16',
    carbs_per_serving: '38',
    fat_per_serving: '4',
    tags: ['ALM', 'LD'],
    is_public: true,
    instructions:
      '1. Preparás el mate cocido con agua casi hirviendo.\n' +
      '2. Agregás la leche descremada caliente; endulzás opcional con edulcorante.\n' +
      '3. Tostás el pan integral y untás con queso blanco 0% de grasa.\n' +
      '4. Podés agregar una fruta de estación para completar el desayuno.',
    ingredients: [
      { ingredient_name: 'Mate cocido en saquito', quantity: '2', unit: 'saquitos' },
      { ingredient_name: 'Leche descremada', quantity: '200', unit: 'ml' },
      { ingredient_name: 'Pan integral', quantity: '3', unit: 'rebanadas' },
      { ingredient_name: 'Queso blanco 0% de grasa', quantity: '80', unit: 'g' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'LD', exchange_count: 1 },
    ],
  },
  {
    title: 'Yogur griego con banana y granola',
    description: 'Colación nutritiva y saciante: yogur griego natural, banana en rodajas y granola artesanal de avena.',
    category: 'colacion',
    prep_time_minutes: 5,
    cook_time_minutes: 0,
    servings: 1,
    calories_per_serving: '320',
    protein_per_serving: '15',
    carbs_per_serving: '48',
    fat_per_serving: '6',
    tags: ['LD', 'ALM', 'FR_AZ'],
    is_public: true,
    instructions:
      '1. Colocás el yogur griego natural en un bol.\n' +
      '2. Cortás la banana en rodajas y la disponés sobre el yogur.\n' +
      '3. Agregás la granola encima para aportar crocancia.\n' +
      '4. Podés añadir un hilo de miel o canela.',
    ingredients: [
      { ingredient_name: 'Yogur griego natural 0%', quantity: '150', unit: 'g' },
      { ingredient_name: 'Banana', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Granola de avena', quantity: '30', unit: 'g' },
      { ingredient_name: 'Miel (opcional)', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'LD', exchange_count: 1 },
      { group_code: 'ALM', exchange_count: 1 },
      { group_code: 'FR_AZ', exchange_count: 1 },
    ],
  },
  {
    title: 'Sándwich de pavo y verduras',
    description: 'Colación sustanciosa para media tarde: pan integral con pechuga de pavo, lechuga, tomate y mostaza.',
    category: 'colacion',
    prep_time_minutes: 5,
    cook_time_minutes: 0,
    servings: 1,
    calories_per_serving: '290',
    protein_per_serving: '22',
    carbs_per_serving: '32',
    fat_per_serving: '7',
    tags: ['ALM', 'PROT_DESGR', 'VEG'],
    is_public: true,
    instructions:
      '1. Tostás el pan integral si lo preferís.\n' +
      '2. Untás con mostaza o queso blanco.\n' +
      '3. Colocás las fetas de pavo, lechuga fresca, tomate y pepino.\n' +
      '4. Cerrás y envolvés para llevar si es para el trabajo.',
    ingredients: [
      { ingredient_name: 'Pan integral de molde', quantity: '2', unit: 'rebanadas' },
      { ingredient_name: 'Fiambre de pavo', quantity: '80', unit: 'g' },
      { ingredient_name: 'Lechuga', quantity: '2', unit: 'hojas' },
      { ingredient_name: 'Tomate', quantity: '2', unit: 'rodajas' },
      { ingredient_name: 'Mostaza', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'PROT_DESGR', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 0.5 },
    ],
  },
  // ─── INTERNACIONALES SALUDABLES (14) ─────────────────────────────────────────
  {
    title: 'Bowl de quinoa con vegetales asados',
    description: 'Un bowl nutritivo y colorido: quinoa, garbanzos crocantes, zapallo asado, espinaca y aderezo de tahini.',
    category: 'almuerzo',
    prep_time_minutes: 15,
    cook_time_minutes: 30,
    servings: 2,
    calories_per_serving: '420',
    protein_per_serving: '18',
    carbs_per_serving: '54',
    fat_per_serving: '14',
    tags: ['ALM', 'LEG', 'VEG', 'GR'],
    is_public: true,
    instructions:
      '1. Cociná la quinoa según instrucciones (ratio 1:2 con agua).\n' +
      '2. Asá el zapallo y los rábanos con aceite y sal a 200 °C 25 min.\n' +
      '3. Crocantizá garbanzos cocidos con aceite de oliva, pimentón y comino en sartén.\n' +
      '4. Preparás el aderezo: tahini, limón, ajo rallado, agua y sal.\n' +
      '5. En bowl armás capas: quinoa, espinaca, vegetales, garbanzos y aderezo.',
    ingredients: [
      { ingredient_name: 'Quinoa', quantity: '150', unit: 'g (seco)' },
      { ingredient_name: 'Garbanzos cocidos', quantity: '150', unit: 'g' },
      { ingredient_name: 'Zapallo', quantity: '250', unit: 'g' },
      { ingredient_name: 'Espinaca baby', quantity: '60', unit: 'g' },
      { ingredient_name: 'Tahini', quantity: '2', unit: 'cdas' },
      { ingredient_name: 'Limón', quantity: '1/2', unit: 'unidad' },
      { ingredient_name: 'Aceite de oliva', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Pimentón ahumado', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 3 },
      { group_code: 'LEG', exchange_count: 1.5 },
      { group_code: 'VEG', exchange_count: 2 },
      { group_code: 'GR', exchange_count: 2 },
    ],
  },
  {
    title: 'Curry de garbanzos y espinaca',
    description: 'Un curry suave y aromático con garbanzos, espinaca y leche de coco, inspirado en la cocina india.',
    category: 'cena',
    prep_time_minutes: 10,
    cook_time_minutes: 25,
    servings: 3,
    calories_per_serving: '350',
    protein_per_serving: '14',
    carbs_per_serving: '42',
    fat_per_serving: '12',
    tags: ['LEG', 'VEG', 'GR'],
    is_public: true,
    instructions:
      '1. Rehogás cebolla, ajo y jengibre rallado en aceite de coco.\n' +
      '2. Agregás curry en polvo, garam masala, cúrcuma y tostás 1 min.\n' +
      '3. Incorporás tomates triturados y los garbanzos cocidos. Cociná 10 min.\n' +
      '4. Agregás leche de coco y espinaca. Cociná 5 min más.\n' +
      '5. Ajustás sal, exprimís limón y servís con arroz basmati o pan naan.',
    ingredients: [
      { ingredient_name: 'Garbanzos cocidos', quantity: '400', unit: 'g' },
      { ingredient_name: 'Espinaca', quantity: '150', unit: 'g' },
      { ingredient_name: 'Leche de coco light', quantity: '200', unit: 'ml' },
      { ingredient_name: 'Tomates triturados', quantity: '200', unit: 'g' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Jengibre fresco', quantity: '1', unit: 'cm' },
      { ingredient_name: 'Curry en polvo', quantity: '2', unit: 'cditas' },
      { ingredient_name: 'Cúrcuma', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Aceite de coco', quantity: '1', unit: 'cda' },
    ],
    exchanges: [
      { group_code: 'LEG', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 1.5 },
      { group_code: 'GR', exchange_count: 2 },
    ],
  },
  {
    title: 'Buddha Bowl mediterráneo',
    description: 'Un Buddha bowl inspirado en el Mediterráneo: falafel al horno, arroz integral, hummus, pepino y tomates cherry.',
    category: 'almuerzo',
    prep_time_minutes: 20,
    cook_time_minutes: 20,
    servings: 2,
    calories_per_serving: '460',
    protein_per_serving: '16',
    carbs_per_serving: '58',
    fat_per_serving: '16',
    tags: ['LEG', 'ALM', 'VEG', 'GR'],
    is_public: true,
    instructions:
      '1. Preparás el falafel: procesás garbanzos crudos remojados con ajo, cebolla, perejil, comino y sal hasta obtener masa. Formás bolitas y horneás a 200 °C 20 min.\n' +
      '2. Cociná el arroz integral y dejás enfriar.\n' +
      '3. Preparás el aderezo: hummus, jugo de limón y aceite de oliva.\n' +
      '4. En bowl armás: arroz, falafel, pepino, tomates cherry y aceitunas.\n' +
      '5. Bañás con el aderezo de hummus.',
    ingredients: [
      { ingredient_name: 'Garbanzos crudos remojados', quantity: '200', unit: 'g' },
      { ingredient_name: 'Arroz integral', quantity: '150', unit: 'g (seco)' },
      { ingredient_name: 'Hummus', quantity: '4', unit: 'cdas' },
      { ingredient_name: 'Tomates cherry', quantity: '100', unit: 'g' },
      { ingredient_name: 'Pepino', quantity: '1/2', unit: 'unidad' },
      { ingredient_name: 'Aceitunas negras', quantity: '40', unit: 'g' },
      { ingredient_name: 'Aceite de oliva', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Limón', quantity: '1/2', unit: 'unidad' },
    ],
    exchanges: [
      { group_code: 'LEG', exchange_count: 2 },
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 1.5 },
      { group_code: 'GR', exchange_count: 2.5 },
    ],
  },
  {
    title: 'Shakshuka de tomate y huevos',
    description: 'El desayuno estrella de Oriente Medio: huevos pochados en salsa de tomates y morrones con especias árabes.',
    category: 'desayuno',
    prep_time_minutes: 10,
    cook_time_minutes: 20,
    servings: 2,
    calories_per_serving: '280',
    protein_per_serving: '16',
    carbs_per_serving: '18',
    fat_per_serving: '14',
    tags: ['PROT_BG', 'VEG'],
    is_public: true,
    instructions:
      '1. En sartén de bordes altos rehogás cebolla, ajo y morrón en aceite de oliva.\n' +
      '2. Agregás tomates triturados, pimentón ahumado, comino y paprika. Cociná 10 min.\n' +
      '3. Con una cuchara hacés huecos en la salsa y quebrate los huevos dentro.\n' +
      '4. Tapás y cocinás a fuego bajo 5-7 min hasta que las claras cuajen.\n' +
      '5. Espolvoreás queso feta, perejil y servís con pan pita o integral.',
    ingredients: [
      { ingredient_name: 'Tomates triturados', quantity: '400', unit: 'g' },
      { ingredient_name: 'Huevos', quantity: '4', unit: 'unidades' },
      { ingredient_name: 'Morrón rojo', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Ajo', quantity: '3', unit: 'dientes' },
      { ingredient_name: 'Pimentón ahumado', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Comino molido', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Queso feta', quantity: '40', unit: 'g' },
      { ingredient_name: 'Aceite de oliva', quantity: '1', unit: 'cda' },
    ],
    exchanges: [
      { group_code: 'PROT_BG', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 2 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Smoothie bowl de banana y frutos rojos',
    description: 'El desayuno instagrameable que también es nutritivo: base de banana y frutos rojos congelados con toppings crocantes.',
    category: 'desayuno',
    prep_time_minutes: 10,
    cook_time_minutes: 0,
    servings: 1,
    calories_per_serving: '340',
    protein_per_serving: '12',
    carbs_per_serving: '54',
    fat_per_serving: '7',
    tags: ['FR_AZ', 'LD', 'ALM'],
    is_public: true,
    instructions:
      '1. Procesás banana congelada, frutillas congeladas y yogur griego hasta obtener base espesa.\n' +
      '2. Volcás en bowl.\n' +
      '3. Decorás con granola, rodajas de banana fresca, frutos rojos y semillas de chía.\n' +
      '4. Rociás con miel si deseás.',
    ingredients: [
      { ingredient_name: 'Banana congelada', quantity: '1', unit: 'grande' },
      { ingredient_name: 'Frutillas congeladas', quantity: '100', unit: 'g' },
      { ingredient_name: 'Yogur griego natural 0%', quantity: '100', unit: 'g' },
      { ingredient_name: 'Granola de avena', quantity: '30', unit: 'g' },
      { ingredient_name: 'Semillas de chía', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Miel', quantity: '1', unit: 'cdita', notes: 'opcional' },
    ],
    exchanges: [
      { group_code: 'FR_AZ', exchange_count: 2.5 },
      { group_code: 'LD', exchange_count: 0.5 },
      { group_code: 'ALM', exchange_count: 1 },
    ],
  },
  {
    title: 'Wok de vegetales con tofu y salsa teriyaki',
    description: 'Wok rápido con tofu firme, brócoli, zanahoria y champiñones en salsa teriyaki casera. Cena saludable en 20 minutos.',
    category: 'cena',
    prep_time_minutes: 10,
    cook_time_minutes: 15,
    servings: 2,
    calories_per_serving: '320',
    protein_per_serving: '18',
    carbs_per_serving: '32',
    fat_per_serving: '10',
    tags: ['PROT_DESGR', 'VEG', 'ALM'],
    is_public: true,
    instructions:
      '1. Preparás el teriyaki: soja baja en sodio, miel, ajo rallado, jengibre y fécula de maíz. Reservás.\n' +
      '2. Saltás el tofu en cubos hasta dorar; retirás.\n' +
      '3. En el mismo wok con aceite de sésamo saltás brócoli, zanahoria y champiñones 5 min a fuego alto.\n' +
      '4. Devolvés el tofu, volcás la salsa teriyaki y cociná 2 min.\n' +
      '5. Servís sobre arroz jazmín o fideos soba.',
    ingredients: [
      { ingredient_name: 'Tofu firme', quantity: '250', unit: 'g' },
      { ingredient_name: 'Brócoli', quantity: '200', unit: 'g' },
      { ingredient_name: 'Zanahoria', quantity: '1', unit: 'grande' },
      { ingredient_name: 'Champiñones', quantity: '150', unit: 'g' },
      { ingredient_name: 'Salsa de soja baja en sodio', quantity: '3', unit: 'cdas' },
      { ingredient_name: 'Miel', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Jengibre fresco rallado', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Aceite de sésamo', quantity: '1', unit: 'cda' },
    ],
    exchanges: [
      { group_code: 'PROT_DESGR', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 2.5 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Dhal de lentejas rojas',
    description: 'El guiso de lentejas rojas de la cocina india: cremoso, aromático y listo en 30 minutos. Alto en proteína vegetal.',
    category: 'cena',
    prep_time_minutes: 10,
    cook_time_minutes: 25,
    servings: 3,
    calories_per_serving: '300',
    protein_per_serving: '16',
    carbs_per_serving: '44',
    fat_per_serving: '6',
    tags: ['LEG', 'VEG'],
    is_public: true,
    instructions:
      '1. En cacerola rehogás cebolla, ajo y jengibre rallado en aceite de coco.\n' +
      '2. Tostás semillas de mostaza, comino y cúrcuma 1 min.\n' +
      '3. Incorporás las lentejas rojas lavadas y el caldo vegetal.\n' +
      '4. Cociná 20 min a fuego medio hasta que las lentejas se deshagan.\n' +
      '5. Exprimís limón y ajustás sal. Decorás con cilantro fresco y servís con arroz basmati.',
    ingredients: [
      { ingredient_name: 'Lentejas rojas', quantity: '250', unit: 'g' },
      { ingredient_name: 'Caldo vegetal', quantity: '600', unit: 'ml' },
      { ingredient_name: 'Cebolla', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Jengibre fresco', quantity: '1', unit: 'cm' },
      { ingredient_name: 'Ajo', quantity: '2', unit: 'dientes' },
      { ingredient_name: 'Cúrcuma', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Comino en semillas', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Aceite de coco', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Limón', quantity: '1/2', unit: 'unidad' },
      { ingredient_name: 'Cilantro fresco', quantity: '2', unit: 'cdas' },
    ],
    exchanges: [
      { group_code: 'LEG', exchange_count: 2.5 },
      { group_code: 'VEG', exchange_count: 1 },
      { group_code: 'GR', exchange_count: 1 },
    ],
  },
  {
    title: 'Bowl de açaí con granola y coco',
    description: 'El bowl tropical más nutritivo: base de açaí congelado con banana, leche de almendras, topping de granola y coco rallado.',
    category: 'desayuno',
    prep_time_minutes: 10,
    cook_time_minutes: 0,
    servings: 1,
    calories_per_serving: '370',
    protein_per_serving: '8',
    carbs_per_serving: '58',
    fat_per_serving: '12',
    tags: ['FR_AZ', 'ALM', 'GR'],
    is_public: true,
    instructions:
      '1. Procesás el açaí congelado con la banana congelada y la leche de almendras hasta obtener base espesa.\n' +
      '2. Volcás en bowl.\n' +
      '3. Decorás con granola, banana en rodajas, coco rallado y frutos rojos frescos.\n' +
      '4. Rociás con un hilo de miel de abeja.',
    ingredients: [
      { ingredient_name: 'Pulpa de açaí congelada', quantity: '100', unit: 'g' },
      { ingredient_name: 'Banana congelada', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Leche de almendras sin azúcar', quantity: '100', unit: 'ml' },
      { ingredient_name: 'Granola artesanal', quantity: '30', unit: 'g' },
      { ingredient_name: 'Coco rallado sin azúcar', quantity: '15', unit: 'g' },
      { ingredient_name: 'Frutillas frescas', quantity: '50', unit: 'g' },
      { ingredient_name: 'Miel de abeja', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'FR_AZ', exchange_count: 2.5 },
      { group_code: 'ALM', exchange_count: 1 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
  {
    title: 'Ensalada mediterránea de garbanzos',
    description: 'Ensalada fresca sin cocción: garbanzos, pepino, tomate, queso feta y aceitunas con aderezo de limón y orégano.',
    category: 'almuerzo',
    prep_time_minutes: 15,
    cook_time_minutes: 0,
    servings: 2,
    calories_per_serving: '340',
    protein_per_serving: '14',
    carbs_per_serving: '36',
    fat_per_serving: '14',
    tags: ['LEG', 'VEG', 'GR'],
    is_public: true,
    instructions:
      '1. Escurrís y enjuagás los garbanzos.\n' +
      '2. Cortás pepino, tomates cherry y aceitunas.\n' +
      '3. Mezclás todo con queso feta desmenuzado.\n' +
      '4. Preparás el aderezo: aceite de oliva, jugo de limón, orégano y sal.\n' +
      '5. Mezclás, dejás macerar 10 min y servís con pan pita tostado.',
    ingredients: [
      { ingredient_name: 'Garbanzos cocidos', quantity: '300', unit: 'g' },
      { ingredient_name: 'Pepino', quantity: '1', unit: 'mediano' },
      { ingredient_name: 'Tomates cherry', quantity: '150', unit: 'g' },
      { ingredient_name: 'Queso feta', quantity: '80', unit: 'g' },
      { ingredient_name: 'Aceitunas kalamata', quantity: '50', unit: 'g' },
      { ingredient_name: 'Aceite de oliva', quantity: '2', unit: 'cdas' },
      { ingredient_name: 'Limón', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Orégano seco', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'LEG', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 1.5 },
      { group_code: 'GR', exchange_count: 2.5 },
    ],
  },
  {
    title: 'Tacos de porotos negros y aguacate',
    description: 'Tacos vegetarianos con porotos negros condimentados, palta cremosa, repollo morado y salsa de yogur y lima.',
    category: 'cena',
    prep_time_minutes: 15,
    cook_time_minutes: 10,
    servings: 2,
    calories_per_serving: '380',
    protein_per_serving: '16',
    carbs_per_serving: '48',
    fat_per_serving: '13',
    tags: ['LEG', 'ALM', 'VEG', 'GR'],
    is_public: true,
    instructions:
      '1. Saltás los porotos negros con ajo, comino, pimentón y sal 5 min.\n' +
      '2. Preparás la salsa: yogur natural, jugo de lima, cilantro picado y sal.\n' +
      '3. Calentás las tortillas de maíz en sartén seco.\n' +
      '4. Armás cada taco: porotos, palta en rodajas, repollo morado y salsa de yogur.\n' +
      '5. Terminás con jalapeño y cilantro fresco.',
    ingredients: [
      { ingredient_name: 'Tortillas de maíz', quantity: '6', unit: 'unidades' },
      { ingredient_name: 'Porotos negros cocidos', quantity: '300', unit: 'g' },
      { ingredient_name: 'Palta', quantity: '1', unit: 'mediana' },
      { ingredient_name: 'Repollo morado', quantity: '100', unit: 'g rallado' },
      { ingredient_name: 'Yogur natural 0%', quantity: '80', unit: 'g' },
      { ingredient_name: 'Lima', quantity: '1', unit: 'unidad' },
      { ingredient_name: 'Cilantro fresco', quantity: '2', unit: 'cdas' },
      { ingredient_name: 'Comino molido', quantity: '1', unit: 'cdita' },
    ],
    exchanges: [
      { group_code: 'LEG', exchange_count: 2 },
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'VEG', exchange_count: 1 },
      { group_code: 'GR', exchange_count: 2 },
    ],
  },
  {
    title: 'Ensalada caprese con mozzarella',
    description: 'La clásica caprese italiana con tomate en rodajas, mozzarella fresca, albahaca y aceite de oliva extra virgen.',
    category: 'merienda',
    prep_time_minutes: 8,
    cook_time_minutes: 0,
    servings: 2,
    calories_per_serving: '240',
    protein_per_serving: '12',
    carbs_per_serving: '8',
    fat_per_serving: '17',
    tags: ['PROT_AG', 'VEG', 'GR'],
    is_public: true,
    instructions:
      '1. Cortás los tomates y la mozzarella en rodajas del mismo grosor.\n' +
      '2. Alternás en el plato: rodaja de tomate, mozzarella, hoja de albahaca.\n' +
      '3. Condimentás con aceite de oliva extra virgen, sal gruesa y pimienta.\n' +
      '4. Opcional: unas gotas de reducción de aceto balsámico.',
    ingredients: [
      { ingredient_name: 'Tomate perita o redondo', quantity: '300', unit: 'g' },
      { ingredient_name: 'Mozzarella fresca', quantity: '150', unit: 'g' },
      { ingredient_name: 'Albahaca fresca', quantity: '10', unit: 'hojas' },
      { ingredient_name: 'Aceite de oliva extra virgen', quantity: '2', unit: 'cdas' },
      { ingredient_name: 'Sal gruesa y pimienta', quantity: 'a gusto', unit: '' },
    ],
    exchanges: [
      { group_code: 'VEG', exchange_count: 1.5 },
      { group_code: 'PROT_AG', exchange_count: 1.5 },
      { group_code: 'GR', exchange_count: 2 },
    ],
  },
  {
    title: 'Avena overnight con chía y frambuesas',
    description: 'Overnight oats: avena remojada toda la noche con leche, semillas de chía y frambuesas. Listo para comer sin cocción.',
    category: 'desayuno',
    prep_time_minutes: 5,
    cook_time_minutes: 0,
    servings: 1,
    calories_per_serving: '330',
    protein_per_serving: '14',
    carbs_per_serving: '48',
    fat_per_serving: '8',
    tags: ['ALM', 'LD', 'FR_AZ'],
    is_public: true,
    instructions:
      '1. La noche anterior: mezclás avena, semillas de chía, leche descremada y miel en frasco o bol.\n' +
      '2. Tapás y guardás en la heladera toda la noche.\n' +
      '3. A la mañana: retirás de la heladera y agregás las frambuesas frescas o congeladas.\n' +
      '4. Podés añadir mantequilla de maní o almendras como topping proteico.',
    ingredients: [
      { ingredient_name: 'Avena en copos finos', quantity: '60', unit: 'g' },
      { ingredient_name: 'Leche descremada', quantity: '180', unit: 'ml' },
      { ingredient_name: 'Semillas de chía', quantity: '15', unit: 'g' },
      { ingredient_name: 'Miel o maple syrup', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Frambuesas o frutillas', quantity: '80', unit: 'g' },
    ],
    exchanges: [
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'LD', exchange_count: 1 },
      { group_code: 'FR_AZ', exchange_count: 0.5 },
      { group_code: 'GR', exchange_count: 0.5 },
    ],
  },
  {
    title: 'Salmón teriyaki con brócoli al vapor',
    description: 'Filete de salmón glaseado con teriyaki casero, acompañado de brócoli al vapor y arroz jazmín.',
    category: 'cena',
    prep_time_minutes: 10,
    cook_time_minutes: 20,
    servings: 2,
    calories_per_serving: '430',
    protein_per_serving: '38',
    carbs_per_serving: '28',
    fat_per_serving: '18',
    tags: ['PROT_BG', 'VEG', 'ALM'],
    is_public: true,
    instructions:
      '1. Preparás el teriyaki: salsa de soja, miel, ajo, jengibre y unas gotas de aceite de sésamo.\n' +
      '2. Marinás el salmón 15 min en la mitad del teriyaki.\n' +
      '3. Cocinás en sartén caliente 4 min de cada lado; glasás con el teriyaki restante.\n' +
      '4. Al vapor o hervido: cociná el brócoli 5-6 min hasta tierno pero crocante.\n' +
      '5. Servís con arroz jazmín y semillas de sésamo por encima.',
    ingredients: [
      { ingredient_name: 'Filete de salmón', quantity: '400', unit: 'g' },
      { ingredient_name: 'Brócoli', quantity: '250', unit: 'g' },
      { ingredient_name: 'Arroz jazmín', quantity: '120', unit: 'g (seco)' },
      { ingredient_name: 'Salsa de soja baja en sodio', quantity: '3', unit: 'cdas' },
      { ingredient_name: 'Miel', quantity: '1', unit: 'cda' },
      { ingredient_name: 'Ajo rallado', quantity: '1', unit: 'diente' },
      { ingredient_name: 'Jengibre rallado', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Aceite de sésamo', quantity: '1', unit: 'cdita' },
      { ingredient_name: 'Semillas de sésamo', quantity: '1', unit: 'cda' },
    ],
    exchanges: [
      { group_code: 'PROT_BG', exchange_count: 3.5 },
      { group_code: 'VEG', exchange_count: 1.5 },
      { group_code: 'ALM', exchange_count: 2 },
      { group_code: 'GR', exchange_count: 1.5 },
    ],
  },
]

export async function seedRecipesAction() {
  const current = await requireRole(['nutritionist', 'super_admin'])
  const nutritionistId = current.nutritionist?.id

  if (!nutritionistId) {
    throw new Error('Nutricionista no encontrado')
  }

  for (const r of SEED_RECIPES) {
    const { ingredients, exchanges, ...recipeData } = r

    const [inserted] = await db
      .insert(recipes)
      .values({
        nutritionist_id: nutritionistId,
        ...recipeData,
      })
      .returning()

    if (ingredients && ingredients.length > 0) {
      await db.insert(recipeIngredients).values(
        ingredients.map((ing, idx) => ({
          recipe_id: inserted.id,
          ingredient_name: ing.ingredient_name,
          quantity: ing.quantity,
          unit: ing.unit,
          notes: ing.notes ?? null,
          sort_order: idx,
        }))
      )
    }

    if (exchanges && exchanges.length > 0) {
      await db.insert(recipeExchanges).values(
        exchanges.map((ex, idx) => ({
          recipe_id: inserted.id,
          group_code: ex.group_code,
          exchange_count: ex.exchange_count.toString(),
          sort_order: idx,
        }))
      )
    }
  }

  revalidatePath('/nutritionist/recipes')
}
