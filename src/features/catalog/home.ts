import { bag, configure } from "../cart/store";
import { card, products, usd } from "./products";
import { ride } from "./ride";

const get = (id: string) => document.getElementById(id) as HTMLElement;
get("models").innerHTML = card(0) + card(1);
get("gear").innerHTML = card(2) + card(3);
get("bag").onclick = () => bag();
for (const el of document.querySelectorAll<HTMLElement>("[data-product]"))
  el.onclick = () => configure(Number(el.dataset.product));

const specs = get("specs");
const comparison = get("comparison");
comparison.innerHTML = `<table aria-label="Board concept comparison">
<thead><tr><th>Specs</th><th scope="col">Apex R</th><th scope="col">Ridge X</th></tr></thead>
<tbody>${[
  ["Terrain", "Paved circuits", "Dirt trails"],
  ["Tires", "6″ slicks", "8″ knobbies"],
  ["Deck", "Low carbon", "Flex composite"],
  ["Drive", "Twin belt", "Twin gear"],
  ["Tradeoff", "Less ground clearance", "Higher rolling resistance"],
  ["Battery", "900 Wh", "900 Wh"],
  ["From", usd(products[0].price), usd(products[1].price)],
]
  .map(
    ([label, race, dirt]) =>
      `<tr><th scope="row">${label}</th><td>${race}</td><td>${dirt}</td></tr>`,
  )
  .join("")}
</tbody></table><p>Both builds offer a 1,200 Wh pack (+$400) and color match (+$180). Sample prices in USD.</p>`;
specs.onclick = () => {
  comparison.hidden = !comparison.hidden;
  specs.setAttribute("aria-expanded", String(!comparison.hidden));
};

const hero = document.querySelector(".hero") as HTMLElement;
const scene = document.querySelector(".scene") as HTMLImageElement;
const title = document.querySelector("h1") as HTMLElement;
const motion = ride(hero, scene);
let current = -1;
function campaign(dirt: boolean, animate = false) {
  const id = dirt ? 1 : 0;
  if (id === current) return;
  current = id;
  motion.change(dirt, animate, () => showProduct(id));
  scene.src =
    import.meta.env.BASE_URL + (dirt ? "trail-dirt.webp" : "circuit.webp");
  scene.alt = dirt
    ? "Illustration of a mountainboard rider carving through forest dust"
    : "Illustration of a helmeted racer on a sunset circuit";
  get("mode-race").setAttribute("aria-pressed", String(!dirt));
  get("mode-dirt").setAttribute("aria-pressed", String(dirt));
}
function showProduct(id: number) {
  const dirt = id === 1;
  hero.classList.toggle("dirt", dirt);
  title.innerHTML = dirt
    ? "Cut through<span> dirt.</span>"
    : "Own the<span> apex.</span>";
  get("lead").textContent = dirt
    ? "Custom electric skateboards for the trail."
    : "Custom electric skateboards for the track.";
  get("build").textContent = `Build your ${products[id].name}`;
  get("build").onclick = () => configure(id);
  get("inspect").onclick = () => configure(id, -1, true);
  get("from").textContent = `From ${usd(products[id].price)}`;
}
for (const name of ["race", "dirt"]) {
  get(`mode-${name}`).onclick = () => {
    history.replaceState(null, "", `#${name}`);
    campaign(name === "dirt", true);
  };
}
function route() {
  campaign(location.hash === "#dirt");
  if (["#race", "#dirt"].includes(location.hash)) window.scrollTo(0, 0);
}
route();
window.addEventListener("hashchange", () => {
  if (["#race", "#dirt", ""].includes(location.hash)) route();
});
