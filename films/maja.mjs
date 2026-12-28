// "Maja is on leave": 50 seconds, vertical, with a voice. The voice is the clock: every scene starts with its line.
import { existsSync, readFileSync } from "node:fs";

const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const WORDS = {
  sl: {
    title: "Maja je na dopustu", auto: "Samodejni odgovor", away: "Sem na dopustu.", back: "Vrnem se čez dva tedna.", approved: "Odobreno", url: "process-space.si",
    files: ["Dopust_v3_KONČNO.xlsx", "Obrazec NOV.docx", "RE: RE: FW: dopust", "Dopust_v3_KONČNO (2).xlsx", "Pravilnik 2019.pdf", "dopust-kopija.xlsx", "Kdo to ureja?", "Obrazec STAR.docx", "Navodila_osnutek.docx", "FW: kje je obrazec", "Dopusti_vsi.xlsx", "Vprašaj kadrovsko", "Obrazec NOV (1).docx", "Dopust_2024.xlsx"],
    templates: { "customer-complaint": "Reklamacije kupcev", "document-control": "Obvladovanje dokumentov", "employee-onboarding": "Uvajanje sodelavca", "incident-management": "Obvladovanje incidentov", "iso-9001-internal-audit": "Notranja presoja ISO 9001", recruitment: "Zaposlovanje", "change-management": "Obvladovanje sprememb", "order-to-cash": "Od naročila do plačila", "purchase-to-pay": "Nabava", "supplier-evaluation": "Ocenjevanje dobaviteljev", capa: "Korektivni ukrepi", "fmea-risk-analysis": "Analiza tveganj" },
  },
};
/** Silence before each line, in seconds. */
const GAPS = { ask: 0.3, r1: 0.35, r2: 0.1, r3: 0.1, away: 0.95, known: 0.75, draw: 1.05, flow: 0.45, no: 0.5, step: 0.95, phone: 0.95, ai: 1.0, decide: 0.5, approve: 1.15, wall: 1.35, end: 1.35, maja: 0.7 };
const TAIL = 2.8;
/** Where the step's instructions stand on the phone's picture (390 x 780). */
const LINES = [[40, 393, 122], [40, 416, 200], [40, 440, 168]];

