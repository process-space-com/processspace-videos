// "ProcessSpace on a PC": the platform filmed in a full 1280 x 800 window that is always seen whole, never cut. In the
// tall film a second, bigger picture under the screen shows the part that matters. One film, three beginnings (hooks).
// The voice is the clock.
import { readFileSync } from "node:fs";

const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const APPW = 1280, APPH = 800;
/** What is said, in this order, and the silence before each line, in seconds. */
const BODY = [["approve", 1.5], ["versions", 1.0], ["find", 0.75], ["overview", 0.95]];
const AI = [["ai", 0.75], ["prompt", 0.4], ["apply", 0.45]];
const HOOKS = {
  quit: { title: "If Sarah quits tomorrow", lines: [["quit", 0.05], ["draw", 0.75], ["build", 0.3], ["step", 0.8], ...AI, ...BODY, ["stays", 1.0], ["end", 0.5]] },
  sop: { title: "Stop writing SOPs nobody reads", lines: [["sop", 0.05], ["draw", 0.75], ["build", 0.3], ["step", 0.8], ...AI, ...BODY, ["used", 1.0], ["end", 0.5]] },
  tell: { title: "Tell AI how you work", lines: [["tell", 0.05], ["prompt", 0.35], ["apply", 0.45], ["hand", 1.5], ["build", 0.25], ["step", 0.8], ...BODY, ["end", 1.1]] },
};
const TAIL = 2.2;
/** Where the music's drop is, in seconds. */
const DROP = 24;

