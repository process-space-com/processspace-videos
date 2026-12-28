// Builds one HyperFrames project per film, language and shape: build/<film>-<lang>-<wide|tall>/.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { timeOff } from "./films/time-off.mjs";

const FILMS = { "time-off": timeOff };
const SHAPES = { wide: { width: 1920, height: 1080 }, tall: { width: 1080, height: 1920 } };

rmSync("build", { recursive: true, force: true });
for (const [film, make] of Object.entries(FILMS)) {
  for (const lang of ["sl", "en"]) {
    for (const [shape, size] of Object.entries(SHAPES)) {
      const dir = `build/${film}-${lang}-${shape}`;
      mkdirSync(`${dir}/assets/shots`, { recursive: true });
      cpSync("assets/fonts", `${dir}/assets/fonts`, { recursive: true });
      cpSync("assets/logo-wide.svg", `${dir}/assets/logo-wide.svg`);
      cpSync("node_modules/gsap/dist/gsap.min.js", `${dir}/assets/gsap.min.js`);
      const html = make({ lang, shape, ...size });
      for (const [, name] of html.matchAll(/assets\/shots\/([\w-]+\.png)/g)) cpSync(`assets/shots/${name}`, `${dir}/assets/shots/${name}`);
      writeFileSync(`${dir}/index.html`, html);
      writeFileSync(`${dir}/package.json`, JSON.stringify({ name: `${film}-${lang}-${shape}`, private: true }) + "\n");
    }
  }
}
console.log("built", readFileSync("package.json", "utf8").match(/"name": "([^"]+)/)[1]);
