import { execFileSync } from "node:child_process";
import { defineConfig } from "vite";

const {
  GITHUB_SHA,
  GITHUB_RUN_NUMBER,
  GITHUB_RUN_ATTEMPT,
  npm_package_version,
} = process.env;
const builtAt = new Date().toISOString();
const build = {
  version: GITHUB_RUN_NUMBER
    ? `${npm_package_version}.${GITHUB_RUN_NUMBER}.${GITHUB_RUN_ATTEMPT}`
    : `${npm_package_version}-local.${Date.now()}`,
  builtAt,
  commit:
    GITHUB_SHA ||
    execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
      encoding: "utf8",
    }).trim(),
};
export default defineConfig({
  base: "/BnBEskate/",
  define: { __BUILD__: JSON.stringify(build) },
  plugins: [
    {
      name: "build-info",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "build.json",
          source: JSON.stringify(build),
        });
      },
    },
  ],
});
