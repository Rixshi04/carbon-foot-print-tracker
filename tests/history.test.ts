import { makeRecord, upsertRecord, parseHistory, comparison, previousMonth, currentMonth } from "../lib/history";
const input = { electricityKwh: 100, fuelLiters: 0, carKm: 0, publicTransportKm: 0, flightKm: 0, wasteKg: 0 };
test("validates reporting month and complete activity", () => {
  expect(() => makeRecord("2026-13", input)).toThrow();
  expect(() => makeRecord("2026-01", { ...input, wasteKg: -1 })).toThrow();
  expect(() => makeRecord("2026-01", { ...input, electricityKwh: Infinity })).toThrow();
});
test("saves and replaces same month without mixing example and personal records", () => {
  let records = upsertRecord([], makeRecord("2026-01", input));
  records = upsertRecord(records, makeRecord("2026-01", { ...input, electricityKwh: 200 }));
  records = upsertRecord(records, makeRecord("2026-01", input, true));
  expect(records).toHaveLength(2);
  expect(records[0].result.totalKgCO2e).toBe(140);
});
test("recovers stored records and recomputes totals; skips corrupt data", () => {
  const record = makeRecord("2026-01", input);
  expect(parseHistory(JSON.stringify([{ ...record, result: null }, { month: "bad" }]))).toEqual([record]);
  expect(parseHistory("bad JSON")).toEqual([]);
  expect(parseHistory("{}")).toEqual([]);
});
test("compares with prior calendar month only and excludes example records", () => {
  const prior = makeRecord("2025-12", input);
  const now = makeRecord("2026-01", { ...input, electricityKwh: 80 });
  expect(comparison([prior], now)).toEqual({ delta: -14, percent: -20 });
  expect(comparison([{ ...prior, sample: true }], now)).toBeNull();
  expect(comparison([], now)).toBeNull();
});
test("handles previous zero and year rollover", () => {
  const zero = makeRecord("2025-12", { ...input, electricityKwh: 0 });
  expect(comparison([zero], makeRecord("2026-01", input))).toEqual({ delta: 70, percent: null });
  expect(previousMonth("2026-01")).toBe("2025-12");
  expect(currentMonth(new Date(2026, 0, 3))).toBe("2026-01");
});
