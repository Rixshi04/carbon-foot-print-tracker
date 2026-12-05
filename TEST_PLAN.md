# Ecotrack acceptance test plan

Status: Not executed in a real browser. Record browser, device, commit, observed result and pass/fail for each scenario before release.

| ID | Scenario | Expected result |
|---|---|---|
| UI-01 | Visit dashboard at 1440px and 375px | Layout adapts without horizontal overflow; controls remain usable |
| UI-02 | Navigate with Tab and Enter | Visible focus, logical order, accessible controls |
| CAL-01 | Enter 100 kWh, 10 L, 100 car km, 50 public km, 100 flight km, 20 kg waste | 149.1 kg total; energy 93.1, transport 46, waste 10 |
| CAL-02 | Enter all zeros | 0 kg, no misleading contribution chart |
| CAL-03 | Enter negative or non-finite activity | Invalid activity is rejected; no invalid report |
| DEM-01 | Click Try example | Labeled example shows 206.5 kg |
| DEM-02 | Load demo history twice | Three example records for selected month and two preceding months; no duplicates |
| HIST-01 | Calculate, save, reload | Personal record survives browser reload |
| HIST-02 | Save same personal month again | Existing record replaced; example record unaffected |
| HIST-03 | Open and delete a record | Correct activity loads; deleted record disappears and stays deleted on reload |
| HIST-04 | Compare with prior calendar month | Correct signed kg and percentage; zero baseline has no percentage |
| EXP-01 | Download CSV and PDF | Files open, report month, type, inputs, total, breakdown and recommendations match estimate |
| EXP-02 | Edit activity after calculation | Save and exports disabled until recalculation |
| GOAL-01 | Select 20% reduction on example | Target 165.20 kg and reduction 41.30 kg |
| ERR-01 | Block localStorage or corrupt stored JSON | App remains usable; no crash; storage failure communicated |
| RESET-01 | Reset activity | Form and estimate clear; history is preserved |

Automated verification: npm run typecheck, npm test, npm run build. GitHub Actions runs all three commands. Manual device/browser checks are separate.
