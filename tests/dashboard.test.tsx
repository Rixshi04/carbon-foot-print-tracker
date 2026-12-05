import { render, screen, fireEvent, within } from "@testing-library/react";
import Home from "../app/page";
import { STORAGE_KEY } from "../lib/history";
import { downloadCsv, downloadPdf } from "../lib/exports";
jest.mock("../lib/exports", () => ({ ...jest.requireActual("../lib/exports"), downloadCsv: jest.fn(), downloadPdf: jest.fn() }));
beforeEach(() => { localStorage.clear(); jest.clearAllMocks(); });
test("empty state prevents saving and downloads", () => {
  render(<Home />);
  expect(screen.getByRole("button", { name: "Save monthly record" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Download CSV" })).toBeDisabled();
});
test("example computes, exports, and saves; editing invalidates old results", () => {
  render(<Home />);
  fireEvent.click(screen.getByRole("button", { name: "Try example" }));
  expect(screen.getByText("206.5", { exact: false, selector: ".total" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Download CSV" }));
  expect(downloadCsv).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Download PDF" }));
  expect(downloadPdf).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Save monthly record" }));
  expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")).toHaveLength(1);
  fireEvent.change(screen.getByRole("spinbutton", { name: /Electricity/ }), { target: { value: "100" } });
  expect(screen.getByRole("button", { name: "Download CSV" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Calculate footprint" }));
  expect(screen.getByRole("button", { name: "Download CSV" })).toBeEnabled();
});
test("demo history survives remount, supports opening and deleting records", () => {
  const view = render(<Home />);
  fireEvent.click(screen.getByRole("button", { name: "Load demo history" }));
  expect(screen.getAllByRole("button", { name: "Open" })).toHaveLength(3);
  view.unmount();
  render(<Home />);
  expect(screen.getAllByRole("button", { name: "Open" })).toHaveLength(3);
  fireEvent.click(screen.getAllByRole("button", { name: "Open" })[0]);
  expect(screen.getByText(/vs previous month/)).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("button", { name: /^Delete/ })[0]);
  expect(screen.getAllByRole("button", { name: "Open" })).toHaveLength(2);
});
test("reset clears current estimate without removing history", () => {
  render(<Home />);
  fireEvent.click(screen.getByRole("button", { name: "Load demo history" }));
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.getByText("Awaiting your first calculation")).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Open" })).toHaveLength(3);
});
