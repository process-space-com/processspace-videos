// "How do I get time off?": a question everybody has asked at work, answered in the app. 31 seconds, no sound.
const TEXT = {
  sl: {
    title: "Kako dobim dopust?",
    replies: ["Vprašaj Majo.", "Mislim, da samo pošlješ mail.", "Obrazec je v Excelu. Nekje.", "Maja je na dopustu."],
    draw: "Narišite enkrat.", step: "Vsak ve, kaj mora narediti.", phone: "Tudi na telefonu.",
    ai: "AI predlaga. Vi odločite.", approve: "Velja šele, ko je odobreno.",
    end: "Poznamo poslovne procese.", url: "process-space.si",
  },
  en: {
    title: "How do I get time off?",
    replies: ["Ask Maja.", "I think you just send an email.", "The form is in Excel. Somewhere.", "Maja is on leave."],
    draw: "Draw it once.", step: "Everyone knows what to do.", phone: "On the phone too.",
    ai: "AI suggests. You decide.", approve: "It counts once it's approved.",
    end: "We know business processes.", url: "process-space.si",
  },
};
/** Where the pictures are pressed, in the app's own pixels (1280 x 720; phone 390 x 780). */
const PRESS = {
  sl: { step: [410, 310], ai: [1227, 86], approve: [786, 455], phone: [112, 175] },
  en: { step: [410, 310], ai: [1234, 86], approve: [780, 445], phone: [112, 175] },
};
/** Start and length of the scenes. The next one covers the one before while it comes in. */
const AT = { hook: [0, 4.9], draw: [4.5, 5.9], step: [10, 5.9], phone: [15.5, 3.9], ai: [19, 4.7], approve: [23.3, 4.1], end: [27, 4] };
const LENGTH = 31;

