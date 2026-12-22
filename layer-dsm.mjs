// Prints a layer-level Dependency Structure Matrix from dependency-cruiser JSON.
// Usage: node layer-dsm.mjs re-output/deps.json
import { readFileSync } from "node:fs";

const { modules } = JSON.parse(readFileSync(process.argv[2], "utf8"));

// Order matters: the most specific folder comes first.
const LAYERS = [
  ["admin pages", "src/pages/admin/"],
  ["pages", "src/pages/"],
  ["ui kit", "src/components/ui/"],
  ["components", "src/components/"],
  ["contexts", "src/contexts/"],
  ["hooks", "src/hooks/"],
  ["supabase", "src/integrations/"],
  ["lib", "src/lib/"],
  ["assets", "src/assets/"],
];
const ORDER = ["app root", "pages", "admin pages", "components", "hooks", "contexts", "supabase", "ui kit", "lib", "assets"];
const layerOf = (path) => (LAYERS.find(([, prefix]) => path.startsWith(prefix)) ?? ["app root"])[0];

const count = {};
const files = {};
for (const m of modules) {
  const from = layerOf(m.source);
  files[from] = (files[from] ?? 0) + 1;
  for (const d of m.dependencies) {
    const key = `${from}>${layerOf(d.resolved)}`;
    count[key] = (count[key] ?? 0) + 1;
  }
}

console.log("Row imports column. Number = import links.\n");
const cell = (v) => String(v).padStart(12);
console.log("".padEnd(18) + ORDER.map(cell).join(""));
for (const r of ORDER) {
  console.log(`${r} (${files[r] ?? 0})`.padEnd(18) + ORDER.map((c) => cell(count[`${r}>${c}`] ?? "-")).join(""));
}