export function maja({ lang, width: W, height: H }) {
  const t = WORDS[lang], lines = read("voice/maja.json")[lang], length = read(`voice/maja-${lang}.json`), leave = read(`assets/maja/${lang}/data.json`).leave;
  const at = {}, end = {}; let now = 0;
  for (const [id] of lines) { at[id] = +(now + GAPS[id]).toFixed(3); now = end[id] = +(at[id] + length[id]).toFixed(3); }
  const LENGTH = Math.ceil((now + TAIL) * 10) / 10;

  // When each word is said: its share of the line, with a breath after a comma or a full stop.
  const words = {};
  for (const [id, said, shown = said] of lines) {
    const list = shown.split(" "), weight = list.map((w) => w.length + 1.6 + (/[.?!]$/.test(w) ? 4.5 : /,$/.test(w) ? 2.5 : 0));
    weight[weight.length - 1] -= 4.5;
    const sum = weight.reduce((a, b) => a + b, 0); let a = at[id];
    words[id] = list.map((text, i) => { const start = a; a += (weight[i] / sum) * length[id]; return { text, start: +start.toFixed(3), end: +a.toFixed(3) }; });
  }
  const said = (id, n) => words[id][n].start;

  // Captions: cut at the end of a sentence and at a comma, and what is still longer than two lines in even parts. The
  // bubbles at the start are their own captions, and so is the logo.
  const groups = [], long = (g) => g.map((w) => w.text).join(" ").length > 26;
  for (const [id] of lines) if (!/^(ask|r\d)$/.test(id)) {
    const parts = [[]];
    words[id].forEach((w, i, all) => { const g = parts.at(-1); g.push(w); if (/[.?!]$/.test(w.text) || /,$/.test(w.text) && g.length > 1 && !/[.?!]$/.test(all[i + 1].text)) parts.push([]); });
    parts.filter((g) => g.length).forEach((g, n) => {
      if (id === "end" && n === 0) return;
      const half = long(g) ? Math.ceil(g.length / 2) : g.length;
      for (let i = 0; i < g.length; i += half) groups.push({ id, words: g.slice(i, i + half) });
    });
  }
  groups.forEach((g, i) => { g.start = g.words[0].start - 0.06; const next = groups[i + 1]; g.end = Math.min(g.words.at(-1).end + 0.45, next ? next.words[0].start - 0.07 : LENGTH); });
  const captions = groups.map((g, i) => `<div class="cap" id="cap${i}"><span class="line">${g.words.map((w, j) => `<b id="cap${i}w${j}">${w.text}</b>`).join(" ")}</span></div>`).join("");

  // The diagram, four times its size in the app.
  const K = 4, [sx, sy, ox, oy] = leave.edges[0].m;
  const node = ([id, [x, y, w, h]]) => `<img class="node" id="n-${id}" src="assets/maja/leave-node-${id}.png" alt="" style="left:${(x - 40) * K}px;top:${(y - 14) * K}px;width:${(w + 80) * K}px;height:${(h + 58) * K}px;transform-origin:${(40 + w / 2) * K}px ${(14 + h / 2) * K}px">`;
  const slug = (id) => id.replace(">", "-");
  const edges = leave.edges.map((e) => {
    const p = e.d.match(/-?[\d.]+/g).map(Number), [x1, y1, x2, y2] = p.slice(-4), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return `<path id="e-${slug(e.id)}" class="edge" pathLength="100" d="${e.d}"/><path id="a-${slug(e.id)}" class="arrow" d="M0 0L-12 -4.6L-12 4.6Z" transform="translate(${x2 + Math.cos(a * Math.PI / 180) * 3} ${y2 + Math.sin(a * Math.PI / 180) * 3}) rotate(${a})"/>`;
  }).join("");
  const labels = leave.labels.map(([text, x, y, w, h], i) => `<div class="lab" id="lab${i}" style="left:${x * K}px;top:${y * K}px;width:${w * K}px;height:${h * K}px">${text}</div>`).join("");
  const mid = (id) => { const [x, y, w, h] = leave.nodes[id]; return [(x + w / 2) * K, (y + h / 2) * K]; };
  const FY = 900;
  const see = ([x, y], s = 1, fy = FY) => ({ x: W / 2 - x * s, y: fy - y * s, scale: s });
  const V = Object.fromEntries(Object.keys(leave.nodes).map((id) => [id, see(mid(id))]));
  V.other = see(mid("other"), 0.6, 1090);
  const dive = see(mid("ask"), 5.2);

  // A tall screen of the app (768 x 1366) as large as the frame; the camera never looks past its edge.
  const F = W / 768;
  const look = (x, y, z, fy = 1010) => { const s = F * z, keep = (v, app, box) => Math.min(0, Math.max(box - app * s, v)); return { x: keep(W / 2 - x * s, 768, W), y: keep(fy - y * s, 1366, H), scale: s }; };
  const L = { ai0: look(384, 683, 1), ai1: look(640, 640, 2.35), ai2: { x: W - 768 * 1.9, y: 540, scale: 1.9 }, ai3: look(470, 700, 1.5), ok0: look(384, 700, 1.02), ok1: look(384, 690, 1.72), ok2: look(384, 683, 1) };
  const press = (p, c) => [c.x + p[0] * c.scale, c.y + p[1] * c.scale];
  const data = read(`assets/maja/${lang}/data.json`);
  const P = { apply: press(data.ai, L.ai2), ok: press(data.review, L.ok1), fresh: press([705, 634], L.ai1) };

  // The heap: files and notes from everywhere, the frame full of them.
  const heap = [[60, 640, -9], [560, 700, 7], [180, 860, 5], [610, 930, -6], [-60, 1050, 8], [420, 1130, -4], [700, 1200, 10], [80, 1290, -7], [480, 1370, 6], [-40, 1500, 5], [640, 1530, -9], [220, 1620, 8], [560, 1730, -5], [20, 1790, -3]];
  const kind = (f) => /xlsx/.test(f) ? ["#4e7020", "X"] : /docx/.test(f) ? ["#1576ab", "W"] : /pdf/.test(f) ? ["#d41e3d", "P"] : /^(RE|FW)/.test(f) ? ["#ffa800", "@"] : ["#7e8299", "?"];
  const files = t.files.map((f, i) => { const [x, y] = heap[i], [c, k] = kind(f); return `<div class="file" data-layout-ignore id="file${i}" style="left:${x}px;top:${y}px"><i style="background:${c}">${k}</i><span>${f}</span></div>`; }).join("");

  // The wall of templates: three columns that pass each other.
  const ids = Object.keys(t.templates);
  const card = (id, c, i) => `<div class="card" id="card${c}-${i}"><img src="assets/templates/template-${id}-${lang}@2.avif" alt=""><p>${t.templates[id]}</p></div>`;
  const wall = [0, 1, 2].map((c) => { const own = ids.filter((_, i) => i % 3 === c); return `<div class="col" id="col${c}">${[...own, ...own].map((id, i) => card(id, c, i)).join("")}</div>`; }).join("");

  const S = { heap: [0, at.draw + 0.35], flow: [at.draw - 0.35, at.step + 1.0], step: [at.step + 0.35, at.ai + 0.1], ai: [at.ai - 0.45, at.approve - 0.1], approve: [at.approve - 0.6, at.wall - 0.1], wall: [at.wall - 0.5, at.end - 0.1], end: [at.end - 0.65, LENGTH] };
  const scene = (id, inner) => { const n = Object.keys(S).indexOf(id), [a, b] = S[id].map((v) => +v.toFixed(3)); return `<section id="${id}" class="clip scene" data-start="${a}" data-duration="${+(b - a).toFixed(3)}" data-track-index="${n % 2 + 1}" style="z-index:${n + 1}"><div class="in" id="${id}-in">${inner}</div></section>`; };
  const pointer = (id) => `<svg id="${id}" class="cur" viewBox="0 0 24 24"><path d="M5 2.5 19 13l-6.3.9L9.4 20z" fill="#181c32" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const maja = (id) => `<div class="auto" id="${id}"><div class="who">M</div><div><small>${t.auto}</small><strong>${t.away}</strong><span>${t.back}</span></div></div>`;

  // Sound: [effect, second, volume, length, start in the file]
  const fx = [["impact-bass-1", 0, 0.5], ["pop", at.r1 - 0.05, 0.5], ["pop", at.r2 - 0.05, 0.5], ["pop", at.r3 - 0.05, 0.5], ["whoosh-cinematic", end.r3 - 0.5, 0.32, 1.6], ["impact-bass-2", at.away - 0.12, 0.75], ["notification", at.away - 0.05, 0.3], ["riser", at.draw - 1.15, 0.4, 1.0, 4.9], ["impact-bass-1", at.draw - 0.12, 0.5],
    ...[0, 1, 3, 7].map((n) => ["pop", said("flow", n), 0.42]), ["whoosh", at.no - 0.15, 0.4], ["pop", said("no", 3), 0.4], ["click", at.step + 0.24, 0.8], ["whoosh", at.step + 0.38, 0.5],
    ...[0, 1, 2].map((i) => ["click-soft", at.step + 1.25 + i * 0.5, 0.6]), ["whoosh-short", at.phone - 0.35, 0.5], ["whoosh", at.ai - 0.45, 0.5], ["sparkle", said("ai", 2), 0.4], ["click", at.decide + 0.62, 0.8], ["chime", at.decide + 0.72, 0.3, 1.6],
    ["whoosh", at.approve - 0.6, 0.5], ["click", at.approve + 0.98, 0.8], ["impact-bass-2", at.approve + 1.2, 0.7], ["whoosh-cinematic", at.wall - 0.75, 0.4, 2.4], ["impact-bass-1", said("wall", 5) - 0.04, 0.6], ["riser", at.end - 1.5, 0.3, 1.2, 4.7], ["impact-bass-2", at.end - 0.1, 0.55], ["notification", at.maja - 0.1, 0.35], ["pop", end.maja + 0.35, 0.4]];
  const LONG = { "impact-bass-1": 2.12, "impact-bass-2": 2.59, pop: 0.72, notification: 2.4, click: 0.37, "click-soft": 0.37, whoosh: 0.57, "whoosh-short": 0.57, sparkle: 1.8 };
  const voice = lines.map(([id]) => { const f = ["mp3", "wav"].map((x) => `voice/maja-${lang}/${id}.${x}`).find((p) => existsSync(p)); return f ? `<audio id="v-${id}" src="assets/${f}" data-start="${at[id]}" data-duration="${length[id]}" data-track-index="10" data-volume="1" data-audio-group="voiceover"></audio>` : ""; }).join("\n");
  const effects = fx.map(([f, s, v, d = LONG[f], m = 0], i) => { s = Math.max(0, s); return `<audio id="fx${i}" src="assets/sfx/${f}.mp3" data-start="${s.toFixed(3)}" data-duration="${Math.min(d, LENGTH - s).toFixed(3)}" data-media-start="${m}" data-track-index="${11 + i % 4}" data-volume="${v}" data-audio-group="sfx"></audio>`; }).join("\n");

  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${W}, height=${H}">
<title>${t.title}</title>
<script src="assets/gsap.min.js"></script>
<style>
${[500, 600, 700].flatMap((w) => [["latin-ext", "U+0100-02BA,U+1E00-1E9F,U+20A0-20C0"], ["latin", "U+0000-00FF,U+2000-206F,U+2122"]].map(([set, range]) => `@font-face{font-family:"Poppins PS";font-weight:${w};src:url("assets/fonts/poppins-${set}-${w}.woff2") format("woff2");unicode-range:${range}}`)).join("\n")}
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#071a28}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:"Poppins PS",sans-serif;color:#181c32}
.scene,.in{position:absolute;inset:0;overflow:hidden}
canvas{position:absolute;inset:0;width:100%;height:100%}
.night{background:radial-gradient(120% 70% at 50% 45%,#17496a 0%,#0c2c42 48%,#061622 100%)}
.day{background:radial-gradient(110% 60% at 50% 52%,#ffffff 0%,#e3f1f9 55%,#b9dbed 100%)}
.stage{position:absolute;inset:0;perspective:1500px;transform-style:preserve-3d}
.group{position:absolute;inset:0;transform-style:preserve-3d;transform-origin:540px 900px}
.say{position:absolute;padding:34px 46px;border-radius:46px;background:#fff;color:#0f2e42;font-weight:600;font-size:76px;line-height:1.12;letter-spacing:-.02em;box-shadow:0 30px 70px rgba(0,0,0,.4)}
#q{left:120px;top:310px;width:768px;padding:46px 54px;font-weight:700;font-size:112px;line-height:1.02;letter-spacing:-.035em;border-bottom-left-radius:12px}
#r1{left:270px;top:660px;background:#1383bf;color:#fff;border-bottom-right-radius:12px}
#r2{left:120px;top:865px;background:#d0e6f2;border-bottom-left-radius:12px}
#r3{left:120px;top:1070px;width:690px;background:#1383bf;color:#fff;border-bottom-right-radius:12px}
.huh{position:absolute;font-weight:700;line-height:1;color:#2b7fb0}
.file{position:absolute;display:flex;align-items:center;gap:24px;width:520px;height:140px;padding:0 28px;border-radius:26px;background:#fff;box-shadow:0 26px 60px rgba(0,0,0,.42);font-weight:600;font-size:32px;color:#3f4254;white-space:nowrap;overflow:hidden}
.file i{flex:none;display:grid;place-items:center;width:78px;height:88px;border-radius:14px;color:#fff;font-style:normal;font-weight:700;font-size:42px}
.auto{position:absolute;left:120px;width:760px;display:flex;align-items:center;gap:38px;padding:44px 46px;border-radius:44px;background:#ffa800;color:#181c32;box-shadow:0 50px 120px rgba(0,0,0,.55)}
.auto .who{flex:none;display:grid;place-items:center;width:140px;height:140px;border-radius:50%;background:#181c32;color:#fff;font-weight:700;font-size:76px}
.auto small,.auto strong,.auto span{display:block}
.auto small{font-weight:600;font-size:32px}.auto strong{font-weight:700;font-size:56px;line-height:1.2;letter-spacing:-.03em;white-space:nowrap}.auto span{font-weight:500;font-size:34px}
#auto1{top:880px}
#dim{position:absolute;inset:-200px;background:#04121d;opacity:0}
.ghost{position:absolute;border:10px solid #1383bf;opacity:.13}
#world{position:absolute;left:0;top:0;width:5120px;height:2880px;transform-origin:0 0}
#dots{position:absolute;left:-1600px;top:-1600px;width:8400px;height:6000px;background-image:radial-gradient(circle,#8fb9d0 4px,transparent 4.6px);background-size:80px 80px;opacity:.55}
#world svg{position:absolute;left:0;top:0;width:5120px;height:2880px;overflow:visible}
.edge{fill:none;stroke:#1e709c;stroke-width:2.4;stroke-dasharray:100 120;stroke-dashoffset:110}
.arrow{fill:#1e709c;opacity:0}
.node{position:absolute;filter:drop-shadow(0 26px 34px rgba(15,46,66,.2))}
.lab{position:absolute;display:grid;place-items:center;border-radius:60px;border:4px solid #c6dbe6;background:#f7fbfd;color:#1e709c;font-weight:600;font-size:52px}
.halo{position:absolute;width:760px;height:760px;margin:-380px 0 0 -380px;border-radius:50%;background:radial-gradient(circle,rgba(10,175,255,.55),rgba(10,175,255,0) 66%)}
.cur{position:absolute;left:0;top:0;width:130px;height:130px;filter:drop-shadow(0 12px 18px rgba(0,0,0,.4))}
.app{position:absolute;left:0;top:0;width:768px;height:1366px;transform-origin:0 0}
.app img{position:absolute;inset:0;width:100%;height:100%}
#desk{position:absolute;left:-250px;top:640px;width:1500px;height:844px;border-radius:26px;overflow:hidden;box-shadow:0 60px 140px rgba(8,30,46,.45),0 0 0 10px #181c32}
#desk img{width:100%;height:100%}
#ed{position:absolute;left:40px;top:1270px;width:1000px;height:563px;border-radius:24px;overflow:hidden;background:#fff;box-shadow:0 -10px 120px rgba(19,131,191,.35),0 50px 110px rgba(8,30,46,.45),0 0 0 9px #181c32}
#ed img{position:absolute;inset:0;width:100%;height:100%}
.vig{position:absolute;inset:0;background:radial-gradient(75% 55% at 50% 47%,rgba(10,60,95,0) 45%,rgba(10,60,95,.24) 100%)}
#phone{position:absolute;left:345px;top:570px;width:390px;height:780px;border-radius:38px;overflow:hidden;background:#fff;transform-origin:50% 50%}
#phone img{position:absolute;inset:0;width:100%;height:100%}
#bezel{position:absolute;inset:0;border-radius:38px;border:9px solid #181c32}
.mark{position:absolute;height:24px;border-radius:7px;background:rgba(255,168,0,.42);transform-origin:0 50%}
#fresh{position:absolute;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;border:14px solid #0aafff}
#stamp{position:absolute;left:190px;top:700px;width:700px;height:700px;border-radius:50%;background:#78a22f;box-shadow:0 60px 140px rgba(30,60,0,.5),inset 0 0 0 22px rgba(255,255,255,.28)}
#stamp svg{position:absolute;left:165px;top:110px;width:370px;height:370px}
#stamp p{position:absolute;left:0;right:0;top:480px;text-align:center;color:#fff;font-weight:700;font-size:76px;letter-spacing:-.02em}
#tick{fill:none;stroke:#fff;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:100 120;stroke-dashoffset:110}
.mote{position:absolute;width:26px;height:26px;margin:-13px;border-radius:50%;background:#0aafff;box-shadow:0 0 34px 10px rgba(10,175,255,.6)}
.spark{position:absolute;left:540px;top:1050px;width:34px;height:34px;margin:-17px;border-radius:50%}
#plane{position:absolute;left:-560px;top:-420px;width:2200px;height:2700px;display:flex;gap:44px;transform-style:preserve-3d;transform-origin:50% 50%}
.col{width:704px;display:flex;flex-direction:column;gap:44px}
.card{flex:none;height:360px;padding:26px 30px;border-radius:32px;background:#fff;box-shadow:0 34px 70px rgba(0,0,0,.4);overflow:hidden}
.card img{display:block;width:100%;height:226px;object-fit:contain}
.card p{margin-top:16px;font-weight:700;font-size:40px;color:#0f2e42;white-space:nowrap}
#twelve{position:absolute;left:0;right:0;top:640px;text-align:center;font-weight:700;font-size:720px;line-height:1;letter-spacing:-.06em;color:#fff;text-shadow:0 40px 120px rgba(0,0,0,.6)}
#wall-dim{position:absolute;inset:0;background:radial-gradient(80% 50% at 50% 52%,rgba(4,18,29,.86),rgba(4,18,29,.5))}
#calm{position:absolute;left:-100px;right:-100px;top:380px;height:480px;background:radial-gradient(50% 50% at 47% 52%,rgba(8,34,52,.95) 40%,rgba(8,34,52,0) 100%)}
#logo{position:absolute;left:124px;top:560px;width:760px}
#auto2{top:750px}
#url{position:absolute;left:190px;top:1112px;width:620px;padding:30px 0;border-radius:28px;background:#1576ab;color:#fff;text-align:center;font-weight:700;font-size:58px}
#caps{position:absolute;inset:0;z-index:50}
.cap{position:absolute;left:104px;width:800px;top:300px;height:230px;display:flex;align-items:center;justify-content:center;text-align:center;opacity:0}
.line{display:block;text-wrap:balance;font-size:76px;line-height:1.24;letter-spacing:-.025em;font-weight:700;color:#fff}
.line b{display:inline-block;padding:0 16px;margin:0 -6px;border-radius:18px;background:#0f2e42;color:#fff}
#flash{position:absolute;inset:0;z-index:40;background:#fff;opacity:0;pointer-events:none}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${LENGTH}" data-width="${W}" data-height="${H}" data-fps="30" data-motion-blur="on">
${scene("heap", `<div class="night in"></div><canvas id="net1" width="${W}" height="${H}"></canvas><div class="stage" id="marks" data-layout-ignore>${[[-60, 820, 620, -14], [640, 1180, 760, 16], [120, 1330, 520, 8], [700, 380, 460, -10], [360, 900, 380, 20]].map(([x, y, f, d], i) => `<div class="huh" id="huh${i}" style="left:${x}px;top:${y}px;font-size:${f}px">?</div>`).join("")}</div><div class="stage"><div class="group" id="heap-g" data-layout-allow-overlap>${files}<div id="q" class="say">${words.ask.map((w) => w.text).join(" ")}</div>${["r1", "r2", "r3"].map((r) => `<div id="${r}" class="say">${words[r].map((w) => w.text).join(" ")}</div>`).join("")}<div id="dim"></div>${maja("auto1")}</div></div>`)}
${scene("flow", `<div class="day in"></div><div class="ghost" id="g1" style="left:-160px;top:180px;width:620px;height:420px;border-radius:80px"></div><div class="ghost" id="g2" style="left:690px;top:1330px;width:560px;height:560px;border-radius:70px;transform:rotate(45deg)"></div><div class="ghost" id="g3" style="left:-120px;top:1430px;width:480px;height:480px;border-radius:50%"></div><div class="stage"><div class="group" id="tilt"><div id="world"><div id="dots"></div><div class="halo" id="halo"></div><svg viewBox="0 0 1280 720"><g transform="matrix(${sx} 0 0 ${sy} ${ox} ${oy})">${edges}</g></svg>${labels}${Object.entries(leave.nodes).map(node).join("")}</div></div></div><div class="stage"><div id="ed">${[0, 1, 2, 3].map((i) => `<img id="ed${i}" src="assets/shots/${lang}-flow-${i}.png" alt="">`).join("")}</div></div><div class="vig"></div>${pointer("cur1")}`)}
${scene("step", `<div class="day in"></div><canvas id="net2" width="${W}" height="${H}"></canvas><div class="stage"><div id="desk"><img src="assets/shots/${lang}-step-2.png" alt=""></div><div id="phone"><img src="assets/maja/phone-steps.png" alt="">${LINES.map(([x, y, w], i) => `<div class="mark" id="mark${i}" style="left:${x - 5}px;top:${y - 12}px;width:${w + 14}px"></div>`).join("")}<div id="bezel"></div></div></div>`)}
${scene("ai", `<div class="night in"></div><div class="app" id="ai-app"><img src="assets/maja/ai-0.png" alt=""><img id="ai-1" src="assets/maja/ai-1.png" alt=""></div><div id="fresh" style="left:${P.fresh[0]}px;top:${P.fresh[1]}px"></div><div class="vig"></div>${Array.from({ length: 18 }, (_, i) => `<div class="mote" id="mote${i}" style="left:${P.fresh[0]}px;top:${P.fresh[1]}px"></div>`).join("")}${pointer("cur2")}`)}
${scene("approve", `<div class="app" id="ok-app"><img src="assets/maja/review-0.png" alt=""><img id="ok-1" src="assets/maja/review-1.png" alt=""></div>${pointer("cur3")}${Array.from({ length: 22 }, (_, i) => `<div class="spark" id="spark${i}" style="background:${["#0aafff", "#ffa800", "#78a22f", "#1383bf"][i % 4]}"></div>`).join("")}<div id="stamp"><svg viewBox="0 0 24 24"><path id="tick" pathLength="100" d="M4 12.8 9.6 18.4 20.4 6.4"/></svg><p>${t.approved}</p></div>`)}
${scene("wall", `<div class="night in"></div><div class="stage"><div id="plane" data-layout-ignore>${wall}</div></div><div id="wall-dim"></div><div id="twelve">12</div>`)}
${scene("end", `<div class="night in"></div><canvas id="net3" width="${W}" height="${H}"></canvas><div id="calm"></div><img id="logo" src="assets/logo-wide-white.svg" alt="ProcessSpace"><div class="stage">${maja("auto2")}</div><div id="url">${t.url}</div>`)}
<div id="caps" class="clip" data-start="0" data-duration="${LENGTH}" data-track-index="5" data-track-kind="captions">${captions}</div>
<div id="flash"></div>
${voice}
${effects}
</div>
<script>
const tl = gsap.timeline({ paused: true });
const A = ${JSON.stringify(at)}, E = ${JSON.stringify(end)}, V = ${JSON.stringify(V)}, L = ${JSON.stringify(L)}, P = ${JSON.stringify(P)}, G = ${JSON.stringify(groups)}, LENGTH = ${LENGTH}, W = ${W}, H = ${H};
const FLOW = ${JSON.stringify([said("flow", 0), said("flow", 1), said("flow", 3), said("flow", 7)])}, NO = ${said("no", 3)}, TOO = ${said("no", 5)}, FRESH = ${said("ai", 2)}, TWELVE = ${said("wall", 5)};
const from = (sel, a, b, at) => tl.fromTo(sel, a, { ...b, immediateRender: b.immediateRender ?? true }, at);
const then = (sel, a, b, at) => tl.fromTo(sel, a, { ...b, immediateRender: false }, at);
const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const shake = (sel, at, d = 18) => [1, -0.8, 0.6, -0.4, 0.2, 0].forEach((k, i) => tl.to(sel, { x: d * k, y: -d * 0.7 * k, duration: 0.045, ease: "none" }, at + i * 0.045));
const flash = (at, o = 0.8) => { tl.set("#flash", { opacity: o }, at); tl.to("#flash", { opacity: 0, duration: 0.28, ease: "power2.out" }, at + 0.03); };

// The net of the logo, alive behind the dark scenes. Everything is a function of the film's time.
const nets = [["net1", 0, A.draw, "120,200,245", 0], ["net2", A.step, A.ai, "19,131,191", 40], ["net3", A.end - 0.7, LENGTH, "10,175,255", 80]].map(([id, a, b, c, seed]) => {
  const g = document.getElementById(id).getContext("2d");
  const pts = Array.from({ length: 74 }, (_, i) => ({ x: rnd(seed + i) * 1.2 - 0.1, y: rnd(seed + i + 500) * 1.1 - 0.05, a: rnd(i + 900) * 6.28, s: 30 + rnd(i + 1300) * 60, z: 0.5 + rnd(i + 1700) }));
  return (t) => {
    if (t < a - 0.6 || t > b + 0.6) return;
    g.clearRect(0, 0, W, H);
    const open = id === "net3" ? Math.min(1, Math.max(0, (t - a) / 1.4)) : 1, ease = 1 - Math.pow(1 - open, 3);
    const q = pts.map((p) => { const x = p.x * W + Math.cos(p.a + t * 0.5) * p.s, y = p.y * H + Math.sin(p.a * 1.7 + t * 0.42) * p.s; return { x: W / 2 + (x - W / 2) * ease, y: 660 + (y - 660) * ease, z: p.z }; });
    g.lineWidth = 2.4;
    for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { const d = Math.hypot(q[i].x - q[j].x, q[i].y - q[j].y); if (d < 250) { g.strokeStyle = "rgba(" + c + "," + (0.42 * (1 - d / 250)).toFixed(3) + ")"; g.beginPath(); g.moveTo(q[i].x, q[i].y); g.lineTo(q[j].x, q[j].y); g.stroke(); } }
    for (const p of q) { g.fillStyle = "rgba(" + c + ",.75)"; g.beginPath(); g.arc(p.x, p.y, 5 * p.z + 2, 0, 6.3); g.fill(); }
  };
});
const draw = (t) => nets.forEach((n) => n(t));
const clock = { t: 0 }; draw(0);
tl.fromTo(clock, { t: 0 }, { t: LENGTH, duration: LENGTH, ease: "none", onUpdate: () => draw(clock.t) }, 0);
window.addEventListener("hf-seek", (e) => draw(e.detail?.time ?? 0));

// 1. The question, four answers, and the heap
[[-14, 260], [16, -320], [8, 200], [-10, 380], [20, -240]].forEach(([d, y], i) => { from("#huh" + i, { y: y, z: -700, rotationZ: d * 2, opacity: 0 }, { y: -y * 0.5, z: 120, rotationZ: -d, opacity: 0.5, duration: A.away + 1, ease: "none" }, 0.1 + i * 0.25); tl.to("#huh" + i, { opacity: 0, duration: 0.3 }, A.draw - 0.9); });
from("#q", { z: 150, x: 40, y: 60, rotationX: -10, rotationZ: -2 }, { z: 0, x: 0, y: 0, rotationX: 0, rotationZ: 0, duration: 0.45, ease: "expo.out" }, 0);
[["#r1", A.r1, 900, 24], ["#r2", A.r2, -900, -24], ["#r3", A.r3, 900, 18]].forEach(([s, at, x, r]) => from(s, { x, z: -500, rotationY: r * 2.4, rotationZ: r / 2, opacity: 0 }, { x: 0, z: 40, rotationY: 0, rotationZ: r / -9, opacity: 1, duration: 0.42, ease: "back.out(1.3)" }, at - 0.1));
from("#heap-g", { rotationY: -5, rotationX: 3, scale: 1 }, { rotationY: 6, rotationX: -3, scale: 0.97, duration: A.away - 0.1, ease: "sine.inOut" }, 0);
${heap.map(([, , r], i) => `from("#file${i}", { x: ${(i % 2 ? 1 : -1) * 1300}, y: ${-500 + i * 40}, z: ${600 - i * 60}, rotationZ: ${r * 9}, opacity: 0 }, { x: 0, y: 0, z: ${20 + (i % 5) * 34}, rotationZ: ${r}, opacity: 1, duration: 0.5, ease: "power4.out" }, ${i > 7 ? `${(at.r1 + 0.15 + (13 - i) * 0.52).toFixed(3)}` : `E.r3 - 0.7 + ${(i * 0.1).toFixed(3)}`});`).join("\n")}
tl.set("#dim", { z: 235 }, 0); tl.to("#q", { opacity: 0, duration: 0.15 }, A.away - 0.2);
tl.to("#dim", { opacity: 0.74, duration: 0.14, ease: "none" }, A.away - 0.16);
from("#auto1", { z: 1100, rotationZ: 14, opacity: 0 }, { z: 300, rotationZ: -3, opacity: 1, duration: 0.24, ease: "power4.in" }, A.away - 0.32);
flash(A.away - 0.08, 0.55); shake("#heap-in", A.away - 0.08, 30);
tl.to("#auto1", { rotationY: 12, rotationZ: 1, z: 340, duration: A.draw - A.away - 1, ease: "sine.inOut" }, A.away + 0.2);
// all of it falls into one point
tl.to("#heap-g", { scale: 0.001, rotationZ: 260, duration: 0.8, ease: "power4.in" }, A.draw - 1.0);

// 2. The point becomes the first step, and the process draws itself
from("#flow-in", { clipPath: "circle(0px at 540px 900px)" }, { clipPath: "circle(1500px at 540px 900px)", duration: 0.55, ease: "power3.out" }, A.draw - 0.22);
flash(A.draw - 0.2, 0.7);
tl.set("#world", V.start, 0);
from("#tilt", { rotationX: 34, rotationZ: -9, scale: 1.25 }, { rotationX: 0, rotationZ: 0, scale: 1, duration: FLOW[0] - A.draw + 0.2, ease: "power2.out" }, A.draw - 0.2);
const pop = (id, at) => from("#n-" + id, { scale: 0, rotation: -25 }, { scale: 1, rotation: 0, duration: 0.55, ease: "elastic.out(1,0.6)" }, at);
const line = (id, at, d = 0.4) => { tl.to("#e-" + id, { strokeDashoffset: 0, duration: d, ease: "power2.inOut", autoRound: false }, at); tl.to("#a-" + id, { opacity: 1, duration: 0.06 }, at + d - 0.08); };
const go = (a, b, at, d = 0.62) => then("#world", V[a], { ...V[b], duration: d, ease: "power3.inOut" }, at);
const glow = (id, at) => { const [x, y] = [540 - V[id].x, ${FY} - V[id].y]; tl.set("#halo", { x, y }, at); then("#halo", { scale: 0.3, opacity: 1 }, { scale: 1.6, opacity: 0, duration: 0.85, ease: "power2.out" }, at); };
tl.set("#halo", { opacity: 0 }, 0);
pop("start", A.draw - 0.15); glow("start", A.draw - 0.1);
[["start", "ask"], ["ask", "decide"], ["decide", "calendar"], ["calendar", "end"]].forEach(([a, b], i) => { const at = FLOW[i]; go(a, b, at - 0.42); line(a + "-" + b, at - 0.4); pop(b, at - 0.02); glow(b, at + 0.02); });
from("#lab0", { scale: 0 }, { scale: 1, duration: 0.35, ease: "back.out(2)" }, FLOW[2] - 0.22);
[["#tilt", 7, FLOW[1]], ["#tilt", -7, FLOW[2]], ["#tilt", 0, FLOW[3]]].forEach(([s, r, at]) => tl.to(s, { rotationY: r, duration: 0.6, ease: "power2.inOut" }, at - 0.4));
from("#ed", { y: 900, rotationX: 50 }, { y: 0, rotationX: 16, duration: 0.8, ease: "power3.out" }, FLOW[0] - 0.55);
[[1, FLOW[1]], [2, FLOW[2]], [3, NO + 0.35]].forEach(([i, at]) => from("#ed" + i, { opacity: 0 }, { opacity: 1, duration: 0.12 }, at + 0.05));
tl.to("#ed", { rotationY: -7, rotationX: 10, duration: A.no - FLOW[0] - 0.6, ease: "sine.inOut" }, FLOW[0] + 0.4);
tl.to("#ed", { rotationY: 6, duration: A.step - A.no - 0.7, ease: "sine.inOut" }, A.no);
tl.to("#ed", { y: 1000, rotationX: 40, duration: 0.5, ease: "power3.in" }, A.step - 0.55);
// and if the answer is no
go("end", "decide", A.no - 0.3, 0.7); glow("decide", A.no + 0.3);
from("#lab1", { scale: 0 }, { scale: 1, duration: 0.35, ease: "back.out(2)" }, NO + 0.05);
line("decide-other", NO + 0.05, 0.35); go("decide", "other", NO + 0.05, 0.55); pop("other", NO + 0.35); glow("other", NO + 0.4);
line("other-ask", TOO + 0.1, 0.75); go("other", "ask", TOO + 0.25, 0.85);
[["#g1", -260, 160], ["#g2", 240, -300], ["#g3", 320, -160]].forEach(([s, x, y]) => tl.to(s, { x, y, duration: A.step - A.draw + 1, ease: "none" }, A.draw - 0.3));
// the pointer presses the step, the camera flies into it
from("#cur1", { x: 1150, y: 1750 }, { x: 560, y: 930, duration: 0.6, ease: "power3.out" }, A.step - 0.4);
tl.to("#cur1", { scale: 0.78, duration: 0.07 }, A.step + 0.17); tl.to("#cur1", { scale: 1, duration: 0.1 }, A.step + 0.24); tl.to("#cur1", { opacity: 0, duration: 0.12 }, A.step + 0.4);
glow("ask", A.step + 0.24);
then("#world", V.ask, { ...${JSON.stringify(dive)}, duration: 0.6, ease: "power3.in" }, A.step + 0.32);

// 3. What stands in the step; phone and computer
from("#step-in", { clipPath: "circle(0px at 540px 900px)" }, { clipPath: "circle(1500px at 540px 900px)", duration: 0.24, ease: "power2.in" }, A.step + 0.7);
tl.set("#desk", { x: -1700, rotationY: 40, opacity: 0 }, 0);
from("#phone", { scale: 2.3, y: 160 }, { scale: 2.78, y: 118, duration: 0.7, ease: "power3.out" }, A.step + 0.55);
from("#bezel", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);
[0, 1, 2].forEach((i) => from("#mark" + i, { scaleX: 0 }, { scaleX: 1, duration: 0.36, ease: "power2.out" }, A.step + 1.2 + i * 0.5));
tl.to("#phone", { y: 70, duration: A.phone - A.step - 1.75, ease: "sine.inOut" }, A.step + 1.3);
tl.to("#bezel", { opacity: 1, duration: 0.2 }, A.phone - 0.35);
tl.to("#phone", { scale: 1.36, x: 215, y: 190, z: 260, rotationY: -20, rotationX: 5, rotationZ: 2, boxShadow: "0 60px 120px rgba(8,30,46,.55)", duration: 0.75, ease: "power3.inOut" }, A.phone - 0.4);
then("#desk", { x: -1700, rotationY: 46, z: -300, opacity: 1 }, { x: -20, rotationY: 17, z: -60, opacity: 1, duration: 0.85, ease: "power3.out" }, A.phone - 0.3);
tl.to("#phone", { rotationY: 6, x: 190, duration: A.ai - A.phone - 0.8, ease: "sine.inOut" }, A.phone + 0.4);
tl.to("#desk", { rotationY: 8, x: 60, duration: A.ai - A.phone - 0.8, ease: "sine.inOut" }, A.phone + 0.6);

// 4. The assistant's suggestion
from("#ai-in", { yPercent: 100 }, { yPercent: 0, duration: 0.45, ease: "power3.inOut" }, A.ai - 0.45);
tl.to("#step-in", { yPercent: -40, duration: 0.45, ease: "power3.inOut" }, A.ai - 0.45);
tl.set("#ai-app", L.ai0, 0); from("#ai-1", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0); tl.set("#fresh", { opacity: 0 }, 0);
then("#ai-app", L.ai0, { ...L.ai1, duration: 0.8, ease: "power3.inOut" }, FRESH - 0.5);
[0, 0.55, 1.1].forEach((d) => then("#fresh", { scale: 0.35, opacity: 0.95 }, { scale: 1.35, opacity: 0, duration: 0.75, ease: "power2.out" }, FRESH + 0.3 + d));
for (let i = 0; i < 18; i++) { const a = rnd(i + 20) * 6.283, d = 520 + rnd(i + 44) * 620, at = FRESH - 0.35 + rnd(i + 70) * 0.9; from("#mote" + i, { x: Math.cos(a) * d, y: Math.sin(a) * d, scale: 1.3, opacity: 0 }, { x: 0, y: 0, scale: 0.2, opacity: 1, duration: 0.7, ease: "power2.in" }, at); tl.to("#mote" + i, { opacity: 0, duration: 0.1 }, at + 0.7); }
then("#ai-app", L.ai1, { ...L.ai2, duration: 0.6, ease: "power3.inOut" }, A.decide - 0.25);
from("#cur2", { x: 300, y: 1900 }, { x: P.apply[0] - 27, y: P.apply[1] - 14, duration: 0.7, ease: "power3.out" }, A.decide - 0.12);
tl.to("#cur2", { scale: 0.78, duration: 0.07 }, A.decide + 0.55); tl.to("#cur2", { scale: 1, duration: 0.1 }, A.decide + 0.62); tl.to("#cur2", { opacity: 0, duration: 0.15 }, A.decide + 0.8);
tl.to("#ai-1", { opacity: 1, duration: 0.12 }, A.decide + 0.68); flash(A.decide + 0.66, 0.35);
then("#ai-app", L.ai2, { ...L.ai3, duration: 0.7, ease: "power3.inOut" }, A.decide + 0.78);

// 5. Approved
from("#approve-in", { xPercent: 100 }, { xPercent: 0, duration: 0.4, ease: "power3.inOut" }, A.approve - 0.6);
tl.to("#ai-in", { xPercent: -50, duration: 0.4, ease: "power3.inOut" }, A.approve - 0.6);
tl.set("#ok-app", L.ok0, 0); from("#ok-1", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);
then("#ok-app", L.ok0, { ...L.ok1, duration: 0.75, ease: "power3.inOut" }, A.approve - 0.15);
from("#cur3", { x: 1100, y: 1950 }, { x: P.ok[0] - 27, y: P.ok[1] - 14, duration: 0.7, ease: "power3.out" }, A.approve + 0.22);
tl.to("#cur3", { scale: 0.78, duration: 0.07 }, A.approve + 0.91); tl.to("#cur3", { scale: 1, duration: 0.1 }, A.approve + 0.98); tl.to("#cur3", { opacity: 0, duration: 0.1 }, A.approve + 1.1);
tl.to("#ok-1", { opacity: 1, duration: 0.1 }, A.approve + 1.02);
then("#ok-app", L.ok1, { ...L.ok2, duration: 0.5, ease: "power3.out" }, A.approve + 1.04);
from("#stamp", { scale: 3.4, rotation: 30, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: 0.24, ease: "power4.in" }, A.approve + 1.02);
flash(A.approve + 1.25, 0.6); shake("#approve-in", A.approve + 1.25, 26);
tl.to("#tick", { strokeDashoffset: 0, duration: 0.35, ease: "power2.out", autoRound: false }, A.approve + 1.27);
for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + rnd(i) * 0.3, r = 480 + rnd(i + 60) * 560; from("#spark" + i, { x: 0, y: 0, scale: 0 }, { x: Math.cos(a) * r, y: Math.sin(a) * r, scale: 0.6 + rnd(i + 90) * 1.5, duration: 0.75, ease: "expo.out" }, A.approve + 1.24); tl.to("#spark" + i, { scale: 0, duration: 0.35 }, A.approve + 1.7 + rnd(i) * 0.2); }
tl.to("#stamp", { scale: 5.2, rotation: 0, duration: 0.5, ease: "power4.in" }, A.wall - 0.85);

// 6. The wall of templates
from("#wall-in", { clipPath: "circle(0px at 540px 1050px)" }, { clipPath: "circle(1500px at 540px 1050px)", duration: 0.5, ease: "power2.out" }, A.wall - 0.45);
from("#plane", { rotationX: 58, rotationZ: -34, z: -900 }, { rotationX: 44, rotationZ: -22, z: 60, duration: TWELVE - A.wall + 0.3, ease: "power2.out" }, A.wall - 0.45);
tl.to("#plane", { rotationX: 36, rotationZ: -15, z: -80, duration: A.end - TWELVE - 0.95, ease: "sine.inOut" }, TWELVE);
[[0, -1], [1, 1], [2, -1]].forEach(([c, d]) => from("#col" + c, { y: d > 0 ? -900 : 0 }, { y: d > 0 ? 0 : -900, duration: A.end - A.wall + 0.5, ease: "none" }, A.wall - 0.45));
from("#wall-dim", { opacity: 0 }, { opacity: 1, duration: 0.2 }, TWELVE - 0.12);
from("#twelve", { scale: 4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, ease: "power4.in" }, TWELVE - 0.2);
shake("#wall-in", TWELVE + 0.03, 22);
tl.to("#plane", { z: 1100, duration: 0.6, ease: "power3.in" }, A.end - 0.85); tl.to("#twelve", { scale: 7, opacity: 0, duration: 0.5, ease: "power3.in" }, A.end - 0.85);

// 7. The name, and Maja again
from("#end-in", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.in" }, A.end - 0.62);
from("#logo", { clipPath: "inset(-10% 100% -10% 0%)", scale: 0.86 }, { clipPath: "inset(-10% 0% -10% 0%)", scale: 1, duration: 0.8, ease: "expo.out" }, A.end - 0.5);
from("#auto2", { y: 1300, rotationZ: 16, rotationX: -40 }, { y: 0, rotationZ: -2, rotationX: 0, duration: 0.65, ease: "back.out(1.4)" }, A.maja - 0.25);
from("#url", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "elastic.out(1,0.65)" }, E.maja + 0.35);

// Captions: the word being said is lit
G.forEach((g, i) => {
  const c = "#cap" + i;
  tl.set(c, { opacity: 1 }, g.start);
  g.words.forEach((w, j) => {
    from(c + "w" + j, { opacity: 0, y: 26, scale: 0.8 }, { opacity: 1, y: 0, scale: 1, duration: 0.16, ease: "back.out(2)" }, Math.max(g.start, w.start - 0.06));
    tl.set(c + "w" + j, { backgroundColor: "#ffa800", color: "#181c32" }, Math.max(g.start, w.start - 0.06));
    tl.set(c + "w" + j, { backgroundColor: "#0f2e42", color: "#ffffff" }, w.end - 0.01);
  });
  tl.set(c, { opacity: 0 }, g.end);
});

window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
</script>
</body>
</html>
`;
  return { html, sfx: [...new Set(fx.map(([f]) => f))], at, end, length: LENGTH };
}
