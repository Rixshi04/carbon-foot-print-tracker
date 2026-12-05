"use client";

import { FormEvent, useEffect, useState } from "react";
import { getRecommendations, CarbonInput } from "../lib/carbon";
import { buildCsv, createPdf, downloadCsv, downloadPdf, EXPORT_FIELDS } from "../lib/exports";

import { MonthlyRecord, STORAGE_KEY, currentMonth, makeRecord, parseHistory, upsertRecord, comparison, previousMonth, validMonth } from "../lib/history";

const initialInput: CarbonInput = {
  electricityKwh: 0, fuelLiters: 0, carKm: 0, publicTransportKm: 0, flightKm: 0, wasteKg: 0
};
const sampleInput: CarbonInput = {
  electricityKwh: 180, fuelLiters: 20, carKm: 120, publicTransportKm: 80, flightKm: 0, wasteKg: 15
};
const groups: { name: string; icon: string; description: string; keys: (keyof CarbonInput)[] }[] = [
  { name: "Energy", icon: "energy", description: "Home electricity and fuel", keys: ["electricityKwh", "fuelLiters"] },
  { name: "Transport", icon: "transport", description: "Daily travel and flights", keys: ["carKm", "publicTransportKm", "flightKm"] },
  { name: "Waste", icon: "waste", description: "Monthly waste generated", keys: ["wasteKg"] }
];
const categories = [
  { key: "energy", label: "Energy", color: "#387957" },
  { key: "transport", label: "Transport", color: "#c28a36" },
  { key: "waste", label: "Waste", color: "#7c83b5" }
] as const;

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    leaf: <><path d="M20 4c-9 0-15 4-15 11a6 6 0 0 0 6 6c7 0 11-7 9-17Z"/><path d="M3 22 15 10"/></>,
    energy: <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>,
    transport: <><path d="m5 7 2-4h10l2 4 2 4v7H3v-7l2-4ZM3 11h18M7 15h.01M17 15h.01M5 18v3M19 18v3"/></>,
    waste: <><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></>,
    chart: <><path d="M3 3v18h18M8 16v-5M13 16V7M18 16v-9"/></>
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function Home() {
  const [input, setInput] = useState<CarbonInput>(initialInput);
  const [snapshot, setSnapshot] = useState<MonthlyRecord | null>(null);
  const [error, setError] = useState("");
  const [month, setMonth] = useState("");
  const [history, setHistory] = useState<MonthlyRecord[]>([]);
  const [sampleMode, setSampleMode] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState(20);
  useEffect(() => {
    setMonth(currentMonth());
    try { setHistory(parseHistory(localStorage.getItem(STORAGE_KEY))); }
    catch { setMessage("Browser storage unavailable. Records will only last for this session."); }
    setHistoryReady(true);
  }, []);
  function persist(records: MonthlyRecord[]) {
    setHistory(records);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); }
    catch { setMessage("Records updated for this session, but browser storage could not save them."); return; }
    setMessage("History updated on this device.");
  }
  const result = snapshot?.result ?? null;
  const recommendations = result ? getRecommendations(result) : [];
  const changed = snapshot !== null && (month !== snapshot.month || sampleMode !== snapshot.sample || EXPORT_FIELDS.some(({ key }) => input[key] !== snapshot.input[key]));

  function updateField(key: keyof CarbonInput, value: string) {
    setInput(current => ({ ...current, [key]: value === "" ? 0 : Number(value) }));
    setError("");
    setSampleMode(false);
  }

  function calculate(values: CarbonInput, sample = false) {
    try {
      setError("");
      setSnapshot(makeRecord(month, values, sample));
    } catch (err) {
      setSnapshot(null);
      setError(err instanceof Error ? err.message : "Could not calculate footprint.");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    calculate(input, sampleMode);
  }

  function reset() {
    setInput({ ...initialInput });
    setSampleMode(false);
    setSnapshot(null);
    setError("");
  }

  const sum = result ? categories.reduce((total, category) => total + result.breakdown[category.key], 0) : 0;
  const shares = categories.map(category => ({ ...category, value: result?.breakdown[category.key] ?? 0,
    share: sum ? (result!.breakdown[category.key] / sum) * 100 : 0 }));
  const first = shares[0].share;
  const second = first + shares[1].share;
  const chart = sum > 0 ? `conic-gradient(#387957 0% ${first}%, #c28a36 ${first}% ${second}%, #7c83b5 ${second}% 100%)` : "#e5ebe4";
  const largest = sum > 0 ? [...shares].sort((a, b) => b.value - a.value)[0] : null;
  const date = () => snapshot?.month ?? month;
  const change = snapshot && !changed ? comparison(history, snapshot) : null;
  function loadDemo() {
    const monthToUse = validMonth(month) ? month : currentMonth();
    const prior = previousMonth(monthToUse);
    const older = previousMonth(prior);
    let records = history;
    for (const record of [
      makeRecord(older, { ...sampleInput, electricityKwh: 250, carKm: 240 }, true),
      makeRecord(prior, { ...sampleInput, electricityKwh: 210, carKm: 180 }, true),
      makeRecord(monthToUse, sampleInput, true)
    ]) records = upsertRecord(records, record);
    persist(records);
    setMonth(monthToUse);
    setInput({ ...sampleInput });
    setSampleMode(true);
    setSnapshot(makeRecord(monthToUse, sampleInput, true));
    setError("");
  }
  function openRecord(record: MonthlyRecord) {
    setMonth(record.month);
    setInput({ ...record.input });
    setSampleMode(record.sample);
    setSnapshot(record);
    setError("");
    document.getElementById("activity")?.scrollIntoView?.({ behavior: "smooth" });
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a href="#main-content" className="brand"><span className="brand-icon"><Icon name="leaf" /></span><span>eco<span className="brand-accent">track.</span><small>CARBON FOOTPRINT TRACKER</small></span></a>
        <nav aria-label="Dashboard navigation"><a href="#activity">Activity</a><a href="#results">Overview</a><a href="#history">History</a><a href="#methodology">Methodology</a></nav>
        <span className="period"><span className="status-dot" /> Monthly estimate</span>
      </header>
      <section className="hero" id="main-content">
        <div className="hero-copy"><p className="eyebrow">YOUR PERSONAL CLIMATE DASHBOARD</p><h1>Small steps.<br/><em>Smaller footprint.</em></h1><p className="subtitle">Understand the impact of your everyday choices. Measure your monthly emissions and discover where you can make a difference.</p><a href="#activity" className="hero-link">Start measuring <Icon name="arrow" /></a></div>
        <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="planet"><svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="85" stroke="currentColor" strokeWidth="1.2"/><ellipse cx="100" cy="100" rx="40" ry="85" stroke="currentColor" strokeWidth="1.2"/><path d="M15 100h170M27 57h146M27 143h146M100 15v170" stroke="currentColor" strokeWidth="1.2"/><path d="M102 120c-24-32 6-57 47-58-1 39-17 64-47 58Zm0 0-17 25m17-25 26-32" fill="#b8da9d" stroke="#b8da9d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg></div><span className="art-label">MEASURE · UNDERSTAND · REDUCE</span></div>
      </section>
      <div className="section-intro"><div><p className="eyebrow">01 / YOUR WORKSPACE</p><h2>Monthly carbon overview</h2></div><p>Enter real activity or explore an example.</p></div>
      <div className="grid">
        <form className="card form-card" id="activity" onSubmit={submit}>
          <div className="card-heading"><div><h2>Monthly activity</h2><p>Enter your usage for one month.</p></div><span className="step">01</span></div>
          <label className="month-field">Reporting month<input type="month" required value={month} onChange={event => setMonth(event.target.value)}/></label><div className="form-tools"><button className="text-button" type="button" onClick={() => { setInput({ ...sampleInput }); setSampleMode(true); calculate(sampleInput, true); }}>Try example</button><button className="text-button muted" type="button" onClick={reset}>Reset</button></div>
          {groups.map(group => <fieldset className="activity-group" key={group.name}><legend><span className="group-icon"><Icon name={group.icon}/></span><span>{group.name}<small>{group.description}</small></span></legend><div className="field-grid">
            {EXPORT_FIELDS.filter(field => group.keys.includes(field.key)).map(field => <label className="field" key={field.key}><span>{field.label}</span><div className="input-wrap"><input type="number" min="0" step="any" inputMode="decimal" value={Number.isFinite(input[field.key]) ? input[field.key] : ""} onChange={event => updateField(field.key, event.target.value)} aria-label={field.label + " (" + field.unit + ")"}/><small>{field.unit.split(" / ")[0]}</small></div></label>)}
          </div></fieldset>)}
          <button className="primary-button" type="submit">Calculate footprint <Icon name="arrow"/></button>
          <p className="form-note">All fields are optional. Leave unused activities at zero.</p>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
        <section className="card result-card" id="results" aria-label="Emission results">
          <div className="card-heading"><div><h2>Your estimate</h2><p>Carbon dioxide equivalent (CO₂e)</p></div><span className="step">02</span></div>
          {snapshot?.sample && <p className="notice">Example data — replace these values with your own activity.</p>}
          {changed && <p className="notice" role="status">Activity changed. Calculate again to update your results and exports.</p>}
          <div className="summary" aria-live="polite"><div><p className="eyebrow">TOTAL MONTHLY EMISSIONS</p><div className="total">{result ? result.totalKgCO2e.toLocaleString() : "—"} <span>kg</span></div><p className="tons">{result ? result.totalTonsCO2e + " tonnes CO₂e" : "Awaiting your first calculation"}</p></div><div className="donut" style={{ background: chart }} aria-hidden="true"><div><Icon name="leaf"/></div></div></div>
          {change && <div className="comparison"><strong>{change.delta > 0 ? "+" : ""}{change.delta.toLocaleString()} kg</strong> vs previous month{change.percent !== null ? " (" + (change.percent > 0 ? "+" : "") + change.percent + "%)" : ""}</div>}<div className="breakdown"><h3>Emission breakdown</h3>{shares.map(category => <div className="bar-row" key={category.key}><div className="bar-label"><span><i style={{background:category.color}}/>{category.label}</span><b>{result ? category.value.toLocaleString() + " kg" : "—"} <small>{result ? Math.round(category.share) + "%" : ""}</small></b></div><div className="bar"><i style={{width: category.share + "%", background:category.color}}/></div></div>)}</div>
          <div className="insights"><div className="insight-heading"><span className="group-icon"><Icon name="chart"/></span><div><h3>Where to focus</h3><p>{largest ? largest.label + " is your biggest measured contributor." : result ? "No emissions recorded in these inputs." : "Personalized tips appear after calculation."}</p></div></div>{result && sum > 0 && <ul>{recommendations.map(item => <li key={item}>{item}</li>)}</ul>}</div>
          <button className="primary-button save-button" type="button" disabled={!snapshot || changed || !historyReady} onClick={() => { if(snapshot) persist(upsertRecord(history, snapshot)); }}>Save monthly record</button><div className="target-box"><label htmlFor="target">Plan a reduction: <strong>{target}%</strong></label><input id="target" type="range" min="5" max="50" step="5" value={target} onChange={e => setTarget(Number(e.target.value))}/><p>{result ? "Target: " + (result.totalKgCO2e * (1 - target / 100)).toFixed(2) + " kg/month — reduce by " + (result.totalKgCO2e * target / 100).toFixed(2) + " kg." : "Calculate a footprint to estimate a reduction target."}</p></div><div className="export-actions"><button type="button" disabled={!snapshot || changed} onClick={() => { if(snapshot) downloadCsv(buildCsv(snapshot.input, snapshot.result, recommendations, new Date(), snapshot), "carbon-footprint-" + date() + (snapshot.sample ? "-example" : "") + ".csv"); }}><Icon name="download"/> Download CSV</button><button type="button" disabled={!snapshot || changed} onClick={() => { if(snapshot) downloadPdf(createPdf(snapshot.input, snapshot.result, recommendations, new Date(), snapshot), "carbon-footprint-" + date() + (snapshot.sample ? "-example" : "") + ".pdf"); }}><Icon name="download"/> Download PDF</button></div>
        </section>
      </div>
      <section className="card history-card" id="history">
        <div className="card-heading"><div><h2>Monthly history</h2><p>Records stay in this browser. Saving the same month replaces that record; example records are separate.</p></div><button className="secondary-button" type="button" disabled={!historyReady} onClick={loadDemo}>Load demo history</button></div>
        {message && <p className="notice" role="status">{message}</p>}
        {history.length ? <div className="history-list">{history.map(record => {
          const max = Math.max(1, ...history.map(item => item.result.totalKgCO2e));
          return <div className="history-row" key={record.month + record.sample}><div><strong>{record.month}</strong><small>{record.sample ? "Example" : "Personal"}</small></div><div className="history-bar"><i style={{width: record.result.totalKgCO2e / max * 100 + "%"}}/></div><b>{record.result.totalKgCO2e.toLocaleString()} kg</b><div className="history-actions"><button type="button" className="text-button" onClick={() => openRecord(record)}>Open</button><button type="button" className="text-button muted" aria-label={"Delete " + record.month + (record.sample ? " example" : " personal")} onClick={() => persist(history.filter(item => item.month !== record.month || item.sample !== record.sample))}>Delete</button></div></div>;
        })}</div> : <p className="empty">No records yet. Calculate and save a month, or load three labeled example months to explore the demo.</p>}
      </section>
      <footer id="methodology" className="methodology"><span className="group-icon"><Icon name="leaf"/></span><div><h2>About this estimate</h2><p>Prototype estimates only. Emission factors are illustrative defaults, not official reporting factors. Use documented, region-specific factors for formal carbon accounting.</p></div><a href="https://github.com/Rixshi04/carbon-foot-print-tracker">Project source <Icon name="arrow"/></a></footer>
    </main>
  );
}
