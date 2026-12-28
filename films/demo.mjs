// "ProcessSpace, live": a demo of the platform, vertical, with a voice. The app in it is filmed while it is used
// (assets/demo). The voice is the clock, and the music's two drops fall on the first step and on the wall of templates.
import { readFileSync } from "node:fs";

const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const WORDS = {
  sl: {
    title: "ProcessSpace v živo", auto: "Samodejni odgovor", away: "Sem na dopustu.", back: "Vrnem se čez dva tedna.", approved: "Odobreno", url: "process-space.si",
    chapters: { build: "Risanje", team: "Sodelovanje", step: "Navodila", ai: "Umetna inteligenca", approve: "Odobritev", versions: "Različice", find: "Iskanje", phone: "Telefon", overview: "Pregled" },
    files: ["Dopust_v3_KONČNO.xlsx", "Obrazec NOV.docx", "RE: RE: FW: dopust", "Dopust_v3_KONČNO (2).xlsx", "Pravilnik 2019.pdf", "dopust-kopija.xlsx", "Kdo to ureja?", "Obrazec STAR.docx", "Navodila_osnutek.docx", "FW: kje je obrazec", "Dopusti_vsi.xlsx", "Vprašaj kadrovsko", "Obrazec NOV (1).docx", "Dopust_2024.xlsx"],
    templates: { "customer-complaint": "Reklamacije kupcev", "document-control": "Obvladovanje dokumentov", "employee-onboarding": "Uvajanje sodelavca", "incident-management": "Obvladovanje incidentov", "iso-9001-internal-audit": "Notranja presoja ISO 9001", recruitment: "Zaposlovanje", "change-management": "Obvladovanje sprememb", "order-to-cash": "Od naročila do plačila", "purchase-to-pay": "Nabava", "supplier-evaluation": "Ocenjevanje dobaviteljev", capa: "Korektivni ukrepi", "fmea-risk-analysis": "Analiza tveganj" },
  },
};
/** Silence before each line, in seconds. */
const GAPS = { ask: 0.3, r1: 0.25, r2: 0.05, r3: 0.05, away: 0.85, draw: 1.1, build: 0.35, team: 0.75, step: 0.85, ai: 1.0, prompt: 0.45, apply: 0.5, approve: 1.25, versions: 1.1, find: 0.85, phone: 0.5, overview: 1.1, end: 1.35, maja: 0.6 };
const TAIL = 3;
/** The music: where its drops are, in seconds. */
const MUSIC = { file: "music", drop: 24, second: 72 };

