import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const OFF_HEADERS = { "User-Agent": "4CoreFuelCompanion/1.0 (https://app.4corefuel.com)" };

export type OffMappedItem = {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  servingLabel: string;
  servingGrams: number;
  per100g: {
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
  perServing?: {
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
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const r0 = (n: number) => Math.round(n);

function num(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function mapOff(raw: Record<string, unknown>, fallbackCode = ""): OffMappedItem | null {
  const name = typeof raw["product_name"] === "string" ? raw["product_name"].trim() : "";
  if (!name) return null;
  const code = typeof raw["code"] === "string" && raw["code"] ? raw["code"] : fallbackCode;
  const brand = typeof raw["brands"] === "string" ? raw["brands"].split(",")[0]?.trim() : "";
  const nut = (raw["nutriments"] && typeof raw["nutriments"] === "object" ? raw["nutriments"] : {}) as Record<string, unknown>;

  const kcal100 = num(nut["energy-kcal_100g"]) || Math.round(num(nut["energy-kj_100g"]) / 4.184);
  const protein100 = num(nut["proteins_100g"]);
  const carbs100 = num(nut["carbohydrates_100g"]);
  const sugar100 = num(nut["sugars_100g"]);
  const fat100 = num(nut["fat_100g"]);
  const satFat100 = num(nut["saturated-fat_100g"]);
  const fibre100 = num(nut["fiber_100g"]);
  const sodium100 = Math.round((num(nut["sodium_100g"]) || num(nut["salt_100g"]) / 2.5) * 1000);
  const potassium100 = Math.round(num(nut["potassium_100g"]) * 1000);
  const caffeine100 = Math.round(num(nut["caffeine_100g"]) * 1000);

  if (kcal100 === 0 && protein100 === 0 && carbs100 === 0 && fat100 === 0) return null;

  const servingGrams = num(raw["serving_quantity"]) || 100;
  const servingSizeStr =
    typeof raw["serving_size"] === "string" && raw["serving_size"].trim() ? raw["serving_size"].trim() : `${servingGrams}g`;

  const per100g = {
    kcal: r0(kcal100),
    protein: r1(protein100),
    carbs: r1(carbs100),
    sugar: r1(sugar100),
    fat: r1(fat100),
    satFat: r1(satFat100),
    fibre: r1(fibre100),
    sodium: sodium100,
    potassium: potassium100,
    caffeine: caffeine100,
    creatine: 0,
  };

  const kcalServ = num(nut["energy-kcal_serving"]);
  const perServing =
    kcalServ > 0
      ? {
          kcal: r0(kcalServ),
          protein: r1(num(nut["proteins_serving"])),
          carbs: r1(num(nut["carbohydrates_serving"])),
          sugar: r1(num(nut["sugars_serving"])),
          fat: r1(num(nut["fat_serving"])),
          satFat: r1(num(nut["saturated-fat_serving"])),
          fibre: r1(num(nut["fiber_serving"])),
          sodium: Math.round((num(nut["sodium_serving"]) || num(nut["salt_serving"]) / 2.5) * 1000),
          potassium: Math.round(num(nut["potassium_serving"]) * 1000),
          caffeine: Math.round(num(nut["caffeine_serving"]) * 1000),
          creatine: 0,
        }
      : undefined;

  return {
    id: code ? `off-${code}` : `off-${name.toLowerCase().replace(/\W+/g, "-")}`,
    name,
    ...(brand ? { brand } : {}),
    ...(code ? { barcode: code } : {}),
    servingLabel: servingSizeStr,
    servingGrams,
    per100g,
    ...(perServing ? { perServing } : {}),
  };
}

export const searchOffServer = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ query: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data }): Promise<{ items: OffMappedItem[] }> => {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(data.query.trim())}&search_simple=1&action=process&json=1&page_size=20&countries_tags_en=united-kingdom&fields=code,product_name,brands,serving_size,serving_quantity,nutriments`;
    const res = await fetch(url, { headers: OFF_HEADERS });
    if (!res.ok) return { items: [] };
    const json = (await res.json()) as { products?: Array<Record<string, unknown>> };
    const items = (json.products ?? []).map((p) => mapOff(p)).filter((x): x is OffMappedItem => x !== null);
    return { items };
  });

export const lookupOffBarcodeServer = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ barcode: z.string().min(4).max(32) }).parse(input))
  .handler(async ({ data }): Promise<{ item: OffMappedItem | null }> => {
    const clean = data.barcode.replace(/\D/g, "");
    if (!clean) return { item: null };
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(clean)}.json?fields=code,product_name,brands,serving_size,serving_quantity,nutriments`;
    const res = await fetch(url, { headers: OFF_HEADERS });
    if (!res.ok) return { item: null };
    const json = (await res.json()) as { status?: number; product?: Record<string, unknown> };
    return { item: json.status === 1 && json.product ? mapOff(json.product, clean) : null };
  });