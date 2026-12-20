import { bag, configure } from "../cart/store";
import { card, products, usd } from "./products";

const get = (id: string) => document.getElementById(id) as HTMLElement;
get("models").innerHTML = card(0) + card(1);
get("gear").innerHTML = card(2) + card(3);
get("bag").onclick = () => bag();
for (const el of document.querySelectorAll<HTMLElement>("[data-product]"))
  el.onclick = () => configure(Number(el.dataset.product));
function campaign(dirt: boolean) {
  const id = dirt ? 1 : 0;
  const image = document.querySelector(".scene") as HTMLImageElement;
  image.src = `${import.meta.env.BASE_URL + (dirt ? "dirt" : "race")}.webp`;
  image.alt = dirt
    ? "Illustration of a mountainboard rider carving through forest dust"
    : "Illustration of a helmeted racer on a sunset circuit";
  get("mode-race").setAttribute("aria-pressed", String(!dirt));
  get("mode-dirt").setAttribute("aria-pressed", String(dirt));
  const title = document.querySelector("h1") as HTMLElement;
  title.innerHTML = `${dirt ? "Cut through<br/>dirt" : "Own the<br/>apex"}<span>.</span>`;
  get("lead").textContent = dirt
    ? "Custom electric skateboards for the trail."
    : "Custom electric skateboards for the track.";
  get("build").textContent = `Build your ${products[id].name}`;
  get("build").onclick = () => configure(id);
  get("from").textContent = `From ${usd(products[id].price)}`;
}
for (const name of ["race", "dirt"]) {
  get(`mode-${name}`).onclick = () => {
    history.replaceState(null, "", `#${name}`);
    campaign(name === "dirt");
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