export function demo({ lang, width: W, height: H }) {
  const t = WORDS[lang], lines = read("voice/demo.json")[lang], voice = read(`voice/demo-${lang}.json`);
  const at = {}, end = {}, words = {}; let now = 0;
  for (const [id] of lines) {
    const gap = id === "wall" ? Math.max(0.7, at.draw + (MUSIC.second - MUSIC.drop) - now) : GAPS[id];
    at[id] = +(now + gap).toFixed(3); now = end[id] = +(at[id] + voice[id].length).toFixed(3);
    words[id] = voice[id].words.map(([text, a, b]) => ({ text, start: +(at[id] + a).toFixed(3), end: +(at[id] + b).toFixed(3) }));
  }
  const LENGTH = Math.ceil((now + TAIL) * 10) / 10;
  const said = (id, part) => words[id].find((w) => w.text.startsWith(part)).start;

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
  const captions = groups.map((g, i) => `<div class="cap" id="cap${i}" style="top:${/^(away|wall|end|maja)$/.test(g.id) ? 300 : 352}px"><span class="line">${g.words.map((w, j) => `<b id="cap${i}w${j}">${w.text}</b>`).join(" ")}</span></div>`).join("");

  // The app on its device. Every film of it: from when to when, where it starts and how fast it runs.
  const film = (n) => read(`assets/demo/${lang}/${n}.json`);
  const F = Object.fromEntries(["build", "team", "step", "ai", "review", "versions", "find", "phone", "overview"].map((n) => [n, film(n)]));
  const D = { x: 40, y: 600, w: 1000, h: 1276 }, B = D.w / 768;
  const ok = end.approve - 0.2, yes = said("apply", "potrdite") + 0.1;
  const clips = {};
  const clip = (n, start, stop, media, rate = 1) => { clips[n] = { start: +start.toFixed(3), stop: +stop.toFixed(3), media: +media.toFixed(3), rate: +rate.toFixed(4) }; };
  clip("build", at.draw - 0.3, at.team - 0.35, 0.2, 0.84);
  clip("team", at.team - 0.35, at.step - 0.35, 0);
  clip("step", at.step - 0.35, at.ai - 0.35, 0.2);
  clip("ai", at.ai - 0.35, at.approve - 0.35, 0.2, (F.ai.marks.clicks[0] - 0.2) / (yes - at.ai + 0.35));
  clip("review", at.approve - 0.35, at.versions - 0.35, F.review.marks.clicks[1] - (ok - at.approve + 0.35));
  clip("versions", at.versions - 0.35, at.find - 0.35, 0);
  clip("find", at.find - 0.35, at.overview - 0.35, 0.3);
  clip("phone", at.phone - 0.55, at.overview - 0.35, 0.1);
  clip("overview", at.overview - 0.35, at.wall - 0.02, 0.3, 1.2);
  for (const [n, c] of Object.entries(clips)) if ((c.stop - c.start) * c.rate + c.media > F[n].length + 0.05) throw new Error(`${n}: the film of the app is too short (${F[n].length} s)`);
  /** When something at the second s of an app's film is seen. */
  const when = (n, s) => +(clips[n].start + (s - clips[n].media) / clips[n].rate).toFixed(3);
  /** The camera: the point of the app in the middle of the device, and how near. Never past the app's edge. */
  const look = (x, y, z) => { const s = B * z, keep = (v, app, box) => Math.min(0, Math.max(box - app * s, v)); return { x: +keep(D.w / 2 - x * s, 768, D.w).toFixed(1), y: +keep(D.h / 2 - y * s, 980, D.h).toFixed(1), scale: +s.toFixed(4) }; };
  const cb = F.build.marks.clicks;
  // [when it arrives, the view, how long it takes]
  const cams = {
    build: [[0, look(280, 470, 2.1)], [when("build", cb[1]) + 0.35, look(420, 470, 2.1), 0.7], [when("build", cb[2]) + 0.35, look(540, 470, 2.1), 0.7], [when("build", cb[3]) + 0.35, look(620, 480, 2.1), 0.7], [when("build", cb[3]) + 1.75, look(392, 480, 1.08), 0.8]],
    team: [[0, look(400, 500, 1.35)], [at.team + 0.9, look(440, 510, 1.62), 1.2], [end.team + 0.3, look(400, 490, 1.55), 1.4]],
    step: [[0, look(300, 520, 1.35)], [when("step", F.step.marks.clicks[0]) + 0.75, look(570, 440, 1.9), 0.7]],
    ai: [[0, look(430, 580, 1.3)], [at.prompt + 0.2, look(440, 560, 1.42), 0.9], [at.apply + 0.55, look(200, 110, 1.5), 0.75], [said("apply", "Vi") + 0.45, look(600, 110, 1.6), 0.75], [yes + 0.8, look(366, 600, 1.2), 0.65]],
    review: [[0, look(470, 250, 1.25)], [when("review", F.review.marks.clicks[0]) + 0.6, look(400, 500, 1.65), 0.6], [ok + 0.6, look(384, 490, 1), 0.5]],
    versions: [[0, look(384, 300, 1.12)], [at.versions + 0.8, look(262, 340, 1.5), 0.9]],
    find: [[0, look(384, 300, 1.05)], [when("find", F.find.marks.clicks[0]) + 0.1, look(270, 230, 1.5), 0.7], [when("find", F.find.marks.typed.t) + 0.8, look(262, 350, 1.55), 0.8]],
    overview: [[0, look(384, 400, 1.05)], [at.overview + 0.75, look(330, 420, 1.38), 0.9]],
  };
  const APP = Object.keys(clips).filter((n) => n !== "phone");
  const marks = [
    ...F.step.marks.lines.v.filter((l) => l[0] > 400 && l[2] > 100).map(([x, y], i) => ["step", x, y, [112, 200, 168][i], said("step", "kako") - 0.15 + i * 0.22]),
    ["step", F.step.marks.who.v[0], F.step.marks.who.v[1], 70, said("step", "kdo")],
    ...F.versions.marks.rows.v.map(([x, y, w], i) => ["versions", x + w + 6, y + 1, [150, 158, 160, 180][i], said("versions", "sprememba") + i * 0.3]),
  ];
  const video = (n) => { const c = clips[n]; return `<video id="v-${n}" class="clip" src="assets/demo/${n}.mp4" muted playsinline data-start="${c.start}" data-duration="${+(c.stop - c.start).toFixed(3)}" data-media-start="${c.media}" data-playback-rate="${c.rate}" data-track-index="${n === "phone" ? 4 : 3}"></video>`; };
  const pointerSvg = `<path d="M5 2.5 19 13l-6.3.9L9.4 20z" fill="#181c32" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>`;

  // The heap: files and notes from everywhere, the frame full of them.
  const heap = [[60, 640, -9], [560, 700, 7], [180, 860, 5], [610, 930, -6], [-60, 1050, 8], [420, 1130, -4], [700, 1200, 10], [80, 1290, -7], [480, 1370, 6], [-40, 1500, 5], [640, 1530, -9], [220, 1620, 8], [560, 1730, -5], [20, 1790, -3]];
  const kind = (f) => /xlsx/.test(f) ? ["#4e7020", "X"] : /docx/.test(f) ? ["#1576ab", "W"] : /pdf/.test(f) ? ["#d41e3d", "P"] : /^(RE|FW)/.test(f) ? ["#ffa800", "@"] : ["#7e8299", "?"];
  const files = t.files.map((f, i) => { const [x, y] = heap[i], [c, k] = kind(f); return `<div class="file" data-layout-ignore id="file${i}" style="left:${x}px;top:${y}px"><i style="background:${c}">${k}</i><span>${f}</span></div>`; }).join("");

  // The wall of templates: three columns that pass each other.
  const ids = Object.keys(t.templates);
  const card = (id, c, i) => `<div class="card" id="card${c}-${i}"><img src="assets/templates/template-${id}-${lang}@2.avif" alt=""><p>${t.templates[id]}</p></div>`;
  const wall = [0, 1, 2].map((c) => { const own = ids.filter((_, i) => i % 3 === c); return `<div class="col" id="col${c}">${[...own, ...own].map((id, i) => card(id, c, i)).join("")}</div>`; }).join("");

  const S = { heap: [0, at.draw + 0.3], wall: [at.wall - 0.45, at.end - 0.1], end: [at.end - 0.65, LENGTH] }, Z = { heap: 1, wall: 6, end: 7 };
  const scene = (id, inner) => { const [a, b] = S[id].map((v) => +v.toFixed(3)); return `<section id="${id}" class="clip scene" data-start="${a}" data-duration="${+(b - a).toFixed(3)}" data-track-index="${id === "wall" ? 2 : 1}" style="z-index:${Z[id]}"><div class="in" id="${id}-in">${inner}</div></section>`; };
  const maja = (id) => `<div class="auto" id="${id}"><div class="who">M</div><div><small>${t.auto}</small><strong>${t.away}</strong><span>${t.back}</span></div></div>`;
  const chapters = Object.entries(t.chapters);

  // Sound, mixed by scripts/mix.py: [effect, when it is heard, how loud]
  const clicks = Object.entries({ build: "build", step: "step", ai: "ai", review: "review", find: "find", overview: "overview" }).flatMap(([n]) => F[n].marks.clicks.map((s) => ["click", when(n, s), 1])).filter(([, s]) => s > 0);
  const cues = [["impact", 0.12, 0.7], ["pop", at.r1, 1], ["pop", at.r2, 1], ["pop", at.r3, 1], ...[0, 1, 2, 3, 4].map((i) => ["swish", end.r3 - 0.55 + i * 0.17, 0.6]), ["boom", at.away - 0.08, 0.8], ["ding", at.away + 0.02, 0.8], ["riser", at.draw - 0.25, 1], ["impact", at.draw - 0.2, 1],
    ...APP.slice(1).map((n) => ["whoosh", clips[n].start + 0.05, 0.75]), ["whoosh", clips.phone.start + 0.1, 0.7], ...clicks, ...[1, 2, 3].map((i) => ["typing", when("build", cb[i]) + 0.3, 0.55, 0.6]), ["typing", when("find", F.find.marks.clicks[0]) + 0.15, 0.6, 0.55],
    ["ding", at.apply + 0.15, 0.7], ["chime", yes + 0.12, 1], ["boom", ok + 0.2, 0.7], ["chime", ok + 0.3, 0.8], ["riser", at.wall - 0.2, 0.9], ["impact", at.wall - 0.1, 0.9], ["boom", said("wall", "Dvanajst"), 0.7], ["riser", at.end - 0.35, 0.8], ["impact", at.end - 0.2, 0.9], ["ding", at.maja, 0.7], ["pop", end.maja + 0.4, 1]];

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
#demo{position:absolute;inset:0;z-index:3;overflow:hidden;background:radial-gradient(120% 70% at 50% 45%,#17496a 0%,#0c2c42 48%,#061622 100%)}
#glow{position:absolute;left:-460px;top:240px;width:2000px;height:2000px;border-radius:50%;background:radial-gradient(circle,currentColor,rgba(0,0,0,0) 64%);color:#1383bf;opacity:.55}
#bar{position:absolute;left:120px;top:290px;width:768px;display:flex;align-items:center;gap:10px}
#bar i{flex:1;height:10px;border-radius:5px;background:rgba(255,255,255,.22);overflow:hidden}
#bar i b{display:block;width:100%;height:100%;border-radius:5px;background:#ffa800;transform-origin:0 50%}
#device{position:absolute;left:${D.x}px;top:${D.y}px;width:${D.w}px;height:${D.h}px;border-radius:44px;overflow:hidden;background:#f7fbfd;box-shadow:0 60px 160px rgba(0,0,0,.6),0 0 0 11px #0b1a26,0 0 0 13px rgba(255,255,255,.25)}
.cam{position:absolute;left:0;top:0;width:768px;height:980px;transform-origin:0 0}
.cam video{position:absolute;left:0;top:0;width:768px;height:980px}
.hand{position:absolute;left:0;top:0;width:44px;height:44px;opacity:0;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}
.tap{position:absolute;left:0;top:0;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;border:5px solid #1383bf;opacity:0}
.hl{position:absolute;height:22px;border-radius:6px;background:#ffd277;mix-blend-mode:multiply;transform-origin:0 50%}
#cell{position:absolute;left:470px;top:640px;width:520px;height:1040px;border-radius:64px;overflow:hidden;background:#fff;box-shadow:0 60px 140px rgba(0,0,0,.6),0 0 0 14px #0b1a26,0 0 0 16px rgba(255,255,255,.3)}
#cell video{position:absolute;left:0;top:0;width:520px;height:1040px}
#cell .tap{width:120px;height:120px;margin:-60px 0 0 -60px;border-width:9px}
#mic{position:absolute;left:190px;top:1270px;width:700px;height:230px;border-radius:115px;display:flex;align-items:center;gap:34px;padding:0 44px 0 30px;background:#0f2e42;box-shadow:0 50px 120px rgba(8,30,46,.55),0 0 0 10px rgba(10,175,255,.25)}
#mic span{flex:none;display:grid;place-items:center;width:170px;height:170px;border-radius:50%;background:#0aafff}
#mic svg{width:92px;height:92px}
#waves{flex:1;height:150px;display:flex;align-items:center;justify-content:space-between}
#waves i{width:12px;height:150px;border-radius:6px;background:#fff}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${LENGTH}" data-width="${W}" data-height="${H}" data-fps="30" data-motion-blur="on">
${scene("heap", `<div class="night in"></div><canvas id="net1" width="${W}" height="${H}"></canvas><div class="stage" id="marks" data-layout-ignore>${[[-60, 820, 620, -14], [640, 1180, 760, 16], [120, 1330, 520, 8], [700, 380, 460, -10], [360, 900, 380, 20]].map(([x, y, f, d], i) => `<div class="huh" id="huh${i}" style="left:${x}px;top:${y}px;font-size:${f}px">?</div>`).join("")}</div><div class="stage"><div class="group" id="heap-g" data-layout-allow-overlap>${files}<div id="q" class="say">${words.ask.map((w) => w.text).join(" ")}</div>${["r1", "r2", "r3"].map((r) => `<div id="${r}" class="say">${words[r].map((w) => w.text).join(" ")}</div>`).join("")}<div id="dim"></div>${maja("auto1")}</div></div>`)}
<div id="demo"><canvas id="net2" width="${W}" height="${H}"></canvas><div id="glow"></div>
<div id="bar" data-layout-ignore>${chapters.map(([id]) => `<i><b id="bar-${id}"></b></i>`).join("")}</div>
<div class="stage"><div id="device">${APP.map((n) => `<div class="cam" id="cam-${n}">${video(n)}${marks.map(([m, x, y, w], i) => m === n ? `<div class="hl" id="hl${i}" style="left:${x - 4}px;top:${y - 1}px;width:${w}px"></div>` : "").join("")}<div class="tap" id="tap-${n}"></div><svg class="hand" id="hand-${n}" viewBox="0 0 24 24">${pointerSvg}</svg></div>`).join("")}</div>
<div id="cell">${video("phone")}<div class="tap" id="tap-phone"></div></div></div>
<div id="mic"><span><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff"/><path d="M5.5 11.5a6.500 6.500 0 0 0 13 0M12 18v3"/></svg></span><div id="waves">${Array.from({ length: 19 }, (_, i) => `<i id="wave${i}"></i>`).join("")}</div></div>
${Array.from({ length: 26 }, (_, i) => `<div class="spark" id="spark${i}" style="background:${["#0aafff", "#ffa800", "#78a22f", "#1383bf"][i % 4]}"></div>`).join("")}<div id="stamp"><svg viewBox="0 0 24 24"><path id="tick" pathLength="100" d="M4 12.8 9.6 18.4 20.4 6.4"/></svg><p>${t.approved}</p></div></div>
${scene("wall", `<div class="night in"></div><div class="stage"><div id="plane" data-layout-ignore>${wall}</div></div><div id="wall-dim"></div><div id="twelve">12</div>`)}
${scene("end", `<div class="night in"></div><canvas id="net3" width="${W}" height="${H}"></canvas><div id="calm"></div><img id="logo" src="assets/logo-wide-white.svg" alt="ProcessSpace"><div class="stage">${maja("auto2")}</div><div id="url">${t.url}</div>`)}
<div id="caps" class="clip" data-start="0" data-duration="${LENGTH}" data-track-index="5" data-track-kind="captions">${captions}</div>
<div id="flash"></div>
</div>
<script>
const tl = gsap.timeline({ paused: true });
const A = ${JSON.stringify(at)}, E = ${JSON.stringify(end)}, G = ${JSON.stringify(groups)}, LENGTH = ${LENGTH}, W = ${W}, H = ${H};
const CLIPS = ${JSON.stringify(clips)}, CAMS = ${JSON.stringify(cams)}, APP = ${JSON.stringify(APP)}, MARKS = ${JSON.stringify(marks.map((m) => m[4]))}, CH = ${JSON.stringify(chapters.map(([id]) => id))};
const PATHS = ${JSON.stringify(Object.fromEntries(APP.map((n) => [n, F[n].path])))}, CLICKS = ${JSON.stringify(Object.fromEntries(APP.map((n) => [n, F[n].marks.clicks ?? []])))};
const TWELVE = ${said("wall", "Dvanajst")}, YES = ${yes}, OK = ${ok}, TAP = ${when("phone", F.phone.marks.tap.t)};
const from = (sel, a, b, at) => tl.fromTo(sel, a, { ...b, immediateRender: b.immediateRender ?? true }, at);
const then = (sel, a, b, at) => tl.fromTo(sel, a, { ...b, immediateRender: false }, at);
const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const shake = (sel, at, d = 18) => [1, -0.8, 0.6, -0.4, 0.2, 0].forEach((k, i) => tl.to(sel, { x: d * k, y: -d * 0.7 * k, duration: 0.045, ease: "none" }, at + i * 0.045));
const flash = (at, o = 0.8) => { tl.set("#flash", { opacity: o }, at); tl.to("#flash", { opacity: 0, duration: 0.28, ease: "power2.out" }, at + 0.03); };

// The net of the logo, alive behind the dark scenes. Everything is a function of the film's time.
const nets = [["net1", 0, A.draw, "120,200,245", 0], ["net2", A.draw - 0.6, A.wall, "60,170,230", 40], ["net3", A.end - 0.7, LENGTH, "10,175,255", 80]].map(([id, a, b, c, seed]) => {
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


// 2. The app, live
from("#demo", { clipPath: "circle(0px at 540px 900px)" }, { clipPath: "circle(1500px at 540px 900px)", duration: 0.5, ease: "power3.out" }, A.draw - 0.22);
flash(A.draw - 0.2, 0.7);
from("#device", { y: 900, rotationX: 48, scale: 0.8 }, { y: 0, rotationX: 0, scale: 1, duration: 0.9, ease: "expo.out" }, A.draw - 0.25);
const TINT = { build: "#1383bf", team: "#a21caf", step: "#0aafff", ai: "#6d5cff", review: "#78a22f", versions: "#ffa800", find: "#0aafff", overview: "#1383bf" };
APP.forEach((n, i) => {
  const c = CLIPS[n], cam = "#cam-" + n, keys = CAMS[n];
  tl.set(cam, keys[0][1], 0);
  keys.slice(1).forEach(([t, view, d], k) => then(cam, keys[k][1], { ...view, duration: d, ease: "power3.inOut" }, t - d));
  if (!i) return;
  // the device turns once while the app on it changes
  const way = i % 2 ? 1 : -1;
  tl.to("#device", { rotationY: 26 * way, scale: 0.9, x: 70 * way, duration: 0.24, ease: "power3.in" }, c.start - 0.24);
  then("#device", { rotationY: -26 * way, scale: 0.9, x: -70 * way }, { rotationY: 0, scale: 1, x: 0, duration: 0.6, ease: "expo.out" }, c.start);
});
APP.forEach((n) => tl.to("#glow", { color: TINT[n], duration: 0.4 }, CLIPS[n].start));
CH.forEach((id, i) => { const a = i ? A[id] - 0.3 : A.draw, b = i < CH.length - 1 ? A[CH[i + 1]] - 0.3 : A.wall - 0.4; from("#bar-" + id, { scaleX: 0 }, { scaleX: 1, duration: b - a, ease: "none" }, a); });
MARKS.forEach((t, i) => from("#hl" + i, { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power2.out" }, t));

// the pointer, where it was when the app was filmed
const hands = APP.filter((n) => PATHS[n].length).map((n) => {
  const c = CLIPS[n], el = document.getElementById("hand-" + n), tap = document.getElementById("tap-" + n), p = PATHS[n];
  return (t) => {
    if (t < c.start || t >= c.stop) { el.style.opacity = 0; tap.style.opacity = 0; return; }
    const s = c.media + (t - c.start) * c.rate; let i = 0; while (i < p.length - 1 && p[i + 1][0] <= s) i++;
    const a = p[i], b = p[Math.min(i + 1, p.length - 1)], k = b[0] > a[0] ? Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))) : 0, near = b[0] - a[0] < 0.1 ? k : 0;
    const x = a[1] + (b[1] - a[1]) * near, y = a[2] + (b[2] - a[2]) * near, seen = Math.min(1, Math.max(0, (s - p[0][0] + 0.2) / 0.2));
    const hit = CLICKS[n].map((v) => s - v).filter((v) => v >= -0.06 && v < 0.5).at(-1);
    el.style.opacity = seen; el.style.transform = "translate(" + (x - 9).toFixed(1) + "px," + (y - 4.500).toFixed(1) + "px) scale(" + (hit !== undefined && hit < 0.1 ? 0.8 : 1) + ")";
    const h = hit === undefined ? 1 : Math.max(0, hit / 0.5); tap.style.opacity = (0.9 * (1 - h)).toFixed(3); tap.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + (0.3 + h * 1.3).toFixed(3) + ")";
  };
});
nets.push(...hands);

// you say it, the assistant draws it
from("#mic", { scale: 0, y: 260 }, { scale: 1, y: 0, duration: 0.55, ease: "back.out(1.5)" }, A.prompt - 0.4);
tl.to("#mic", { scale: 0.2, y: -560, opacity: 0, duration: 0.45, ease: "power3.in" }, E.prompt + 0.1);
nets.push((t) => { if (t < A.prompt - 0.5 || t > E.prompt + 0.7) return; const on = t > A.prompt && t < E.prompt ? 1 : 0.12; for (let i = 0; i < 19; i++) { const v = Math.abs(Math.sin(t * 9 + i * 1.7) * Math.sin(t * 5.3 + i * 0.6)) * (1 - Math.abs(i - 9) / 13); document.getElementById("wave" + i).style.transform = "scaleY(" + Math.max(0.09, v * on).toFixed(3) + ")"; } });
flash(YES + 0.06, 0.45);

// sparks: when the steps appear, and when it is approved
const burst = (at, far) => { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd(i) * 0.3, r = far + rnd(i + 60) * 560; then("#spark" + i, { x: 0, y: 0, scale: 0 }, { x: Math.cos(a) * r, y: Math.sin(a) * r, scale: 0.6 + rnd(i + 90) * 1.5, duration: 0.75, ease: "expo.out" }, at); tl.to("#spark" + i, { scale: 0, duration: 0.3 }, at + 0.8); } };
tl.set(".spark", { scale: 0 }, 0); burst(YES + 0.1, 420); burst(OK + 0.24, 480);
tl.set("#stamp", { opacity: 0 }, 0);
then("#stamp", { scale: 3.4, rotation: 30, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: 0.24, ease: "power4.in" }, OK + 0.02);
flash(OK + 0.25, 0.6); shake("#demo", OK + 0.25, 24);
tl.to("#tick", { strokeDashoffset: 0, duration: 0.35, ease: "power2.out", autoRound: false }, OK + 0.27);
tl.to("#stamp", { scale: 0, rotation: 40, duration: 0.3, ease: "power3.in" }, CLIPS.versions.start - 0.32);

// the phone slides in front
from("#cell", { x: 900, rotationY: -60, rotationZ: 10 }, { x: 0, rotationY: -14, rotationZ: 2, duration: 0.75, ease: "expo.out" }, CLIPS.phone.start);
tl.to("#device", { x: -230, scale: 0.84, rotationY: 22, duration: 0.7, ease: "power3.out" }, CLIPS.phone.start);
tl.to("#cell", { rotationY: 6, duration: Math.max(0.5, CLIPS.phone.stop - CLIPS.phone.start - 1.1), ease: "sine.inOut" }, CLIPS.phone.start + 0.76);
tl.set("#tap-phone", { x: 150, y: 233 }, 0); then("#tap-phone", { scale: 0.3, opacity: 0.9 }, { scale: 1.6, opacity: 0, duration: 0.5, ease: "power2.out" }, TAP);
tl.to("#cell", { x: 900, rotationY: 50, duration: 0.3, ease: "power3.in" }, CLIPS.phone.stop - 0.3);

// 6. The wall of templates
from("#wall-in", { clipPath: "circle(0px at 540px 1050px)" }, { clipPath: "circle(1500px at 540px 1050px)", duration: 0.5, ease: "power2.out" }, A.wall - 0.4);
from("#plane", { rotationX: 58, rotationZ: -34, z: -900 }, { rotationX: 44, rotationZ: -22, z: 60, duration: TWELVE - A.wall + 0.3, ease: "power2.out" }, A.wall - 0.4);
tl.to("#plane", { rotationX: 36, rotationZ: -15, z: -80, duration: A.end - TWELVE - 0.95, ease: "sine.inOut" }, TWELVE);
[[0, -1], [1, 1], [2, -1]].forEach(([c, d]) => from("#col" + c, { y: d > 0 ? -900 : 0 }, { y: d > 0 ? 0 : -900, duration: A.end - A.wall + 0.5, ease: "none" }, A.wall - 0.4));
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
  return { html, length: LENGTH, cues: { length: LENGTH, music: { start: +(MUSIC.drop - (at.draw - 0.2)).toFixed(3) }, voice: lines.map(([id]) => [id, at[id], voice[id].length]), effects: cues.map(([n, s, v, d]) => [n, +s.toFixed(3), v, d ?? null]) } };
}
