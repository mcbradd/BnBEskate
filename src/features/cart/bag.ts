import { colors, products, usd } from "../catalog/products";
export type Line = {
  id: number;
  choices: number[];
  qty: number;
  paint?: number[];
};
export const key = "bnb-bag-v1";
export const finishNames = [
  "Deck",
  "Wheel rims",
  "Truck hangers",
  "Drive plates",
  "Battery case",
  "Motor housings",
] as const;
export function finishSummary(paint: number[]): string {
  if (paint[0] >= 0 && paint.every((color) => color === paint[0]))
    return `All parts — ${colors[paint[0]].name}`;
  return paint
    .map((color, i) =>
      color === -1 ? "" : `${finishNames[i]} — ${colors[color].name}`,
    )
    .filter(Boolean)
    .join(" / ");
}
export const unit = (line: Line) =>
  products[line.id].groups.reduce(
    (sum, g, i) => sum + (g.options[line.choices[i]]?.extra ?? 0),
    products[line.id].price,
  );
export const options = (l: Line) =>
  products[l.id].groups
    .map((g, i) => g.options[l.choices[i]].label)
    .join(" / ") + (l.paint ? ` / ${finishSummary(l.paint)}` : "");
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
      l.paint?.join() === line.paint?.join() &&
      l.choices.join() === line.choices.join(),
  );
  if (match) match.qty += line.qty;
  else others.splice(index < 0 ? others.length : index, 0, line);
  return others;
}
export function read(): Line[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(data) || data.length > 9999) return [];
    let lines: Line[] = [];
    for (const { id, choices, qty, accent, paint } of data) {
      if (
        !Number.isInteger(id) ||
        !products[id] ||
        !Number.isInteger(qty) ||
        qty < 1 ||
        !Array.isArray(choices) ||
        choices.length !== products[id].groups.length ||
        !products[id].groups.every(
          (g, i) => Number.isInteger(choices[i]) && g.options[choices[i]],
        )
      )
        return [];
      const line: Line = { id, choices, qty };
      if (id < 2 && choices[2] === 1) {
        // Earlier bags stored one accent, or only the Color match choice.
        const finish =
          paint === undefined
            ? Array(finishNames.length).fill(
                accent === undefined ? (id ? 1 : 3) : accent,
              )
            : paint;
        if (
          (paint !== undefined && accent !== undefined) ||
          !Array.isArray(finish) ||
          finish.length !== finishNames.length ||
          !finish.every(
            (color) =>
              Number.isInteger(color) && color >= -1 && color < colors.length,
          ) ||
          !finish.some((color) => color >= 0)
        )
          return [];
        line.paint = finish;
      } else if (paint !== undefined || accent !== undefined) return [];
      lines = merge(lines, line);
    }
    return lines.reduce((n, l) => n + l.qty, 0) <= 9999 ? lines : [];
  } catch {
    return [];
  }
}
