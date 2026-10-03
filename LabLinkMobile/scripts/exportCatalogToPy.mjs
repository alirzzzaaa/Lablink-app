import { TECHNIQUE_CATALOG, URGENCY_MULTIPLIERS, URGENCY_HINTS } from "../src/utils/techniqueCatalog.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(
  __dirname,
  "../../lablink-backend/app/technique_catalog.py"
);

const pyStr = (s) => JSON.stringify(s);

const lines = [];
lines.push('"""Full lab test catalog mirrored from the mobile app."""');
lines.push("");
lines.push("URGENCY_MULTIPLIERS = {");
for (const [k, v] of Object.entries(URGENCY_MULTIPLIERS)) {
  lines.push(`    "${k}": ${v},`);
}
lines.push("}");
lines.push("");
lines.push("URGENCY_HINTS = {");
for (const [k, v] of Object.entries(URGENCY_HINTS)) {
  lines.push(`    "${k}": ${pyStr(v)},`);
}
lines.push("}");
lines.push("");
lines.push('def estimate_price(min_price, urgency="NORMAL"):');
lines.push('    key = str(urgency or "NORMAL").upper()');
lines.push('    mult = URGENCY_MULTIPLIERS.get(key, URGENCY_MULTIPLIERS["NORMAL"])');
lines.push("    return int(round(float(min_price) * mult))");
lines.push("");
lines.push("def find_technique(name: str):");
lines.push("    if not name:");
lines.push("        return None");
lines.push("    needle = name.strip().lower()");
lines.push("    for item in TECHNIQUE_CATALOG:");
lines.push('        if item["name"].lower() == needle:');
lines.push("            return item");
lines.push("    for item in TECHNIQUE_CATALOG:");
lines.push('        if needle in item["name"].lower():');
lines.push("            return item");
lines.push("    return None");
lines.push("");
lines.push('def with_urgency_prices(urgency="NORMAL"):');
lines.push("    out = []");
lines.push("    for item in TECHNIQUE_CATALOG:");
lines.push("        row = dict(item)");
lines.push('        row["estimated_price"] = estimate_price(item["min_price"], urgency)');
lines.push("        out.append(row)");
lines.push("    return out");
lines.push("");
lines.push("TECHNIQUE_CATALOG = [");
for (const t of TECHNIQUE_CATALOG) {
  lines.push("    {");
  lines.push(`        "id": ${pyStr(t.id)},`);
  lines.push(`        "name": ${pyStr(t.name)},`);
  lines.push(`        "code": ${pyStr(t.code)},`);
  lines.push(`        "category": ${pyStr(t.category)},`);
  lines.push(`        "min_price": ${t.min_price},`);
  lines.push(`        "typical_days": ${t.typical_days},`);
  lines.push(`        "description": ${pyStr(t.description)},`);
  lines.push("    },");
}
lines.push("]");
lines.push("");

fs.writeFileSync(outPath, lines.join("\n"), "utf8");
console.log("Wrote", TECHNIQUE_CATALOG.length, "tests to", outPath);
