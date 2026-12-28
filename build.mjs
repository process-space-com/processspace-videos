// Builds one HyperFrames project per film, language and shape: build/<film>-<lang>-<wide|tall>/.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { maja } from "./films/maja.mjs";
import { timeOff } from "./films/time-off.mjs";

const SHAPES = { wide: { width: 1920, height: 1080 }, tall: { width: 1080, height: 1920 } };
const FILMS = [
  { name: "maja", make: maja, langs: ["sl"], shapes: ["tall"] },
  { name: "time-off", make: timeOff, langs: ["sl", "en"], shapes: ["wide", "tall"] },
];
const SFX = "node_modules/hyperframes/dist/skills/media-use/audio/assets/sfx";

rmSync("build", { recursive: true, force: true });
for (const { name, make, langs, shapes } of FILMS) for (const lang of langs) for (const shape of shapes) {
  const id = `${name}-${lang}-${shape}`, dir = `build/${id}`, made = make({ lang, shape, ...SHAPES[shape] });
  const { html, sfx = [] } = typeof made === "string" ? { html: made } : made;
  mkdirSync(`${dir}/assets`, { recursive: true });
  cpSync("assets/fonts", `${dir}/assets/fonts`, { recursive: true });
  cpSync("node_modules/gsap/dist/gsap.min.js", `${dir}/assets/gsap.min.js`);
  for (const f of sfx) cpSync(`${SFX}/${f}.mp3`, `${dir}/assets/sfx/${f}.mp3`);
  for (const f of new Set([...html.matchAll(/assets\/((?:shots|templates|maja|voice|logo)[\w@./-]*\.\w+)/g)].map((m) => m[1]))) {
    const from = [`assets/${f}`, `assets/${f.replace("maja/", `maja/${lang}/`)}`, f].find((p) => existsSync(p));
    if (!from) throw new Error(`${id}: ${f} is missing`);
    cpSync(from, `${dir}/assets/${f}`);
  }
  writeFileSync(`${dir}/index.html`, html);
  writeFileSync(`${dir}/package.json`, JSON.stringify({ name: id, private: true }) + "\n");
  console.log("built", id, made.length && typeof made !== "string" ? `${made.length} s` : "");
}
