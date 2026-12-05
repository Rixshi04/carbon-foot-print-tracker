# Ecotrack — Carbon Footprint Tracker

A responsive, self-contained sustainability dashboard built with Next.js 14, React 18, TypeScript and CSS. It estimates personal monthly greenhouse-gas emissions, tracks historical records and supports a complete interactive demo without an account or external service.

## Run locally

```bash
npm install
npm run dev
```
Open http://localhost:3000. Use **Try example** to calculate a sample footprint or **Load demo history** for three example months and a month-over-month comparison.

## Features
- Six activity inputs grouped into energy, transport and waste.
- Month selection, input validation and CO₂e calculations in kg and tonnes.
- Donut chart, category bars and rule-based recommendations.
- Monthly record creation, replacement, reopening and deletion.
- Browser localStorage persistence with invalid-record recovery; example records are kept separate from personal records.
- Previous-calendar-month comparison and percentage reduction planner.
- CSV and PDF reports containing the selected month, inputs, data type and results.
- Export/save controls disabled after edits until recalculation.
- Responsive layouts, semantic forms and keyboard focus indicators.

## Architecture
- `app/page.tsx`: interactive dashboard and record workflow.
- `app/globals.css`: responsive design system.
- `lib/carbon.ts`: calculation and recommendations.
- `lib/history.ts`: record validation, normalization, comparison and persistence helpers.
- `lib/exports.ts`: CSV/PDF reporting.
- `tests/`: Jest unit and React Testing Library integration tests.

## Methodology
| Activity | Prototype factor |
|---|---:|
| Electricity | 0.70 kg CO₂e/kWh |
| Fuel | 2.31 kg CO₂e/litre |
| Car | 0.17 kg CO₂e/km |
| Public transport | 0.08 kg CO₂e/km |
| Flight | 0.25 kg CO₂e/km |
| Waste | 0.50 kg CO₂e/kg |

Enter distinct activities; avoid counting fuel and car distance for the same travel. These factors are illustrative, not official reporting factors. No verified offset or avoided-emission claims are made. Recommendations are deterministic rules, not AI predictions.

## Verification
```bash
npm run typecheck
npm test
npm run build
```
GitHub Actions runs these checks on pushes to main/redesign branches and pull requests to main. See TEST_PLAN.md for manual browser acceptance scenarios. A test written is not a test passed: review the workflow result before release.

## Deployment
Import the repository into Vercel as a Next.js project, select the reviewed branch, and deploy with the default Next.js build settings. No environment variables or API keys are required for this browser-only MVP.

## Scope
This is a complete local-first demo, not a production multi-user carbon accounting service. Data is stored on the current browser/device, can be cleared by browser settings, and is not synced to a server. Accounts, shared databases, region-specific certified factors, and IoT integration are future extensions.
