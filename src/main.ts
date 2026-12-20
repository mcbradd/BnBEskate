import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow/latin-900-italic.css";
import "@fontsource/barlow/latin-400.css";
import "./style.css";
import "./builder.css";

declare const __BUILD__: { version: string; builtAt: string; commit: string };
const { version, builtAt, commit } = __BUILD__;
const label = document.querySelector("#version");
const time = document.querySelector("time");
if (label && time) {
  label.textContent = `v${version}`;
  time.dateTime = builtAt;
  time.title = `${builtAt} · ${commit}`;
  time.textContent = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  }).format(new Date(builtAt));
}

import "./features/catalog/home";
import "./responsive.css";
