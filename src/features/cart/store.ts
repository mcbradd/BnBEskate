import { explorer, mountExplorer } from "../catalog/explorer";
import { colors, photo, products, usd } from "../catalog/products";
import {
  brief,
  key,
  type Line,
  merge,
  options,
  read,
  subtotal,
  unit,
} from "./bag";

const dialog = document.querySelector("dialog") as HTMLDialogElement;
const find = (s: string) => dialog.querySelector<HTMLElement>(s) as HTMLElement;
let lines = read();
let volatile = false;
const count = () => lines.reduce((n, l) => n + l.qty, 0);
function badge() {
  const el = document.getElementById("count");
  if (el) el.textContent = String(count());
}
badge();
function save() {
  badge();
  try {
    localStorage.setItem(key, JSON.stringify(lines));
    volatile = false;
  } catch {
    volatile = true;
  }
}
let release: (() => void) | undefined;
dialog.onclose = () => {
  if (!dialog.open) release?.();
};
function show(title: string, body: string) {
  release?.();
  release = undefined;
  dialog.classList.remove("builder");
  dialog.innerHTML = `<div class="bar"><h2 id="title" tabindex="-1">${title}</h2><button type="button" aria-label="Close" id="close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 16M20 4 4 20"/></svg></button></div><div class="inside">${body}</div>`;
  find("#close").onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  find("#title").focus({ preventScroll: true });
}
const terms =
  "Concept preview · USD before shipping and tax. Confirm availability, fit, warranty and timing with BnB.";
