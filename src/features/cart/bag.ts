import { colors, products, usd } from "../catalog/products";
export type Line = {
  id: number;
  choices: number[];
  qty: number;
  accent?: number;
};
export const key = "bnb-bag-v1";
export const unit = (line: Line) =>
  products[line.id].groups.reduce(
    (sum, g, i) => sum + (g.options[line.choices[i]]?.extra ?? 0),
    products[line.id].price,
  );
export const options = (l: Line) =>
  products[l.id].groups
    .map((g, i) => g.options[l.choices[i]].label)
    .join(" / ") +
  (l.accent === undefined ? "" : ` — ${colors[l.accent].name}`);
export const subtotal = (lines: Line[]) =>
  lines.reduce((sum, l) => sum + unit(l) * l.qty, 0);
export function brief(lines: Line[]) {
  return [
    "BnB concept inquiry — please confirm availability, fit, support, timing and delivered price.",
    ...lines.map(
      (l) =>
        `${l.qty} × ${products[l.id].name} — ${options(l)} — ${usd(unit(l) * l.qty)}${l.id < 2 ? ` · ${products[l.id].groups[0].options[l.choices[0]].hint}` : ""}`,
    ),
    `Sample subtotal ${usd(subtotal(lines))} USD before shipping and tax.`,
  ].join("\n");
}
export function merge(lines: Line[], line: Line, index = -1) {
  const others = lines.filter((_, i) => i !== index);
  const match = others.find(
    (l) =>
      l.id === line.id &&
      l.accent === line.accent &&
      l.choices.join() === line.choices.join(),
  );
  if (match) match.qty += line.qty;
  else others.splice(index < 0 ? others.length : index, 0, line);
  return others;
}
export function read(): Line[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(data)) return [];
    let lines: Line[] = [];
    for (const { id, choices, qty, accent } of data) {
      if (
        !Number.isInteger(id) ||
        !products[id] ||
        !Number.isInteger(qty) ||
        (accent !== undefined &&
          (id > 1 ||
            !Number.isInteger(accent) ||
            !colors[accent] ||
            choices?.[2] !== 1)) ||
        qty < 1 ||
        !Array.isArray(choices) ||
        choices.length !== products[id].groups.length ||
        !products[id].groups.every(
          (g, i) => Number.isInteger(choices[i]) && g.options[choices[i]],
        )
      )
        return [];
      lines = merge(lines, { id, choices, qty, accent });
    }
    return lines.reduce((n, l) => n + l.qty, 0) <= 9999 ? lines : [];
  } catch {
    return [];
  }
}
