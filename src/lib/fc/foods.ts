import { PER_CAN, skuById } from "./data";
import { lookupOffBarcodeServer, searchOffServer } from "./foods.functions";

export type Nutrients = {
  kcal: number;
  protein: number;
  carbs: number;
  sugar: number;
  fat: number;
  satFat: number;
  fibre: number;
  sodium: number;
  potassium: number;
  caffeine: number;
  creatine: number;
};

export type FoodItem = {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  servingLabel: string;
  servingGrams: number;
  per100g: Nutrients;
  perServing?: Nutrients;
};

export const emptyNutrients = (): Nutrients => ({
  kcal: 0,
  protein: 0,
  carbs: 0,
  sugar: 0,
  fat: 0,
  satFat: 0,
  fibre: 0,
  sodium: 0,
  potassium: 0,
  caffeine: 0,
  creatine: 0,
});

const r1 = (n: number) => Math.round(n * 10) / 10;
const r0 = (n: number) => Math.round(n);

export function scaleNutrients(n: Nutrients, factor: number): Nutrients {
  return {
    kcal: r0(n.kcal * factor),
    protein: r1(n.protein * factor),
    carbs: r1(n.carbs * factor),
    sugar: r1(n.sugar * factor),
    fat: r1(n.fat * factor),
    satFat: r1(n.satFat * factor),
    fibre: r1(n.fibre * factor),
    sodium: r0(n.sodium * factor),
    potassium: r0(n.potassium * factor),
    caffeine: r0(n.caffeine * factor),
    creatine: r1(n.creatine * factor),
  };
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  const out = emptyNutrients();
  for (const n of list) {
    out.kcal += n.kcal;
    out.protein += n.protein;
    out.carbs += n.carbs;
    out.sugar += n.sugar;
    out.fat += n.fat;
    out.satFat += n.satFat;
    out.fibre += n.fibre;
    out.sodium += n.sodium;
    out.potassium += n.potassium;
    out.caffeine += n.caffeine;
    out.creatine += n.creatine;
  }
  return {
    kcal: r0(out.kcal),
    protein: r1(out.protein),
    carbs: r1(out.carbs),
    sugar: r1(out.sugar),
    fat: r1(out.fat),
    satFat: r1(out.satFat),
    fibre: r1(out.fibre),
    sodium: r0(out.sodium),
    potassium: r0(out.potassium),
    caffeine: r0(out.caffeine),
    creatine: r1(out.creatine),
  };
}

export function nutrientsForItem(item: FoodItem, mode: "serving" | "grams", amount: number): Nutrients {
  if (mode === "grams") return scaleNutrients(item.per100g, amount / 100);
  const base = item.perServing ?? scaleNutrients(item.per100g, item.servingGrams / 100);
  return scaleNutrients(base, amount);
}

export function canNutrients(skuId: string, portion = 1): Nutrients {
  const sku = skuById(skuId);
  return scaleNutrients(
    {
      kcal: PER_CAN.kcal,
      protein: PER_CAN.protein,
      carbs: PER_CAN.carbs,
      sugar: PER_CAN.sugar,
      fat: PER_CAN.fat,
      satFat: PER_CAN.satFat,
      fibre: PER_CAN.fibre,
      sodium: PER_CAN.sodium,
      potassium: PER_CAN.potassium,
      caffeine: sku.caffeine,
      creatine: PER_CAN.creatine,
    },
    portion,
  );
}

type CompactFood = [
  id: string,
  name: string,
  brand: string,
  servingLabel: string,
  servingGrams: number,
  kcal: number,
  protein: number,
  carbs: number,
  sugar: number,
  fat: number,
  satFat: number,
  fibre: number,
  sodium: number,
  potassium: number,
  caffeine?: number,
  barcode?: string,
];