export function configure(id: number, index = -1, inspect = false) {
  const p = products[id];
  const board = id < 2;
  const draft: Line = {
    id,
    accent: lines[index]?.accent,
    qty: lines[index]?.qty ?? 1,
    choices:
      lines[index]?.choices.slice() ?? p.groups.map(() => (board ? 0 : -1)),
  };
  show(
    p.name,
    `${board ? explorer(id) : photo(id)}<div class="setup"><p>${p.description}</p>
${
  board
    ? "<p>Includes a remote and charger. Discuss your setup with BnB.</p>"
    : "<details><summary>Size guide</summary><p>Sample body chest in inches, measured around the fullest point. S 34–36 · M 37–39 · L 40–42 · XL 43–45 · XXL 46–48. Confirm your fit with BnB.</p></details>"
}
<form novalidate>${p.groups.map((g, i) => `<fieldset><legend>${g.name}</legend><div class="choices">${g.options.map((o, j) => `<label><input type="radio" name="g${i}" value="${j}" ${draft.choices[i] === j ? "checked" : ""} required/><span>${o.label}${o.extra ? ` +${usd(o.extra)}` : ""}</span></label>`).join("")}</div><p class="hint" id="hint${i}"></p></fieldset>`).join("")}
${board ? `<fieldset id="colors" hidden><legend>Accent <span id="accent"></span></legend><div class="choices">${colors.map(({ name, hex }, i) => `<label><input type="radio" name="accent" aria-label="${name}" value="${i}"/><span style="--swatch:${hex}"></span></label>`).join("")}</div></fieldset>` : ""}
<p role="alert" id="error"></p><p class="terms">Concept illustrations. Confirm stock, fit, warranty and lead time with BnB.</p>
<div class="buy"><small>Sample price in USD before shipping and tax</small><button class="action" type="submit">${index < 0 ? "Add to bag" : "Save changes"}</button><strong aria-live="polite" id="total"></strong></div>
${index >= 0 ? '<button type="button" id="cancel">Cancel</button>' : ""}</form></div>`,
  );
  const view = board ? mountExplorer(find(".explorer"), id, inspect) : null;
  if (view) {
    dialog.classList.add("builder");
    release = view.dispose;
  }
  function update() {
    if (view) {
      find("#colors").hidden = draft.choices[2] !== 1;
      if (draft.accent !== undefined) {
        const chip = dialog.querySelector<HTMLInputElement>(
          `input[name=accent][value="${draft.accent}"]`,
        );
        if (chip) chip.checked = true;
        find("#accent").textContent = colors[draft.accent].name;
      }
      view.update(usd(unit(draft) * draft.qty), draft.choices[1], draft.accent);
    }
    p.groups.forEach((g, i) => {
      find(`#hint${i}`).textContent = g.options[draft.choices[i]]?.hint ?? "";
    });
    find("#total").textContent = usd(unit(draft) * draft.qty);
    find("#error").textContent = "";
  }
  update();
  if (index >= 0) find("#cancel").onclick = () => bag();
  const form = dialog.querySelector("form") as HTMLFormElement;
  form.onchange = (e) => {
    const input = e.target as HTMLInputElement;
    if (input.name === "accent") draft.accent = Number(input.value);
    else {
      draft.choices[Number(input.name.slice(1))] = Number(input.value);
      if (input.name === "g2")
        draft.accent = input.value === "1" ? (id ? 1 : 3) : undefined;
    }
    update();
    if (input.name === "g2" && input.value === "1")
      find("#colors").scrollIntoView({ block: "nearest" });
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (draft.choices.includes(-1)) {
      find("#error").textContent = "Choose a size to continue.";
      find("input").focus();
      return;
    }
    if (index < 0 && count() >= 9999) {
      find("#error").textContent =
        "Bag full. Remove an item before adding another.";
      return;
    }
    lines = merge(lines, draft, index);
    save();
    bag();
  };
}
type Stage = "bag" | "review" | "complete";
export function bag(stage: Stage = "bag") {
  const edit = stage === "bag";
  const done = stage === "complete";
  const board = lines.some((l) => l.id < 2);
  const summary = brief(lines);
  const back = '<button type="button" id="back">Continue shopping</button>';
  if (!lines.length) {
    show("Your bag", `<p>Your bag is empty.</p>${back}`);
    find("#back").onclick = () => dialog.close();
    return;
  }
  show(
    edit ? "Your bag" : done ? "Demo complete" : "Guest review",
    `
<p>${done ? "Bag cleared. No order, payment or inquiry was sent. Copy your summary before closing." : "Demo checkout only. No payment or order will be sent."}</p>
${volatile ? '<p role="status">Storage unavailable. Changes may not survive a reload.</p>' : ""}
${lines
  .map(
    (
      l,
      i,
    ) => `<div class="line">${photo(l.id)}<div><strong>${products[l.id].name} × ${l.qty}</strong><p>${options(l)}${l.accent === undefined ? "" : `<span aria-hidden="true" class="chip" style="background:${colors[l.accent].hex}"></span>`}</p>
${
  edit
    ? `<div class="tools"><button type="button" data-minus="${i}" aria-label="Decrease ${products[l.id].name}" ${l.qty === 1 ? "disabled" : ""}>−</button>
<button type="button" data-plus="${i}" aria-label="Increase ${products[l.id].name}" ${count() >= 9999 ? "disabled" : ""}>+</button>
<button type="button" data-edit="${i}">Edit</button><button type="button" data-remove="${i}">Remove</button></div>`
    : ""
}</div>
<b>${usd(unit(l) * l.qty)}</b></div>`,
  )
  .join("")}
<div class="row"><strong>Subtotal</strong><strong>${usd(subtotal(lines))}</strong></div><p class="terms">${terms}</p>
<h3>Ask BnB about this ${board ? "build" : "apparel"}</h3>
<p>Copy your summary, then paste it into the message field on BnB’s contact form in a new tab.</p>
<button type="button" class="copy" id="copy">Copy summary</button>
<textarea aria-label="Inquiry summary" readonly hidden></textarea><p role="status" id="feedback"></p>
<a class="action" href="https://www.bnbeskate.com/contact" target="_blank" rel="noopener">Open contact form</a>
${
  done
    ? back
    : `<button type="button" class="secondary" id="next">${edit ? "Guest demo checkout" : "Finish demo"}</button>
${edit ? back : '<button type="button" id="change">Back to bag</button>'}`
}
${edit && board ? '<a class="extra" href="#apparel">Add crew apparel</a>' : ""}`,
  );
  if (done) {
    lines = [];
    save();
  }
  if (done || edit) find("#back").onclick = () => dialog.close();
  else find("#change").onclick = () => bag();
  if (!done) find("#next").onclick = () => bag(edit ? "review" : "complete");
  if (edit && board) find(".extra").onclick = () => dialog.close();
  const area = dialog.querySelector("textarea") as HTMLTextAreaElement;
  const feedback = find("#feedback");
  find("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      feedback.textContent = "Copied. Paste into the contact form.";
    } catch {
      area.hidden = false;
      area.value = summary;
      area.focus();
      area.select();
      feedback.textContent = "Copy the selected text manually.";
    }
  };
  for (const btn of dialog.querySelectorAll<HTMLButtonElement>(
    ".tools button",
  )) {
    btn.onclick = () => {
      const d = btn.dataset;
      const i = Number(d.edit ?? d.plus ?? d.minus ?? d.remove);
      if (d.edit !== undefined) return configure(lines[i].id, i);
      if (d.remove !== undefined) lines.splice(i, 1);
      else lines[i].qty += d.plus !== undefined ? 1 : -1;
      save();
      const y = dialog.scrollTop;
      bag();
      dialog.scrollTop = y;
      const target =
        dialog.querySelector<HTMLElement>(
          `[data-${Object.keys(d)[0]}="${i}"]:enabled`,
        ) ?? dialog.querySelector<HTMLElement>(`[data-plus="${i}"]`);
      target?.focus();
    };
  }
}
