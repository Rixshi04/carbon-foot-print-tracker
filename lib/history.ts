import { calculateCarbon, CarbonInput, CarbonResult } from "./carbon";

export type MonthlyRecord = { month: string; input: CarbonInput; result: CarbonResult; sample: boolean };
export const STORAGE_KEY = "ecotrack.monthly.v1";
const keys: (keyof CarbonInput)[] = ["electricityKwh", "fuelLiters", "carKm", "publicTransportKm", "flightKm", "wasteKg"];
export function validMonth(month: string): boolean { return /^\d{4}-(0[1-9]|1[0-2])$/.test(month); }
export function currentMonth(date = new Date()): string { return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0"); }
export function makeRecord(month: string, input: CarbonInput, sample = false): MonthlyRecord {
  if (!validMonth(month)) throw new Error("Choose a valid reporting month.");
  if (!keys.every(key => typeof input[key] === "number" && Number.isFinite(input[key]) && input[key] >= 0)) throw new Error("Activity must contain six non-negative numbers.");
  const result = calculateCarbon(input);
  if (!Number.isFinite(result.totalKgCO2e)) throw new Error("Activity is too large to calculate.");
  return { month, input: { ...input }, result, sample };
}
export function upsertRecord(records: MonthlyRecord[], record: MonthlyRecord): MonthlyRecord[] {
  return [...records.filter(item => item.month !== record.month || item.sample !== record.sample), record].sort((a,b) => b.month.localeCompare(a.month) || Number(a.sample) - Number(b.sample));
}
export function parseHistory(raw: string | null): MonthlyRecord[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.reduce<MonthlyRecord[]>((records, value) => {
      try {
        if (!value || typeof value.month !== "string" || typeof value.sample !== "boolean" || !value.input) return records;
        return upsertRecord(records, makeRecord(value.month, value.input, value.sample));
      } catch { return records; }
    }, []);
  } catch { return []; }
}
export function previousMonth(month: string): string {
  if (!validMonth(month)) return "";
  const [year, m] = month.split("-").map(Number);
  return m === 1 ? String(year - 1).padStart(4,"0") + "-12" : String(year).padStart(4,"0") + "-" + String(m - 1).padStart(2,"0");
}
export function comparison(records: MonthlyRecord[], record: MonthlyRecord): { delta: number; percent: number | null } | null {
  const previous = records.find(item => item.month === previousMonth(record.month) && item.sample === record.sample);
  if (!previous) return null;
  const delta = Number((record.result.totalKgCO2e - previous.result.totalKgCO2e).toFixed(2));
  return { delta, percent: previous.result.totalKgCO2e === 0 ? null : Number((delta / previous.result.totalKgCO2e * 100).toFixed(1)) };
}