const RAW_UK_FOODS: CompactFood[] = [
  ["uk-chicken-breast", "Chicken Breast, grilled", "UK Staple", "1 breast (180g)", 180, 165, 31, 0, 0, 3.6, 1, 0, 74, 256],
  ["uk-basmati-rice", "Basmati Rice, cooked", "UK Staple", "1 bowl (200g)", 200, 130, 2.7, 28, 0.1, 0.3, 0.1, 0.4, 2, 35],
  ["uk-porridge-oats", "Porridge Oats, dry", "Quaker", "1 bowl (80g)", 80, 375, 11, 60, 1.1, 8, 1.5, 9, 5, 360],
  ["uk-eggs", "Free Range Eggs, whole", "UK Staple", "2 large (120g)", 120, 143, 12.6, 0.7, 0.4, 9.5, 3.1, 0, 142, 138],
  ["uk-egg-whites", "Liquid Egg Whites", "Two Chicks", "150ml", 150, 52, 11, 0.7, 0.7, 0.2, 0, 0, 166, 163],
  ["uk-greek-yogurt", "Total 0% Greek Yogurt", "Fage", "1 bowl (200g)", 200, 54, 10.3, 3, 3, 0, 0, 0, 36, 141],
  ["uk-banana", "Banana, medium", "UK Staple", "1 medium (120g)", 120, 89, 1.1, 22.8, 12.2, 0.3, 0.1, 2.6, 1, 358],
  ["uk-whey-isolate", "Whey Protein Isolate", "Myprotein", "1 scoop (30g)", 30, 373, 83, 2.5, 1.5, 1.2, 0.7, 0, 200, 450],
  ["uk-salmon", "Scottish Salmon Fillet", "UK Staple", "1 fillet (140g)", 140, 208, 20, 0, 0, 13, 3.1, 0, 59, 363],
  ["uk-sirloin", "Beef Sirloin Steak, lean", "UK Staple", "1 steak (200g)", 200, 183, 27, 0, 0, 8, 3.2, 0, 55, 330],
  ["uk-beef-mince", "5% Fat Beef Mince, cooked", "UK Staple", "150g", 150, 158, 26, 0, 0, 5.5, 2.3, 0, 66, 320],
  ["uk-tuna", "Tuna Chunks in Spring Water", "John West", "1 drained tin (112g)", 112, 109, 25, 0, 0, 0.8, 0.2, 0, 320, 240],
  ["uk-cottage-cheese", "Low Fat Cottage Cheese", "Longley Farm", "150g", 150, 72, 12, 3.4, 2.7, 1, 0.6, 0, 320, 104],
  ["uk-semi-milk", "Semi-Skimmed Milk", "UK Staple", "250ml", 250, 47, 3.5, 4.8, 4.8, 1.8, 1.1, 0, 43, 155],
  ["uk-oatly", "Barista Edition Oat Drink", "Oatly", "200ml", 200, 61, 1.1, 7.1, 3.4, 3, 0.3, 0.8, 44, 120],
  ["uk-avocado", "Avocado", "UK Staple", "Half (80g)", 80, 160, 2, 8.5, 0.7, 14.7, 2.1, 6.7, 7, 485],
  ["uk-sweet-potato", "Sweet Potato, baked", "UK Staple", "1 medium (200g)", 200, 90, 2, 20.7, 6.5, 0.2, 0, 3.3, 36, 475],
  ["uk-white-potato", "Jacket Potato", "UK Staple", "1 large (250g)", 250, 93, 2.5, 21, 1.2, 0.1, 0, 2.2, 10, 535],
  ["uk-sourdough", "Sourdough Bread", "UK Staple", "2 slices (90g)", 90, 255, 9, 49, 2, 1.5, 0.3, 3.2, 460, 115],
  ["uk-warburtons", "Wholemeal Toastie Bread", "Warburtons", "2 slices (80g)", 80, 232, 9.7, 41, 3.2, 2.1, 0.4, 6.5, 380, 230],
  ["uk-peanut-butter", "Smooth Peanut Butter", "Meridian", "1 tbsp (20g)", 20, 596, 29.6, 11.6, 5.9, 49, 8.2, 8.5, 10, 650],
  ["uk-almonds", "Roasted Almonds", "UK Staple", "1 handful (30g)", 30, 579, 21.2, 21.6, 4.4, 49.9, 3.8, 12.5, 1, 733],
  ["uk-blueberries", "Blueberries", "UK Staple", "1 punnet half (80g)", 80, 57, 0.7, 14.5, 10, 0.3, 0, 2.4, 1, 77],
  ["uk-broccoli", "Broccoli, steamed", "UK Staple", "100g", 100, 35, 2.4, 7.2, 1.4, 0.4, 0.1, 3.3, 41, 293],
  ["uk-spinach", "Baby Spinach", "UK Staple", "60g", 60, 23, 2.9, 3.6, 0.4, 0.4, 0.1, 2.2, 79, 558],
  ["uk-cheddar", "Mature Cheddar", "Cathedral City", "30g", 30, 416, 25.4, 0.1, 0.1, 34.9, 21.7, 0, 720, 75],
  ["uk-pasta", "Penne Pasta, cooked", "UK Staple", "200g", 200, 158, 5.8, 30.9, 0.6, 0.9, 0.2, 1.8, 1, 44],
  ["uk-quinoa", "Quinoa, cooked", "UK Staple", "150g", 150, 120, 4.4, 21.3, 0.9, 1.9, 0.2, 2.8, 7, 172],
  ["uk-lentils", "Puy Lentils, cooked", "Merchant Gourmet", "125g", 125, 116, 9, 20, 1.8, 0.4, 0.1, 7.9, 2, 369],
  ["uk-tofu", "Extra Firm Tofu", "Tofoo", "140g", 140, 146, 16, 1.2, 0.5, 8.2, 1.3, 1.1, 15, 210],
  ["uk-tesco-chick-bacon", "Chicken & Bacon Sandwich", "Tesco", "1 pack (190g)", 190, 235, 13.5, 22, 2.4, 10.2, 2.4, 2.1, 480, 160],
  ["uk-tesco-triple", "Chicken Triple Sandwich", "Tesco", "1 pack (265g)", 265, 230, 13, 23, 2.6, 9.2, 2.1, 2.2, 460, 155],
  ["uk-tesco-egg-cress", "Egg & Cress Sandwich", "Tesco", "1 pack (168g)", 168, 228, 9.5, 24, 2.8, 10.1, 1.8, 2.3, 410, 120],
  ["uk-tesco-duck-wrap", "Hoisin Duck Wrap", "Tesco", "1 wrap (196g)", 196, 226, 9.8, 31, 7.8, 6.5, 1.5, 2.1, 520, 150],
  ["uk-tesco-pasta-pot", "Chicken & Bacon Pasta Pot", "Tesco", "1 pot (300g)", 300, 158, 7.2, 18.5, 2.2, 6, 1.1, 1.4, 380, 130],
  ["uk-pret-baguette", "Chicken Avocado Baguette", "Pret A Manger", "1 baguette (240g)", 240, 225, 11.8, 26, 2.2, 8.1, 1.6, 2.8, 490, 210],
  ["uk-pret-egg-pot", "Free Range Egg & Spinach Pot", "Pret A Manger", "1 pot (140g)", 140, 115, 10.2, 1.4, 0.8, 7.5, 2.2, 0.8, 240, 180],
  ["uk-pret-porridge", "Organic Porridge", "Pret A Manger", "1 pot (310g)", 310, 92, 3.2, 14.2, 2.1, 2.2, 0.6, 1.9, 80, 110],
  ["uk-pret-salmon-bowl", "Miso Salmon Salad Bowl", "Pret A Manger", "1 bowl (295g)", 295, 162, 11.2, 11.4, 3.2, 7.8, 1.5, 2.4, 410, 280],
  ["uk-nandos-half", "Half Peri-Peri Chicken", "Nando's", "Half chicken (360g)", 360, 165, 24.5, 0.8, 0.4, 7.2, 2.1, 0, 520, 270],
  ["uk-nandos-butterfly", "Chicken Butterfly", "Nando's", "1 portion (225g)", 225, 148, 27.6, 0.9, 0.5, 3.6, 1, 0, 560, 290],
  ["uk-nandos-rice", "Spicy Rice", "Nando's", "1 regular (180g)", 180, 145, 3.2, 28.5, 1.2, 2, 0.3, 1.4, 340, 90],
  ["uk-nandos-peas", "Macho Peas", "Nando's", "1 regular (140g)", 140, 108, 6.2, 12.1, 3.4, 3.5, 0.5, 5.2, 220, 260],
  ["uk-greggs-sausage", "Sausage Roll", "Greggs", "1 roll (103g)", 103, 317, 9.1, 23.8, 0.9, 20.5, 10.4, 1.5, 620, 110],
  ["uk-greggs-steak", "Steak Bake", "Greggs", "1 bake (140g)", 140, 291, 9.8, 24.5, 1.2, 17, 8.6, 1.4, 590, 140],
  ["uk-greggs-chicken", "Chicken Bake", "Greggs", "1 bake (153g)", 153, 279, 9.5, 23.6, 1.6, 16.2, 7.8, 1.2, 560, 130],
  ["uk-greggs-bacon", "Bacon Breakfast Roll", "Greggs", "1 roll (145g)", 145, 235, 12.8, 27.5, 2.1, 8.2, 2.8, 1.6, 680, 150],
  ["uk-grenade-bar", "Carb Killa Birthday Cake", "Grenade", "1 bar (60g)", 60, 365, 33.3, 31.7, 3.3, 13.3, 7.5, 6.7, 380, 120, 0, "5060335635266"],
  ["uk-barebells", "Cookies & Cream Protein Bar", "Barebells", "1 bar (55g)", 55, 360, 36.4, 30.9, 2.9, 13.1, 6.5, 6.2, 250, 140],
  ["uk-fulfil", "Chocolate Salted Caramel Bar", "Fulfil", "1 bar (55g)", 55, 369, 36.4, 27.3, 3.1, 15.6, 8.4, 6.4, 340, 150],
  ["uk-weetabix", "Weetabix Original", "Weetabix", "2 biscuits (38g)", 38, 362, 12, 69, 4.2, 2, 0.6, 10, 110, 360],
  ["uk-heinz-beans", "Baked Beans", "Heinz", "Half tin (200g)", 200, 78, 4.7, 12.5, 4.3, 0.2, 0.1, 3.7, 240, 280],
  ["uk-flat-white", "Flat White", "Costa", "1 cup (240ml)", 240, 42, 2.8, 3.8, 3.8, 1.7, 1.1, 0, 38, 130, 58],
  ["uk-americano", "Americano, black", "UK Coffee", "1 mug (300ml)", 300, 2, 0.1, 0.2, 0, 0, 0, 0, 5, 45, 48],
  ["uk-espresso", "Double Espresso", "UK Coffee", "60ml", 60, 3, 0.1, 0.3, 0, 0, 0, 0, 14, 115, 212],
  ["uk-lucozade", "Lucozade Sport Orange", "Lucozade", "1 bottle (500ml)", 500, 28, 0, 6.4, 3.5, 0, 0, 0, 50, 12, 0],
  ["uk-huel-rtd", "Huel Ready-to-Drink Vanilla", "Huel", "1 bottle (500ml)", 500, 80, 4, 7.4, 0.9, 3.4, 0.4, 1.4, 120, 160, 0],
  ["uk-snickers", "Snickers Bar", "Mars", "1 bar (48g)", 48, 481, 8.6, 60.5, 51.8, 22.5, 7.9, 2.1, 240, 290, 0, "5000159484695"],
  ["uk-walkers", "Ready Salted Crisps", "Walkers", "1 grab bag (45g)", 45, 526, 6.1, 51.5, 0.4, 31.9, 2.6, 4.3, 560, 950],
  ["uk-chicken-rice-bowl", "Chicken & Basmati Rice Bowl", "Homemade", "1 bowl (380g)", 380, 146, 16.1, 14.8, 0.1, 1.9, 0.5, 0.2, 36, 140],
];