export function timeOff({ lang, shape, width, height }) {
  const t = TEXT[lang], press = PRESS[lang], tall = shape === "tall";
  // The window the app is seen through, and the caption above it.
  const win = tall ? { x: 60, y: 540, w: 960, h: 680 } : { x: 200, y: 196, w: 1520, h: 830 };
  const phone = tall ? { w: 400, h: 800, x: 300, y: 540 } : { w: 415, h: 830, x: 752, y: 196 };
  /** The camera: the point of the app that stands in the middle of the window, and how large the app is. Never past its edge. */
  const cam = (cx, cy, zoom) => {
    const keep = (at, app, box) => Math.min(0, Math.max(box - app * zoom, box / 2 - at * zoom));
    return { x: +keep(cx, 1280, win.w).toFixed(1), y: +keep(cy, 720, win.h).toFixed(1), scale: zoom };
  };
  const on = ([px, py], c) => [win.x + c.x + px * c.scale, win.y + c.y + py * c.scale];
  const full = win.w / 1280 > win.h / 720 ? win.w / 1280 : win.h / 720;
  const c = {
    draw0: cam(300, 306, tall ? 2.3 : 2.2), draw1: cam(440, 306, tall ? 1.7 : 1.9), draw2: tall ? cam(650, 330, full) : cam(640, 340, 1.45), draw3: tall ? cam(640, 380, full) : cam(640, 390, 1.3),
    step0: cam(tall ? 430 : 640, 350, tall ? 1.3 : full), step1: cam(tall ? 1060 : 960, tall ? 330 : 340, tall ? 2.1 : 1.75),
    ai0: cam(760, 330, full), ai1: cam(1080, 180, tall ? 1.75 : 1.6), ai2: cam(760, 330, full),
    ok0: cam(640, 380, tall ? 1.7 : 1.7), ok1: cam(800, 340, full),
  };
  const phoneAt = [phone.x + press.phone[0] * phone.w / 390, phone.y + press.phone[1] * phone.w / 390];
  const clip = (id, inner, extra = "") => `<section id="${id}" class="clip scene ${extra}" data-start="${AT[id][0]}" data-duration="${AT[id][1]}" data-track-index="${Object.keys(AT).indexOf(id) % 2 + 1}" style="z-index:${Object.keys(AT).indexOf(id) + 1}"><div id="${id}-in" class="in">${inner}</div></section>`;
  const caption = (id) => `<h2 id="${id}-cap" class="cap">${t[id]}</h2>`;
  const app = (id, shots) => `<div class="win" id="${id}-win"><div class="app" id="${id}-app">${shots.map((s, i) => `<img id="${id}-s${i}" src="assets/shots/${lang}-${s}.png" alt="">`).join("")}</div></div>`;
  const cursor = (id) => `<div id="${id}-ring" class="ring"></div><svg id="${id}-cur" class="cur" viewBox="0 0 24 24"><path d="M5 2.5 19 13l-6.3.9L9.4 20z" fill="#181c32" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const j = JSON.stringify;
  const pressed = { step: on(press.step, c.step0), ai: on(press.ai, c.ai1), approve: on(press.approve, c.ok0) };

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${width}, height=${height}">
<title>${t.title}</title>
<script src="assets/gsap.min.js"></script>
<style>
${[500, 600, 700].flatMap((w) => [["latin-ext", "U+0100-02BA,U+1E00-1E9F,U+20A0-20C0"], ["latin", "U+0000-00FF,U+2000-206F,U+2122"]].map(([set, range]) => `@font-face{font-family:"Poppins PS";font-weight:${w};src:url("assets/fonts/poppins-${set}-${w}.woff2") format("woff2");unicode-range:${range}}`)).join("\n")}
*{box-sizing:border-box;margin:0}
html,body{width:${width}px;height:${height}px;overflow:hidden;background:#0f2e42}
#root{position:relative;width:${width}px;height:${height}px;overflow:hidden;font-family:"Poppins PS",sans-serif;color:#181c32}
.scene,.in{position:absolute;inset:0;overflow:hidden}
.in{background:#eaf4fa}
#hook-in{background:#0f2e42;color:#fff}
.cap{position:absolute;left:${tall ? 124 : 160}px;width:${tall ? 740 : 1600}px;top:${tall ? 300 : 66}px;height:${tall ? 200 : 100}px;display:flex;align-items:${tall ? "flex-end" : "center"};justify-content:${tall ? "flex-start" : "center"};text-align:${tall ? "left" : "center"};text-wrap:balance;font-weight:700;font-size:${tall ? 84 : 66}px;line-height:1.1;letter-spacing:-.02em;color:#0f2e42}
.win{position:absolute;left:${win.x}px;top:${win.y}px;width:${win.w}px;height:${win.h}px;border-radius:26px;overflow:hidden;background:#f7fbfd;box-shadow:0 30px 80px rgba(15,46,66,.22),0 0 0 1px rgba(15,46,66,.1)}
.app{position:absolute;left:0;top:0;width:1280px;height:720px;transform-origin:0 0}
.app img{position:absolute;inset:0;width:100%;height:100%}
.phone{position:absolute;left:${phone.x}px;top:${phone.y}px;width:${phone.w}px;height:${phone.h}px;border-radius:48px;overflow:hidden;background:#fff;box-shadow:0 0 0 12px #181c32,0 34px 90px rgba(15,46,66,.35)}
.phone img{position:absolute;inset:0;width:100%;height:100%}
.cur{position:absolute;left:0;top:0;width:86px;height:86px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.3))}
.ring{position:absolute;left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;border:7px solid #1383bf;opacity:0}
.ask{position:absolute;left:${tall ? 124 : 150}px;right:${tall ? 194 : 960}px;top:${tall ? 330 : 0}px;${tall ? "" : "bottom:0;"}display:flex;align-items:center;font-weight:700;font-size:${tall ? 104 : 128}px;line-height:1.05;letter-spacing:-.03em}
.talk{position:absolute;left:${tall ? 124 : 1010}px;width:${tall ? 650 : 760}px;top:${tall ? 650 : 285}px;display:flex;flex-direction:column;gap:${tall ? 26 : 30}px}
.say{align-self:flex-start;padding:26px 38px;border-radius:34px 34px 34px 8px;background:#1f4a66;color:#fff;font-weight:500;font-size:${tall ? 38 : 42}px;line-height:1.25}
.say.last{background:#ffa800;color:#181c32;font-weight:600}
#end-in{background:#fff}
.close{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 ${tall ? 210 : 200}px ${tall ? 560 : 0}px}
.close img{width:${tall ? 640 : 760}px;height:auto}
.close h2{margin-top:${tall ? 50 : 60}px;font-weight:600;text-wrap:balance;font-size:${tall ? 56 : 58}px;line-height:1.2;letter-spacing:-.02em}
.url{margin-top:${tall ? 60 : 52}px;padding:24px 54px;border-radius:20px;background:#1576ab;color:#fff;font-weight:600;font-size:44px}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${LENGTH}" data-width="${width}" data-height="${height}" data-fps="30">
${clip("hook", `<h1 class="ask" id="hook-ask"><span>${t.title}</span></h1><div class="talk">${t.replies.map((r, i) => `<div id="hook-r${i}" class="say${i === 3 ? " last" : ""}">${r}</div>`).join("")}</div>`)}
${clip("draw", caption("draw") + app("draw", ["flow-0", "flow-1", "flow-2", "flow-3"]))}
${clip("step", caption("step") + app("step", ["step-0", "step-2"]) + cursor("step"))}
${clip("phone", `${caption("phone")}<div class="phone" id="phone-box"><img id="phone-s0" src="assets/shots/${lang}-phone-0.png" alt=""><img id="phone-s1" src="assets/shots/${lang}-phone-1.png" alt=""></div><div id="phone-ring" class="ring"></div>`)}
${clip("ai", caption("ai") + app("ai", ["ai-0", "ai-1"]) + cursor("ai"))}
${clip("approve", caption("approve") + app("approve", ["review-1", "review-2"]) + cursor("approve"))}
${clip("end", `<div class="close"><img id="end-logo" src="assets/logo-wide.svg" alt="ProcessSpace"><h2 id="end-line">${t.end}</h2><div id="end-url" class="url">${t.url}</div></div>`)}
</div>
<script>
const tl = gsap.timeline({ paused: true });
const C = ${j(c)}, P = ${j(pressed)}, W = ${width}, H = ${height};
/** A scene comes in from below over the one before. */
const enter = (id, at) => {
  tl.fromTo("#" + id + "-in", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.4, ease: "power3.inOut" }, at);
  if (document.querySelector("#" + id + "-cap")) tl.fromTo("#" + id + "-cap", { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, at + 0.2);
  if (document.querySelector("#" + id + "-win")) tl.fromTo("#" + id + "-win", { y: 90 }, { y: 0, duration: 0.6, ease: "power3.out" }, at + 0.1);
};
const move = (id, from, to, at, duration = 0.6) => tl.fromTo("#" + id + "-app", C[from], { ...C[to], duration, ease: "power3.inOut", immediateRender: false }, at);
const start = (id, from) => tl.set("#" + id + "-app", C[from], 0);
const show = (sel, at, duration = 0.2) => tl.fromTo(sel, { opacity: 0 }, { opacity: 1, duration, ease: "none" }, at);
const ring = (id, [x, y], at) => {
  tl.set("#" + id + "-ring", { x, y }, 0);
  tl.fromTo("#" + id + "-ring", { scale: 0.2, opacity: 0.9 }, { scale: 1.25, opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }, at);
};
/** The pointer comes in, presses at the time "at" and leaves the picture as the app answers. */
const click = (id, [x, y], at) => {
  const tip = { x: x - 18, y: y - 9 };
  tl.fromTo("#" + id + "-cur", { x: W * 0.86, y: H + 100, scale: 1, opacity: 1 }, { ...tip, duration: 0.75, ease: "power3.out" }, at - 0.85);
  tl.to("#" + id + "-cur", { scale: 0.82, duration: 0.08, ease: "power2.in", transformOrigin: "20% 10%" }, at - 0.08);
  tl.to("#" + id + "-cur", { scale: 1, duration: 0.14, ease: "power2.out" }, at);
  tl.to("#" + id + "-cur", { opacity: 0, duration: 0.2 }, at + 0.3);
  ring(id, [x, y], at);
};

// The question, and what colleagues say
[0.7, 1.4, 2.2, 3.2].forEach((at, i) => tl.fromTo("#hook-r" + i, { y: 40, scale: 0.9, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.3, ease: "back.out(1.6)", transformOrigin: "0% 100%" }, at));

// Drawn step by step
enter("draw", ${AT.draw[0]}); start("draw", "draw0");
show("#draw-s1", 6.0); move("draw", "draw0", "draw1", 5.8);
show("#draw-s2", 7.1); move("draw", "draw1", "draw2", 6.9);
show("#draw-s3", 8.2); move("draw", "draw2", "draw3", 8.0);

// What stands in a step
enter("step", ${AT.step[0]}); start("step", "step0");
click("step", P.step, 11.5); show("#step-s1", 11.55, 0.15); move("step", "step0", "step1", 12.1, 0.7);

// On the phone
enter("phone", ${AT.phone[0]});
tl.fromTo("#phone-box", { y: 140 }, { y: 0, duration: 0.6, ease: "power3.out" }, 15.6);
ring("phone", ${j(phoneAt)}, 16.8); show("#phone-s1", 16.9, 0.2);

// The assistant's suggestion
enter("ai", ${AT.ai[0]}); start("ai", "ai0");
move("ai", "ai0", "ai1", 20.1); click("ai", P.ai, 21.4); show("#ai-s1", 21.5, 0.15); move("ai", "ai1", "ai2", 21.9);

// Approved
enter("approve", ${AT.approve[0]}); start("approve", "ok0");
click("approve", P.approve, 24.9); show("#approve-s1", 25.0, 0.15); move("approve", "ok0", "ok1", 25.3);

// Who made it
enter("end", ${AT.end[0]});
tl.fromTo("#end-logo", { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "power3.inOut" }, 27.3);
tl.fromTo("#end-line", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, 27.9);
tl.fromTo("#end-url", { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(1.7)" }, 28.3);

window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
</script>
</body>
</html>
`;
}
