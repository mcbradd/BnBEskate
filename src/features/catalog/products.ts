type Option = { label: string; extra: number; hint: string };
export type Group = { name: string; options: Option[] };
type Product = {
  name: string;
  tag: string;
  price: number;
  description: string;
  alt: string;
  groups: Group[];
};
const pack: Group = {
  name: "Battery",
  options: [
    {
      label: "900 Wh",
      extra: 0,
      hint: "The lighter pack for shorter sessions.",
    },
    {
      label: "1,200 Wh",
      extra: 400,
      hint: "More capacity at the cost of extra weight.",
    },
  ],
};
const finish: Group = {
  name: "Finish",
  options: [
    {
      label: "Standard",
      extra: 0,
      hint: "Choose a color under the board to customize a part.",
    },
    {
      label: "Color match",
      extra: 180,
      hint: "One charge covers all six parts. Bring a paint reference to the shop.",
    },
  ],
};
const sizes: Group = {
  name: "Size",
  options: ["S", "M", "L", "XL", "XXL"].map((label) => ({
    label,
    extra: 0,
    hint: "",
  })),
};
export const products: Product[] = [
  {
    name: "Apex R",
    tag: "Racing",
    price: 3200,
    alt: "Black race deck with red hubs and slick tires",
    description:
      "Low carbon deck, twin belt drive and 6″ slicks for paved circuits. Less clearance over bumps.",
    groups: [
      {
        name: "Track focus",
        options: [
          {
            label: "Technical corners",
            extra: 0,
            hint: "Ask how the truck setup affects turn-in.",
          },
          {
            label: "Long straights",
            extra: 0,
            hint: "Ask about stability and gearing on your circuit.",
          },
        ],
      },
      pack,
      finish,
    ],
  },
  {
    name: "Ridge X",
    tag: "Off-road",
    price: 3600,
    alt: "Olive mountainboard with bronze hubs and knobby tires",
    description:
      "Flex composite deck, twin gear drive and 8″ knobbies for dirt. More clearance, more rolling resistance.",
    groups: [
      {
        name: "Trail surface",
        options: [
          {
            label: "Hardpack",
            extra: 0,
            hint: "Ask about tread wear on firm trails.",
          },
          {
            label: "Loose trails",
            extra: 0,
            hint: "Ask about tread depth and spare tubes for loose dirt.",
          },
        ],
      },
      pack,
      finish,
    ],
  },
  {
    name: "Crew Tee",
    tag: "Black / Relaxed",
    price: 42,
    alt: "Black short sleeve shirt with white BnB back print",
    description:
      "Heavy cotton jersey with a relaxed shoulder and a full back print.",
    groups: [sizes],
  },
  {
    name: "Paddock Hoodie",
    tag: "Black / Oversized",
    price: 88,
    alt: "Black pullover with white BnB chest print and kangaroo pocket",
    description:
      "Oversized brushed cotton fleece with a front pocket and chest print.",
    groups: [sizes],
  },
];
export const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`;
export function photo(id: number) {
  return `<span role="img" aria-label="${products[id].alt}" class="photo item${id}"></span>`;
}
export function card(id: number) {
  const p = products[id];
  return `<button type="button" data-product="${id}" class="card">
<span class="art">${photo(id)}<span class="tag">${p.tag}</span></span>
<span class="row"><span class="name">${p.name}</span><span>${id < 2 ? "From " : ""}${usd(p.price)}</span></span>
<span class="description">${p.description}</span><span class="link">${id < 2 ? "Customize in 3D" : "Choose size"}</span></button>`;
}
export const colors = [
  { name: "Signal red", hex: "#fa3820" },
  { name: "Glacier blue", hex: "#12bbfa" },
  { name: "Volt yellow", hex: "#d5ff0c" },
  { name: "Copper", hex: "#dd843c" },
  { name: "Violet", hex: "#a377ff" },
  { name: "Ice white", hex: "#eff4ff" },
];
export const finishNames = [
  "Deck",
  "Wheel rims",
  "Truck hangers",
  "Drive plates",
  "Battery case",
  "Motor housings",
] as const;