export const UK_FOODS: FoodItem[] = RAW_UK_FOODS.map(
  ([id, name, brand, servingLabel, servingGrams, kcal, protein, carbs, sugar, fat, satFat, fibre, sodium, potassium, caffeine = 0, barcode]) => ({
    id,
    name,
    brand,
    ...(barcode ? { barcode } : {}),
    servingLabel,
    servingGrams,
    per100g: { kcal, protein, carbs, sugar, fat, satFat, fibre, sodium, potassium, caffeine, creatine: 0 },
  }),
);

export const DEMO_BARCODE = "5000159484695";

export function ukFoodById(id: string): FoodItem | undefined {
  return UK_FOODS.find((f) => f.id === id);
}

export function searchLocalFoods(query: string): FoodItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return UK_FOODS.slice(0, 16);
  const terms = q.split(/\s+/);
  return UK_FOODS.filter((f) => {
    const hay = `${f.name} ${f.brand ?? ""} ${f.barcode ?? ""}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });
}

export async function searchFoods(
  query: string,
  offline: boolean,
  signal?: AbortSignal,
): Promise<{ items: FoodItem[]; source: "live" | "offline" }> {
  const local = searchLocalFoods(query);
  if (offline || !query.trim()) return { items: local, source: "offline" };

  try {
    const res = await Promise.race([
      searchOffServer({ data: { query: query.trim() } }),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000)),
    ]);
    if (signal?.aborted) return { items: local, source: "offline" };
    const remote: FoodItem[] = res.items;
    if (remote.length === 0) return { items: local, source: "offline" };
    const seen = new Set(local.slice(0, 4).map((x) => x.name.toLowerCase()));
    const merged = [...local.slice(0, 4), ...remote.filter((x) => !seen.has(x.name.toLowerCase()))];
    return { items: merged.slice(0, 20), source: "live" };
  } catch {
    return { items: local, source: "offline" };
  }
}

export async function lookupBarcode(
  barcode: string,
  offline: boolean,
): Promise<{ item: FoodItem | null; source: "live" | "offline" }> {
  const clean = barcode.replace(/\D/g, "");
  if (!clean) return { item: null, source: "offline" };
  const localHit = UK_FOODS.find((f) => f.barcode === clean) ?? null;
  if (offline) return { item: localHit, source: "offline" };

  try {
    const res = await Promise.race([
      lookupOffBarcodeServer({ data: { barcode: clean } }),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000)),
    ]);
    if (res.item) return { item: res.item, source: "live" };
    return { item: localHit, source: "offline" };
  } catch {
    return { item: localHit, source: "offline" };
  }
}