export const pc = (hook) => ({ lang, shape, width: W, height: H }) => {
  const tall = shape === "tall", { title, lines } = HOOKS[hook], voice = read(`voice/pc-${lang}.json`);
  const at = {}, end = {}, words = {}; let now = 0;
  for (const [id, gap] of lines) {
    at[id] = +(now + gap).toFixed(3); now = end[id] = +(at[id] + voice[id].length).toFixed(3);
    words[id] = voice[id].words.map(([text, a, b]) => ({ text, start: +(at[id] + a).toFixed(3), end: +(at[id] + b).toFixed(3) }));
  }
  const LENGTH = Math.ceil((now + TAIL) * 10) / 10, has = (id) => at[id] !== undefined;
  const said = (id, part) => words[id].find((w) => w.text.startsWith(part)).start;
  const draws = has("draw") ? "draw" : "hand", last = has("stays") ? "stays" : has("used") ? "used" : "end";

  // Captions: cut at the end of a sentence and at a comma, longer parts in two. The hook is written whole from the start.
  const groups = [], most = tall ? 24 : 46;
  for (const [id] of lines) {
    if (id === "end" || hook !== "tell" && id === hook) continue;
    const parts = [[]];
    words[id].forEach((w, i, all) => { const g = parts.at(-1); g.push(w); if (i < all.length - 1 && (/[.?!]$/.test(w.text) || tall && /,$/.test(w.text) && g.length > 2)) parts.push([]); });
    for (const g of parts) { const half = g.map((w) => w.text).join(" ").length > most * 1.7 ? Math.ceil(g.length / 2) : g.length; for (let i = 0; i < g.length; i += half) groups.push({ id, words: g.slice(i, i + half) }); }
  }
  groups.forEach((g, i) => { const next = groups[i + 1]; g.start = Math.max(0, g.words[0].start - 0.06); g.end = Math.min(g.words.at(-1).end + 0.5, next ? next.words[0].start - 0.07 : LENGTH, at.end - 0.4); g.whole = g.start < 0.2; if (g.whole) g.start = 0; });
  const captions = groups.map((g, i) => `<div class="cap" id="cap${i}"><span class="line">${g.words.map((w, j) => `<b id="cap${i}w${j}">${w.text}</b>`).join(" ")}</span></div>`).join("");

  // The PC: where its screen is and how big the app is on it.
  const PC = tall ? { x: 40, y: 496, s: 1000 / APPW } : { x: 281, y: 72, s: 1358 / APPW };
  PC.w = Math.round(APPW * PC.s); PC.h = Math.round(APPH * PC.s); PC.bar = tall ? 44 : 40;
  const LENS = { x: 100, y: 1186, w: 880, h: 450 };

  // The app's films: from when to when, where each starts and how fast it runs.
  const NAMES = ["build", "step", "ai", "review", "versions", "find", "overview"], F = Object.fromEntries(NAMES.map((n) => [n, read(`assets/demo/${lang}/${n}.json`)]));
  F.tease = F.ai; // the hook "tell" shows the result first
  const yes = said("apply", "Apply") + 0.12, ok = end.approve - 0.25, clips = {};
  const aiFrom = (hook === "tell" ? at.prompt : at.ai) - 0.35, aiTo = hook === "tell" ? at.hand - 0.35 : at.approve - 0.35;
  const clip = (n, start, stop, media, rate = 1) => { clips[n] = { start: +start.toFixed(3), stop: +stop.toFixed(3), media: +media.toFixed(3), rate: +rate.toFixed(4) }; };
  clip("build", at[draws] - 0.35, at.step - 0.35, 0.2);
  clip("step", at.step - 0.35, (hook === "tell" ? at.approve : at.ai) - 0.35, 0.3);
  if (hook === "tell") clip("tease", 0, aiFrom, F.ai.marks.clicks[0] - 0.5);
  clip("ai", aiFrom, aiTo, 0.2, (F.ai.marks.clicks[0] - 0.2) / (yes - aiFrom));
  clip("review", at.approve - 0.35, at.versions - 0.35, F.review.marks.clicks[1] - (ok - at.approve + 0.35));
  clip("versions", at.versions - 0.35, at.find - 0.35, 0);
  clip("find", at.find - 0.35, at.overview - 0.35, 0.5);
  clip("overview", at.overview - 0.35, at[last] - 0.3, 0.9);
  for (const [n, c] of Object.entries(clips)) if ((c.stop - c.start) * c.rate + c.media > F[n].length + 0.05) throw new Error(`${hook} ${n}: the film of the app is too short (${F[n].length} s)`);
  const APP = Object.keys(clips).sort((a, b) => clips[a].start - clips[b].start);
  /** When something at the second s of an app's film is seen. */
  const when = (n, s) => +(clips[n].start + (s - clips[n].media) / clips[n].rate).toFixed(3);

  // The bigger picture: [when it is there, how long it takes to get there, left, top, width] in the app's pixels.
  const cb = F.build.marks.clicks, st = F.step.marks, look = (t, d, x, y, w) => [+t.toFixed(3), d, x, y, w];
  const views = {
    build: [look(0, 0, 160, 210, 470), look(when("build", cb[1]) + 0.45, 0.6, 310, 210, 470), look(when("build", cb[2]) + 0.45, 0.6, 535, 210, 470), look(when("build", cb[3]) + 0.45, 0.6, 725, 210, 470), look(when("build", F.build.marks.done2.t) + 0.9, 0.8, 130, 100, 985)],
    step: [look(0, 0, 122, 285, 705), look(when("step", st.execution.t) + 0.1, 0.8, 856, Math.min(APPH - 212, st.execution.v[1] - 14), 414)],
    ai: [look(0, 0, 74, 262, 765), look(at.apply + 0.05, 0.01, 1026, 59, 254), look(yes + 0.8, 0.55, 470, 168, 805)],
    tease: [look(0, 0, 470, 168, 805)],
    review: [look(0, 0, 742, 8, 532), look(when("review", F.review.marks.clicks[0]) + 0.55, 0.5, 393, 276, 492), look(ok + 0.6, 0.35, 272, 212, 790)],
    versions: [look(0, 0, 527, 224, 488)],
    find: [look(0, 0, 268, 60, 740), look(when("find", F.find.marks.typed.t) + 0.75, 0.7, 268, 230, 790)],
    overview: [look(0, 0, 272, 376, 612)],
  };
  const lens = tall ? Object.entries(views).map(([n, v]) => ({ n, ...clips[n], v })) : [];
  const marks = [
    ...st.lines.v.map(([x, y, w], i) => ["step", x, y, w, said("step", "how") - 0.1 + i * 0.2]),
    ["step", st.who.v[0], st.who.v[1], st.who.v[2], said("step", "who")],
  ];
  const video = (n, id, track) => { const c = clips[n]; return `<video id="${id}-${n}" class="clip" src="assets/demo/${n === "tease" ? "ai" : n}.mp4" muted playsinline data-start="${c.start}" data-duration="${+(c.stop - c.start).toFixed(3)}" data-media-start="${c.media}" data-playback-rate="${c.rate}" data-track-index="${track}"></video>`; };
  const pointer = (id) => `<div class="tap" id="${id}-tap"></div><svg class="hand" id="${id}-hand" viewBox="0 0 24 24"><path d="M5 2.5 19 13l-6.3.9L9.4 20z" fill="#181c32" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  /** One picture of the app, with its pointer and its marks: id is "a" on the screen and "b" in the bigger picture. */
  const app = (n, id, track) => `<div class="app" id="${id}-app-${n}">${video(n, id, track)}${marks.map(([m, x, y, w], i) => m === n ? `<div class="hl" id="${id}-hl${i}" style="left:${x - 4}px;top:${y - 1}px;width:${w + 8}px"></div>` : "").join("")}${n === "ai" ? `<div class="wait" id="${id}-wait"></div>` : ""}</div>`;

  // The two beginnings with a scene of their own.
  const paper = (f, i, x, y, r) => { const [c, k] = /xlsx/.test(f) ? ["#4e7020", "X"] : /docx/.test(f) ? ["#1576ab", "W"] : /pdf/.test(f) ? ["#d41e3d", "P"] : /^(RE|FW)/.test(f) ? ["#ffa800", "@"] : ["#7e8299", "?"]; return { r, html: `<div class="file" data-layout-ignore id="file${i}" style="left:${x}px;top:${y}px"><i style="background:${c}">${k}</i><span>${f}</span></div>` }; };
  const PILE = { quit: ["Handover_draft.docx", "Ask Sarah", "RE: RE: how do we do this?", "Returns_v3_FINAL.xlsx", "Where is the form?", "FW: Sarah's notes", "Pricing_old(2).xlsx", "Only Sarah knows", "Passwords.xlsx", "Notes_2023.pdf"], sop: ["SOP_returns_v7.docx", "SOP_v7_FINAL.docx", "SOP_v7_FINAL_2.docx", "SOP_onboarding.pdf", "SOP_time_off_OLD.docx", "SOP_quality_2021.pdf", "SOP_index.xlsx", "SOP_DO_NOT_USE.docx", "FW: please read the SOP", "SOP_returns_v8.docx"] }[hook] ?? [];
  const spots = tall ? [[60, 1070, -7], [510, 1130, 6], [110, 1220, 4], [530, 1300, -5], [40, 1380, 6], [480, 1460, -7], [130, 1550, -4], [540, 1610, 7], [50, 1700, 5], [490, 1770, -5]] : [[90, 640, -7], [560, 700, 5], [1040, 660, -5], [1420, 730, 7], [200, 800, 4], [700, 850, -6], [1180, 830, 4], [60, 930, -5], [560, 970, 6], [1330, 950, -6]];
  const pile = PILE.map((f, i) => paper(f, i, ...spots[i]));
  const headline = hook === "tell" ? "" : `<h1 id="head">${words[hook].map((w, i) => `<b id="head${i}">${w.text}</b>`).join(" ")}</h1>`;
  const card = hook === "quit" ? `<div id="card" data-layout-ignore><div class="who">S</div><div><small>New message from Sarah</small><strong>I'm leaving.</strong><span>Tomorrow is my last day.</span></div></div>` : hook === "sop" ? `<div id="card" class="sop" data-layout-ignore><div><small>Company handbook, page 214</small><strong>How to ask for time off</strong><span>${"<u></u>".repeat(5)}</span></div><em id="stop">STOP</em></div>` : "";
  const start = hook === "tell" ? 0 : at[draws] - 0.35;

  // Sound, mixed by scripts/mix.py: [effect, when it is heard, how loud, how long]
  const clicks = APP.flatMap((n) => F[n].marks.clicks?.map((s) => ["click", when(n, s), 1, null, n]) ?? []).filter(([, s, , , n]) => s > clips[n].start && s < clips[n].stop).map((c) => c.slice(0, 4));
  const cues = [["impact", 0.12, 0.8], ...hook === "tell" ? [["chime", 0.65, 1], ["boom", 0.6, 0.5]] : [...[0, 1, 2, 3].map((i) => ["swish", said(hook, hook === "quit" ? "who" : "nobody") - 0.1 + i * 0.16, 0.6]), ["riser", start, 0.9], ["impact", start + 0.08, 1]],
    ...APP.filter((n) => clips[n].start > start + 0.2).map((n) => ["whoosh", clips[n].start + 0.05, 0.6]), ...clicks, ...[1, 2, 3].map((i) => ["typing", when("build", cb[i]) + 0.3, 0.55, 0.6]), ["typing", when("find", F.find.marks.clicks[0]) + 0.15, 0.6, 0.55],
    ["pop", at.prompt - 0.3, 0.9], ["ding", at.apply + 0.1, 0.7], ["chime", yes + 0.15, 1], ["boom", yes + 0.1, 0.5], ["boom", ok + 0.2, 0.6], ["chime", ok + 0.3, 0.8], ["riser", at.end - 0.35, 0.8], ["impact", at.end - 0.2, 0.9], ["pop", end.end - 0.2, 1]].filter(([, s]) => s > 0);

  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${W}, height=${H}">
<title>${title}</title>
<script src="assets/gsap.min.js"></script>
<style>
${[500, 600, 700].flatMap((w) => [["latin-ext", "U+0100-02BA,U+1E00-1E9F,U+20A0-20C0"], ["latin", "U+0000-00FF,U+2000-206F,U+2122"]].map(([set, range]) => `@font-face{font-family:"Poppins PS";font-weight:${w};src:url("assets/fonts/poppins-${set}-${w}.woff2") format("woff2");unicode-range:${range}}`)).join("\n")}
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#071a28}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:"Poppins PS",sans-serif;color:#181c32}
#night{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 45%,#17496a 0%,#0c2c42 48%,#061622 100%)}
canvas{position:absolute;inset:0;width:100%;height:100%}
.stage{position:absolute;inset:0;perspective:2200px}
#hook,#desk,#end{position:absolute;inset:0}
#head{position:absolute;left:${tall ? 70 : 160}px;top:${tall ? 240 : 60}px;width:${tall ? 940 : 1600}px;font-weight:700;font-size:${tall ? 106 : 116}px;line-height:1.1;letter-spacing:-.035em;color:#fff;text-align:center;text-wrap:balance}
#head b{display:inline-block;padding:0 14px;margin:0 -8px;border-radius:22px;font-weight:700}
#card{position:absolute;left:${tall ? 110 : 530}px;top:${tall ? 790 : 410}px;width:860px;display:flex;align-items:center;gap:40px;padding:${tall ? 44 : 34}px 48px;border-radius:44px;background:#ffa800;box-shadow:0 50px 120px rgba(0,0,0,.55)}
#card .who{flex:none;display:grid;place-items:center;width:140px;height:140px;border-radius:50%;background:#181c32;color:#fff;font-weight:700;font-size:76px}
#card small,#card strong,#card span{display:block}
#card small{font-weight:600;font-size:34px}#card strong{font-weight:700;font-size:78px;line-height:1.15;letter-spacing:-.03em}#card span{font-weight:500;font-size:38px}
#card.sop{background:#fff}#card.sop strong{font-size:54px;margin:8px 0 22px}#card.sop>div{width:100%}
#card u{display:block;height:16px;margin-top:16px;border-radius:8px;background:#d5dde3}#card u:last-child{width:58%}
#stop{position:absolute;left:210px;top:70px;padding:0 36px;border:14px solid #d41e3d;border-radius:28px;background:rgba(255,255,255,.88);color:#d41e3d;font-style:normal;font-weight:700;font-size:130px;line-height:1.25;letter-spacing:.02em}
.file{position:absolute;display:flex;align-items:center;gap:24px;width:530px;height:124px;padding:0 26px;border-radius:26px;background:#fff;box-shadow:0 26px 60px rgba(0,0,0,.42);font-weight:600;font-size:31px;color:#3f4254;white-space:nowrap;overflow:hidden}
.file i{flex:none;display:grid;place-items:center;width:70px;height:78px;border-radius:14px;color:#fff;font-style:normal;font-weight:700;font-size:38px}
#pc{position:absolute;left:${PC.x}px;top:${PC.y - PC.bar}px;width:${PC.w}px;height:${PC.h + PC.bar}px;border-radius:16px;background:#e8eef2;box-shadow:0 50px 130px rgba(0,0,0,.55),0 0 0 11px #0b1a26,0 0 0 13px rgba(255,255,255,.28)}
#pc .bar{height:${PC.bar}px;display:flex;align-items:center;gap:10px;padding:0 18px}
#pc .bar i{width:14px;height:14px;border-radius:50%}
#pc .bar p{margin-left:14px;flex:1;height:${PC.bar - 14}px;border-radius:15px;background:#fff;color:#3f4254;font-weight:500;font-size:19px;line-height:${PC.bar - 14}px;padding:0 20px}
#neck{position:absolute;left:${PC.x + PC.w / 2 - 90}px;top:${PC.y + PC.h + 10}px;width:180px;height:60px;background:linear-gradient(#0b1a26,#1d3546)}
#screen{position:absolute;left:0;top:${PC.bar}px;width:${PC.w}px;height:${PC.h}px;overflow:hidden;border-radius:0 0 14px 14px;background:#f7fbfd}
.app{position:absolute;left:0;top:0;width:${APPW}px;height:${APPH}px;transform-origin:0 0}
.app video{position:absolute;left:0;top:0;width:${APPW}px;height:${APPH}px}
#a-all{position:absolute;left:0;top:0;transform:scale(${PC.s});transform-origin:0 0;width:${APPW}px;height:${APPH}px}
#b-all{position:absolute;left:0;top:0;transform-origin:0 0;width:${APPW}px;height:${APPH}px}
.wait{position:absolute;left:0;top:59px;width:${APPW}px;height:55px;background:#f7fbfd}
#lens{position:absolute;left:${LENS.x}px;top:${LENS.y}px;width:${LENS.w}px;height:${LENS.h}px;overflow:hidden;border-radius:30px;background:#f7fbfd;box-shadow:0 40px 110px rgba(0,0,0,.55)}
#lens-line{position:absolute;left:${LENS.x}px;top:${LENS.y}px;width:${LENS.w}px;height:${LENS.h}px;border-radius:30px;border:6px solid #ffa800}
#beam{position:absolute;inset:0;width:${W}px;height:${H}px}
.hand{position:absolute;left:0;top:0;width:${tall ? 46 : 36}px;height:${tall ? 46 : 36}px;opacity:0;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}
#b-hand{width:32px;height:32px}
.tap{position:absolute;left:0;top:0;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;border:5px solid #1383bf;opacity:0}
.hl{position:absolute;height:22px;border-radius:6px;background:#ffd277;mix-blend-mode:multiply;transform-origin:0 50%}
#chat{position:absolute;left:${tall ? LENS.x : 470}px;top:${tall ? LENS.y : 640}px;width:${tall ? LENS.w : 980}px;height:${tall ? LENS.h : 250}px;padding:${tall ? "44px 50px" : "28px 40px"};border-radius:${tall ? 40 : 34}px;background:#0f2e42;box-shadow:0 40px 110px rgba(8,30,46,.6),0 0 0 8px rgba(10,175,255,.35);color:#fff}
#chat small{display:flex;align-items:center;gap:20px;height:${tall ? 76 : 54}px;font-weight:600;font-size:${tall ? 34 : 28}px;color:#a9dcf7}
#chat small svg{width:${tall ? 72 : 52}px;height:${tall ? 72 : 52}px;padding:14px;border-radius:50%;background:#0a7fbd}
#chat p{margin-top:${tall ? 22 : 12}px;font-weight:600;font-size:${tall ? 54 : 40}px;line-height:1.28;letter-spacing:-.015em}
#waves{flex:1;height:60px;display:flex;align-items:center;justify-content:flex-end;gap:9px}
#waves i{width:8px;height:60px;border-radius:4px;background:#fff}
.spark{position:absolute;left:${W / 2}px;top:${PC.y + PC.h / 2}px;width:28px;height:28px;margin:-14px;border-radius:50%}
#stamp{position:absolute;left:${W / 2 - 170}px;top:${PC.y + PC.h / 2 - 170}px;width:340px;height:340px;border-radius:50%;background:#4e7020;box-shadow:0 40px 100px rgba(30,60,0,.5),inset 0 0 0 12px rgba(255,255,255,.28)}
#stamp svg{position:absolute;left:80px;top:44px;width:180px;height:180px}
#stamp p{position:absolute;left:0;right:0;top:226px;text-align:center;color:#fff;font-weight:700;font-size:42px;letter-spacing:-.02em}
#tick{fill:none;stroke:#fff;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:100 120;stroke-dashoffset:110}
#logo{position:absolute;left:${tall ? 130 : 510}px;top:${tall ? 640 : 280}px;width:${tall ? 820 : 900}px}
#slogan{position:absolute;left:0;right:0;top:${tall ? 900 : 510}px;text-align:center;font-weight:700;font-size:${tall ? 88 : 92}px;letter-spacing:-.03em;color:#fff}
#url{position:absolute;left:${W / 2 - 330}px;top:${tall ? 1100 : 700}px;width:660px;padding:30px 0;border-radius:28px;background:#ffa800;color:#181c32;text-align:center;font-weight:700;font-size:60px}
#caps{position:absolute;inset:0;z-index:50}
.cap{position:absolute;left:${tall ? 60 : 160}px;width:${tall ? 960 : 1600}px;top:${tall ? 212 : 948}px;height:${tall ? 220 : 110}px;display:flex;align-items:center;justify-content:center;text-align:center;opacity:0}
.line{display:block;text-wrap:balance;font-size:${tall ? 72 : 58}px;line-height:1.24;letter-spacing:-.025em;font-weight:700;color:#fff}
.line b{display:inline-block;padding:0 ${tall ? 16 : 13}px;margin:0 ${tall ? -6 : -5}px;border-radius:18px;background:#0f2e42;color:#fff}
#flash{position:absolute;inset:0;z-index:40;background:#fff;opacity:0;pointer-events:none}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${LENGTH}" data-width="${W}" data-height="${H}" data-fps="30">
<div id="night"></div><canvas id="net" width="${W}" height="${H}"></canvas>
${hook === "tell" ? "" : `<div id="hook"><div class="stage" data-layout-allow-overlap><div id="heap" style="position:absolute;inset:0">${pile.map((p) => p.html).join("")}${card}</div></div>${headline}</div>`}
<div id="desk"><div class="stage"><div id="rig" style="position:absolute;inset:0" data-layout-allow-overlap>${tall ? `<div id="neck"></div>` : ""}<div id="pc"><div class="bar"><i style="background:#d41e3d"></i><i style="background:#ffa800"></i><i style="background:#78a22f"></i><p>app.process-space.si</p></div><div id="screen" data-layout-ignore><div id="a-all">${APP.map((n) => app(n, "a", 3)).join("")}${pointer("a")}</div></div></div></div></div>
${tall ? `<svg id="beam" viewBox="0 0 ${W} ${H}"><path id="cone" fill="#ffa800" fill-opacity=".2"/><rect id="spot" rx="10" fill="none" stroke="#ffa800" stroke-width="5"/></svg><div id="lens" data-layout-ignore><div id="b-all">${APP.map((n) => app(n, "b", 4)).join("")}${pointer("b")}</div></div><div id="lens-line"></div>` : ""}
<div id="chat" data-layout-allow-overlap><small><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/></svg>You, to your AI<span id="waves">${Array.from({ length: 15 }, (_, i) => `<i id="wave${i}"></i>`).join("")}</span></small><p>${words.prompt.map((w, i) => `<span id="say${i}">${w.text}</span>`).join(" ")}</p></div>
${Array.from({ length: 24 }, (_, i) => `<div class="spark" data-layout-ignore id="spark${i}" style="background:${["#0aafff", "#ffa800", "#78a22f", "#1383bf"][i % 4]}"></div>`).join("")}<div id="stamp" data-layout-allow-overlap><svg viewBox="0 0 24 24"><path id="tick" pathLength="100" d="M4 12.8 9.6 18.4 20.4 6.4"/></svg><p>Approved</p></div></div>
<div id="end"><img id="logo" src="assets/logo-wide-white.svg" alt="ProcessSpace"><div id="slogan">Everyone knows how.</div><div id="url">process-space.si</div></div>
<div id="caps" class="clip" data-start="0" data-duration="${LENGTH}" data-track-index="5" data-track-kind="captions">${captions}</div>
<div id="flash"></div>
</div>
<script>
const tl = gsap.timeline({ paused: true });
const A = ${JSON.stringify(at)}, E = ${JSON.stringify(end)}, G = ${JSON.stringify(groups)}, LENGTH = ${LENGTH}, W = ${W}, H = ${H}, TALL = ${tall}, HOOK = "${hook}", START = ${start};
const CLIPS = ${JSON.stringify(clips)}, APP = ${JSON.stringify(APP)}, MARKS = ${JSON.stringify(marks.map((m) => m[4]))}, YES = ${yes}, OK = ${ok}, LAST = A["${last}"];
const PATHS = ${JSON.stringify(Object.fromEntries(APP.map((n) => [n, F[n].path])))}, CLICKS = ${JSON.stringify(Object.fromEntries(APP.map((n) => [n, F[n].marks.clicks ?? []])))};
const PC = ${JSON.stringify(PC)}, LENS = ${JSON.stringify(LENS)}, VIEWS = ${JSON.stringify(lens)}, SAY = ${JSON.stringify(words.prompt.map((w) => w.start))}, HEAD = ${JSON.stringify(hook === "tell" ? [] : words[hook])};
const el = (id) => document.getElementById(id), clamp = (v) => Math.min(1, Math.max(0, v)), soft = (v) => v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2;
const from = (sel, a, b, at) => tl.fromTo(sel, a, { ...b, immediateRender: b.immediateRender ?? true }, at);
const then = (sel, a, b, at) => tl.fromTo(sel, a, { ...b, immediateRender: false }, at);
const rnd = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const shake = (sel, at, d = 18) => [1, -0.8, 0.6, -0.4, 0.2, 0].forEach((k, i) => tl.to(sel, { x: d * k, y: -d * 0.7 * k, duration: 0.045, ease: "none" }, at + i * 0.045));
const flash = (at, o = 0.8) => { tl.set("#flash", { opacity: o }, at); tl.to("#flash", { opacity: 0, duration: 0.28, ease: "power2.out" }, at + 0.03); };

// Everything below that is not a tween is a function of the film's time.
const g = el("net").getContext("2d"), pts = Array.from({ length: 74 }, (_, i) => ({ x: rnd(i) * 1.2 - 0.1, y: rnd(i + 500) * 1.1 - 0.05, a: rnd(i + 900) * 6.28, s: 30 + rnd(i + 1300) * 60, z: 0.5 + rnd(i + 1700) }));
const net = (t) => {
  g.clearRect(0, 0, W, H); g.lineWidth = 2.4;
  const q = pts.map((p) => ({ x: p.x * W + Math.cos(p.a + t * 0.5) * p.s, y: p.y * H + Math.sin(p.a * 1.7 + t * 0.42) * p.s, z: p.z }));
  for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) { const d = Math.hypot(q[i].x - q[j].x, q[i].y - q[j].y); if (d < 250) { g.strokeStyle = "rgba(60,170,230," + (0.36 * (1 - d / 250)).toFixed(3) + ")"; g.beginPath(); g.moveTo(q[i].x, q[i].y); g.lineTo(q[j].x, q[j].y); g.stroke(); } }
  for (const p of q) { g.fillStyle = "rgba(60,170,230,.6)"; g.beginPath(); g.arc(p.x, p.y, 5 * p.z + 2, 0, 6.3); g.fill(); }
};
// The pointer, where it was when the app was filmed, on the screen and in the bigger picture.
const hand = (t) => {
  const n = APP.find((k) => t >= CLIPS[k].start && t < CLIPS[k].stop);
  for (const side of TALL ? ["a", "b"] : ["a"]) {
    const h = el(side + "-hand"), tap = el(side + "-tap");
    if (!n || !PATHS[n].length) { h.style.opacity = 0; tap.style.opacity = 0; continue; }
    const c = CLIPS[n], p = PATHS[n], s = c.media + (t - c.start) * c.rate; let i = 0; while (i < p.length - 1 && p[i + 1][0] <= s) i++;
    const a = p[i], b = p[Math.min(i + 1, p.length - 1)], near = b[0] > a[0] && b[0] - a[0] < 0.1 ? clamp((s - a[0]) / (b[0] - a[0])) : 0, x = a[1] + (b[1] - a[1]) * near, y = a[2] + (b[2] - a[2]) * near;
    const hit = CLICKS[n].map((v) => s - v).filter((v) => v >= -0.06 && v < 0.5).at(-1), k = side === "a" ? (TALL ? 46 : 36) : 32, gone = hit === undefined ? 1 : clamp(hit / 0.5);
    h.style.opacity = clamp((s - p[0][0] + 0.2) / 0.2); h.style.transform = "translate(" + (x - k * 0.2).toFixed(1) + "px," + (y - k * 0.1).toFixed(1) + "px) scale(" + (hit !== undefined && hit < 0.1 ? 0.8 : 1) + ")";
    tap.style.opacity = (0.9 * (1 - gone)).toFixed(3); tap.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + (0.3 + gone * 1.3).toFixed(3) + ")";
  }
};
const CHAT = [A.prompt - 0.35, A.apply - 0.1];
const lens = (t) => {
  const c = VIEWS.find((v) => t >= v.start && t < v.stop), show = ["lens", "lens-line", "beam"];
  // Away while the screen turns to the next part, and while the chat is in its place.
  const seen = !c ? 0 : Math.min(clamp((t - c.start - 0.28) / 0.2), clamp((c.stop - t - 0.02) / 0.16)) * (c.n === "ai" ? clamp((CHAT[0] - t) / 0.2) + clamp((t - CHAT[1] - 0.12) / 0.2) : 1);
  for (const id of show) el(id).style.opacity = clamp(seen).toFixed(3);
  if (!c) return;
  let v = c.v[0].slice(2); for (let i = 1; i < c.v.length; i++) { const [at, d, ...to] = c.v[i], k = soft(clamp((t - at + d) / d)); v = v.map((a, j) => a + (to[j] - a) * k); }
  const [x, y, w] = v, h = w * LENS.h / LENS.w, z = LENS.w / w;
  el("b-all").style.transform = "scale(" + z.toFixed(4) + ") translate(" + (-x).toFixed(2) + "px," + (-y).toFixed(2) + "px)";
  const r = [PC.x + x * PC.s, PC.y + y * PC.s, w * PC.s, h * PC.s].map((n) => +n.toFixed(1)), spot = el("spot");
  ["x", "y", "width", "height"].forEach((k, i) => spot.setAttribute(k, r[i]));
  el("cone").setAttribute("d", "M" + r[0] + " " + (r[1] + r[3]) + "H" + (r[0] + r[2]) + "L" + (LENS.x + LENS.w - 20) + " " + LENS.y + "H" + (LENS.x + 20) + "Z");
};
const waves = (t) => { const on = t > A.prompt && t < E.prompt ? 1 : 0.12; for (let i = 0; i < 15; i++) el("wave" + i).style.transform = "scaleY(" + Math.max(0.12, Math.abs(Math.sin(t * 9 + i * 1.7) * Math.sin(t * 5.3 + i * 0.6)) * on).toFixed(3) + ")"; };
const draw = (t) => { net(t); hand(t); waves(t); if (TALL) lens(t); };
const clock = { t: 0 }; draw(0);
tl.fromTo(clock, { t: 0 }, { t: LENGTH, duration: LENGTH, ease: "none", onUpdate: () => draw(clock.t) }, 0);
window.addEventListener("hf-seek", (e) => draw(e.detail?.time ?? 0));

// 1. The hook: written whole and moving from the first picture on
if (HOOK !== "tell") {
  from("#head", { scale: 1.12 }, { scale: 1, duration: 0.35, ease: "expo.out" }, 0);
  HEAD.forEach((w, i) => { tl.set("#head" + i, { backgroundColor: "#ffa800", color: "#181c32" }, Math.max(0.01, w.start - 0.05)); tl.set("#head" + i, { backgroundColor: "rgba(255,168,0,0)", color: "#ffffff" }, w.end); });
  from("#card", { y: 240, rotationZ: 9, rotationX: -26 }, { y: 0, rotationZ: -3, rotationX: 0, duration: 0.5, ease: "back.out(1.5)" }, 0);
  tl.to("#card", { rotationZ: 1, rotationY: 7, scale: 1.05, duration: START - 1.1, ease: "sine.inOut" }, 0.5);
  if (HOOK === "sop") { from("#stop", { scale: 3.2, rotation: 16, opacity: 0 }, { scale: 1, rotation: -11, opacity: 1, duration: 0.2, ease: "power4.in" }, 0.02); flash(0.21, 0.4); shake("#heap", 0.22, 22); }
  const FALL = HEAD.find((w) => w.text === (HOOK === "quit" ? "who" : "nobody")).start;
  ${JSON.stringify(pile.map((p) => p.r))}.forEach((r, i) => from("#file" + i, { x: (i % 2 ? 1 : -1) * 500, y: -H - 300, rotationZ: r * 9 }, { x: 0, y: 0, rotationZ: r, duration: 0.55, ease: "power3.out" }, (i < 4 ? 0.15 + i * 0.16 : FALL - 0.35 + (i - 4) * 0.13)));
  tl.to("#heap", { scale: 0.001, rotation: 200, transformOrigin: "50% 55%", duration: 0.55, ease: "power4.in" }, START - 0.5);
  tl.to("#head", { opacity: 0, scale: 0.7, duration: 0.25, ease: "power3.in" }, START - 0.3); tl.set("#hook", { visibility: "hidden" }, START + 0.1);
  flash(START + 0.05, 0.7);
  tl.set("#desk", { opacity: 0 }, 0); tl.set("#desk", { opacity: 1 }, START);
  then("#rig", { y: 700, rotationX: 40, scale: 0.7 }, { y: 0, rotationX: 0, scale: 1, duration: 0.8, ease: "expo.out" }, START);
} else from("#rig", { scale: 0.9, rotationY: -12, rotationX: 6 }, { scale: 1, rotationY: 0, rotationX: 0, duration: 0.7, ease: "expo.out" }, 0);

// 2. The PC: between two parts it turns, and stays whole in the picture
APP.forEach((n, i) => {
  const c = CLIPS[n]; if (!i) return; const way = i % 2 ? 1 : -1;
  tl.to("#rig", { rotationY: 20 * way, scale: 0.84, duration: 0.2, ease: "power3.in" }, c.start - 0.2);
  then("#rig", { rotationY: -20 * way, scale: 0.84 }, { rotationY: 0, scale: 1, duration: 0.5, ease: "expo.out" }, c.start);
});
MARKS.forEach((t, i) => { for (const s of TALL ? ["a", "b"] : ["a"]) from("#" + s + "-hl" + i, { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power2.out" }, t); });

// 3. You say it, the assistant suggests the steps, one click draws them
from("#chat", { scale: 0.6, y: 200, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.4)" }, CHAT[0]);
SAY.forEach((t, i) => from("#say" + i, { opacity: 0.25 }, { opacity: 1, duration: 0.12 }, t - 0.05));
tl.to("#chat", { scale: 0.3, y: ${tall ? -700 : -420}, opacity: 0, duration: 0.3, ease: "power3.in" }, CHAT[1] - 0.1);
for (const s of TALL ? ["a", "b"] : ["a"]) tl.to("#" + s + "-wait", { opacity: 0, duration: 0.2 }, A.apply + 0.05);
const burst = (at, far) => { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + rnd(i) * 0.3, r = far + rnd(i + 60) * 380; then("#spark" + i, { x: 0, y: 0, scale: 0 }, { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8, scale: 0.6 + rnd(i + 90) * 1.3, duration: 0.65, ease: "expo.out" }, at); tl.to("#spark" + i, { scale: 0, duration: 0.25 }, at + 0.65); } };
tl.set(".spark", { scale: 0 }, 0); flash(YES + 0.08, 0.3); burst(YES + 0.1, 330);

// 4. Approved
burst(OK + 0.22, 300); tl.set("#stamp", { opacity: 0 }, 0);
then("#stamp", { scale: 3, rotation: 30, opacity: 0 }, { scale: 1, rotation: -8, opacity: 1, duration: 0.22, ease: "power4.in" }, OK + 0.02);
flash(OK + 0.23, 0.35);
tl.to("#tick", { strokeDashoffset: 0, duration: 0.35, ease: "power2.out", autoRound: false }, OK + 0.25);
tl.to("#stamp", { scale: 0, rotation: 40, duration: 0.22, ease: "power3.in" }, CLIPS.versions.start - 0.24);

// 5. The name
tl.to("#rig", { scale: 0.001, duration: 0.45, ease: "power4.in" }, LAST - 0.6); tl.set("#desk", { visibility: "hidden" }, LAST - 0.12); flash(LAST - 0.15, 0.5);
from("#logo", { clipPath: "inset(-10% 100% -10% 0%)", scale: 0.86 }, { clipPath: "inset(-10% 0% -10% 0%)", scale: 1, duration: 0.7, ease: "expo.out" }, LAST - 0.15);
from("#slogan", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.45, ease: "back.out(1.6)" }, G.length && A.end + 1.0);
from("#url", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.8)" }, E.end - 0.25);

// Captions: the word being said is lit
G.forEach((c, i) => {
  const id = "#cap" + i; tl.set(id, { opacity: 1 }, c.start);
  c.words.forEach((w, j) => {
    const b = id + "w" + j, at = Math.max(c.start, w.start - 0.06);
    if (!c.whole) from(b, { opacity: 0, y: 22, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.14, ease: "back.out(2)" }, at);
    tl.set(b, { backgroundColor: "#ffa800", color: "#181c32" }, at + (c.whole ? 0.01 : 0)); tl.set(b, { backgroundColor: "#0f2e42", color: "#ffffff" }, w.end - 0.01);
  });
  tl.set(id, { opacity: 0 }, c.end);
});

window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
</script>
</body>
</html>
`;
  return { html, length: LENGTH, cues: { length: LENGTH, music: { start: +Math.max(0, DROP - (hook === "tell" ? yes + 0.1 : start + 0.05)).toFixed(3) }, voice: lines.map(([id]) => [id, at[id], voice[id].length]), effects: cues.map(([n, s, v, d]) => [n, +s.toFixed(3), v, d ?? null]) } };
};
