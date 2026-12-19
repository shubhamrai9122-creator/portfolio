// Solar-system hero, 3D skill orbits and the milestones constellation.
// Uses PRS, PROJECTS, esc and observe from the main script in index.html.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const MONO = "'JetBrains Mono', ui-monospace, Menlo, monospace";
  const SERIF = "'Instrument Serif', Georgia, serif";

  // ---------- colour helpers ----------
  const rgb = h => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map(c => c + c).join(""); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgba = (h, a) => `rgba(${rgb(h).join(",")},${a})`;
  const shade = (h, k) => { const t = k > 0 ? 255 : 0, a = Math.abs(k); return `rgb(${rgb(h).map(v => Math.round(v + (t - v) * a)).join(",")})`; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let theme = {};
  const readTheme = () => {
    const s = getComputedStyle(root), v = n => s.getPropertyValue(n).trim();
    theme = { light: root.dataset.theme === "light", text: v("--text"), muted: v("--muted"), gold: v("--gold"), bg: v("--bg") };
  };
  readTheme();
  const redraws = [];
  new MutationObserver(() => { readTheme(); redraws.forEach(f => f()); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  const prUrl = n => (PRS.find(p => p.num === n) || {}).url || "https://github.com/pulls?q=author%3Ashubhamrai9122-creator+is%3Amerged";
  const proj = t => { const p = PROJECTS.find(p => p.title === t); return p ? (p.live || p.github) : null; };

  // Run a canvas animation only while it is on screen and the tab is visible.
  function animator(el, frame) {
    let on = true, queued = false, last = 0;
    const tick = now => {
      queued = false;
      if (!on || document.hidden) { last = 0; return; }
      const dt = last ? Math.min(50, now - last) : 16; last = now;
      frame(dt, now);
      if (!still) go();
    };
    const go = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) go(); }).observe(el);
    document.addEventListener("visibilitychange", go);
    return go;
  }
  function fitCanvas(cv, w, h) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const x = cv.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return x;
  }
  const sphere = (x, X, Y, s, c, lx, ly) => {
    const g = x.createRadialGradient(X + lx * s * .45, Y + ly * s * .45, s * .08, X, Y, s * 1.05);
    g.addColorStop(0, shade(c, .55)); g.addColorStop(.45, c); g.addColorStop(1, shade(c, -.62));
    x.fillStyle = g; x.beginPath(); x.arc(X, Y, s, 0, 6.2832); x.fill();
  };

  // =====================================================================
  // 1. Solar-system hero: every planet is a section of the page.
  // =====================================================================
  (function solar() {
    const cv = document.getElementById("solar"), anchor = document.getElementById("solar-anchor");
    if (!cv || !anchor) return;
    const hero = cv.closest(".hero");
    const P = [
      { id: "about", name: "Profile", note: "Who I am", c: "#a9b8d6", s: 5 },
      { id: "journey", name: "Journey", note: "The path so far", c: "#e9a46c", s: 6 },
      { id: "open-source", name: "Open source", note: PRS.length + " merged PRs", c: "#74c7a5", s: 8.5, moon: true },
      { id: "projects", name: "Projects", note: "Things I've built", c: "#d9b46a", s: 9.5, ring: true },
      { id: "coding", name: "Coding", note: "LeetCode · CF · CodeChef", c: "#e47c68", s: 7.5 },
      { id: "achievements", name: "Milestones", note: "Contests & wins", c: "#b6a1f2", s: 6.5 },
      { id: "leadership", name: "Leadership", note: "Kaizen Tech", c: "#6fb0e6", s: 5.5 },
      { id: "skills", name: "Skills", note: "Every tool, in orbit", c: "#8fd3d6", s: 8.5, ring: true },
      { id: "contact", name: "Contact", note: "Send a signal", c: "#f2cf8f", s: 6 },
    ];
    const n = P.length;
    P.forEach((p, i) => { p.f = .2 + .8 * i / (n - 1); p.a = i * 2.4 + .9; p.w = .00019 / Math.pow(p.f / .2, 1.05); });
    let x, w = 0, h = 0, cx = 0, cy = 0, R = 100, k = 1, tilt = .34, hover = null, speed = 1, px = 0, py = 0, tx = 0, ty = 0;
    const rot = -.13;

    function size() {
      const r = hero.getBoundingClientRect(), a = anchor.getBoundingClientRect();
      w = r.width; h = r.height; x = fitCanvas(cv, w, h);
      cx = a.left - r.left + a.width / 2; cy = a.top - r.top + a.height / 2;
      R = Math.max(80, Math.min(a.width / 2 - 14, a.height * 1.25));
      tilt = w < 700 ? .42 : .37;
      k = clamp(R / 300, .62, 1.15) * 1.45;
    }
    function place(p) {
      const r = p.f * R, ex = Math.cos(p.a) * r, ey = Math.sin(p.a) * r * tilt;
      p.X = cx + px + ex * Math.cos(rot) - ey * Math.sin(rot);
      p.Y = cy + py + ex * Math.sin(rot) + ey * Math.cos(rot);
      p.d = Math.sin(p.a);
    }
    function sun(sx, sy, now) {
      const s = Math.max(13, R * .07) * (1 + .025 * Math.sin(now / 700));
      let g = x.createRadialGradient(sx, sy, 0, sx, sy, s * 3.4);
      g.addColorStop(0, "rgba(255,236,190,.9)"); g.addColorStop(.3, theme.light ? "rgba(240,170,70,.4)" : "rgba(255,196,110,.33)"); g.addColorStop(1, "rgba(255,170,80,0)");
      x.fillStyle = g; x.beginPath(); x.arc(sx, sy, s * 3.4, 0, 6.2832); x.fill();
      g = x.createRadialGradient(sx - s * .3, sy - s * .3, s * .1, sx, sy, s);
      g.addColorStop(0, "#fffaf0"); g.addColorStop(.55, "#ffd98a"); g.addColorStop(1, "#f0a640");
      x.fillStyle = g; x.beginPath(); x.arc(sx, sy, s, 0, 6.2832); x.fill();
    }
    function ring(p, s, a0, a1) {
      x.beginPath(); x.ellipse(p.X, p.Y, s * 2.1, s * .6, -.32, a0, a1);
      x.strokeStyle = rgba(p.c, .8); x.lineWidth = 1.6; x.stroke();
    }
    function planet(p, now) {
      const s = p.s * k * (.86 + .2 * (p.d + 1) / 2); p.size = s;
      x.globalAlpha = .62 + .38 * (p.d + 1) / 2;
      const dx = cx + px - p.X, dy = cy + py - p.Y, dl = Math.hypot(dx, dy) || 1;
      if (p === hover) {
        const g = x.createRadialGradient(p.X, p.Y, s, p.X, p.Y, s * 4);
        g.addColorStop(0, rgba(p.c, .35)); g.addColorStop(1, rgba(p.c, 0));
        x.fillStyle = g; x.beginPath(); x.arc(p.X, p.Y, s * 4, 0, 6.2832); x.fill();
      }
      if (p.ring) ring(p, s, Math.PI, 2 * Math.PI);
      sphere(x, p.X, p.Y, s, p.c, dx / dl, dy / dl);
      if (p.ring) ring(p, s, 0, Math.PI);
      if (p.moon) {
        const m = now * .0016, mx = p.X + Math.cos(m) * s * 2, my = p.Y + Math.sin(m) * s * .7;
        x.fillStyle = theme.light ? "#8a8b98" : "#c9cad6"; x.beginPath(); x.arc(mx, my, Math.max(1.6, s * .26), 0, 6.2832); x.fill();
      }
      if (p === hover) { x.strokeStyle = rgba(theme.gold, .95); x.lineWidth = 1.2; x.beginPath(); x.arc(p.X, p.Y, s + 6, 0, 6.2832); x.stroke(); }
      x.globalAlpha = 1;
    }
    function label(p) {
      const on = p === hover, t = p.name.toUpperCase();
      x.textAlign = "center"; x.textBaseline = "top";
      x.font = `500 ${on ? 10.5 : 9.5}px ${MONO}`; x.letterSpacing = "2px";
      x.globalAlpha = on ? 1 : .55 + .45 * (p.d + 1) / 2;
      x.fillStyle = on ? theme.text : theme.muted;
      p.ly = p.Y + p.size + (p.ring ? 10 : 7);
      x.fillText(t, p.X, p.ly); p.lw = x.measureText(t).width;
      if (on) { x.font = `400 10px ${MONO}`; x.letterSpacing = "1px"; x.fillStyle = theme.gold; x.fillText(p.note + " →", p.X, p.ly + 15); }
      x.globalAlpha = 1; x.letterSpacing = "0px";
    }
    function draw(now = performance.now()) {
      if (!x) return;
      x.clearRect(0, 0, w, h);
      const sx = cx + px, sy = cy + py;
      const g = x.createRadialGradient(sx, sy, 0, sx, sy, R * .8);
      g.addColorStop(0, theme.light ? "rgba(240,170,60,.22)" : "rgba(255,196,110,.2)"); g.addColorStop(.4, "rgba(255,180,90,.05)"); g.addColorStop(1, "rgba(255,180,90,0)");
      x.fillStyle = g; x.fillRect(sx - R, sy - R, 2 * R, 2 * R);
      for (const p of P) {
        x.beginPath(); x.ellipse(sx, sy, p.f * R, p.f * R * tilt, rot, 0, 6.2832);
        x.strokeStyle = p === hover ? rgba(theme.gold, .75) : rgba(theme.text, theme.light ? .17 : .11);
        x.lineWidth = p === hover ? 1.3 : 1; x.stroke();
      }
      P.forEach(place);
      const order = [...P].sort((a, b) => a.d - b.d);
      order.forEach(p => { if (p.d < 0) planet(p, now); });
      sun(sx, sy, now);
      order.forEach(p => { if (p.d >= 0) planet(p, now); });
      order.forEach(label);
    }
    function hit(cx0, cy0, slop) {
      const r = cv.getBoundingClientRect(), mx = cx0 - r.left, my = cy0 - r.top;
      let best = null, bd = Infinity;
      for (const p of P) {
        const dd = Math.hypot(mx - p.X, my - p.Y);
        const inLabel = p.lw && Math.abs(mx - p.X) < p.lw / 2 + 4 && my > p.ly - 3 && my < p.ly + 15;
        if ((dd < p.size + slop || inLabel) && dd + (p.d < 0 ? 20 : 0) < bd) { best = p; bd = dd; }
      }
      return best;
    }
    const kick = animator(hero, (dt, now) => {
      speed += ((hover ? .06 : 1) - speed) * .08;
      P.forEach(p => p.a += p.w * dt * speed);
      px += (tx - px) * .05; py += (ty - py) * .05;
      draw(now);
    });
    const refresh = () => still ? draw() : kick();
    redraws.push(refresh);
    hero.addEventListener("pointermove", e => {
      if (e.pointerType === "mouse" && !still) { tx = (e.clientX / innerWidth - .5) * -16; ty = (e.clientY / innerHeight - .5) * -10; }
      if (e.pointerType !== "mouse") return;
      const p = e.target.closest("a, button") ? null : hit(e.clientX, e.clientY, 8);
      if (p !== hover) { hover = p; hero.classList.toggle("on-planet", !!p); refresh(); }
    });
    hero.addEventListener("pointerleave", () => { hover = null; hero.classList.remove("on-planet"); refresh(); });
    hero.addEventListener("click", e => {
      if (e.target.closest("a, button") || getSelection().toString()) return;
      const p = hit(e.clientX, e.clientY, 18);
      if (p) document.getElementById(p.id)?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    });
    new ResizeObserver(() => { size(); draw(); kick(); }).observe(hero);
    size(); draw(); kick();
  })();

  // =====================================================================
  // 2. Skills: five tilted orbits in 3D, one per kind of tool.
  // =====================================================================
  (function skills() {
    const cv = document.getElementById("sk-canvas");
    if (!cv) return;
    const box = cv.parentElement;
    const CATS = [
      { name: "Languages", c: "#e9a46c", r: .4, inc: .38, node: .2, d: "What I write code in, from contest C++ to Go fixes in cloud-native projects." },
      { name: "Frontend", c: "#74c7a5", r: .56, inc: -.52, node: 1.3, d: "Interfaces, from hand-written HTML and CSS to React and three.js scenes." },
      { name: "Backend & data", c: "#6fb0e6", r: .72, inc: .66, node: 2.4, d: "APIs, auth and data models behind my full-stack apps." },
      { name: "AI & RAG", c: "#b6a1f2", r: .87, inc: -.28, node: .6, d: "LLM apps that answer from real documents and say “not found” instead of guessing." },
      { name: "Core & tools", c: "#d9b46a", r: 1, inc: .5, node: 3.5, d: "The habits and tools underneath everything else." },
    ];
    const S = [
      [0, "C++", "My contest language, and the language of several merged systems fixes.", [["433 LeetCode problems solved in C++"], ["ICPC Kanpur Regional 2026, Team HariAnanta"], ["ArduPilot: keep the sign of small NMEA GPS values (#34901)", prUrl(34901)], ["ArduPilot: zero-initialise ESP32 RMT config (#34685)", prUrl(34685)], ["WasmEdge: keep out-of-bounds traps on atomic RMW in LLVM (#5543)", prUrl(5543)]]],
      [0, "Go", "Backend and CLI fixes in CNCF projects.", [["Headlamp backend: read OIDC client ID and secret from files (#7869)", prUrl(7869)], ["OpenTelemetry: aggregate shutdown errors across providers (#1468)", prUrl(1468)], ["OpenTelemetry Collector: pass context to Azure Data Explorer ingestion (#51903)", prUrl(51903)], ["Tekton CLI: describe --last picks the newest CustomRun (#3353)", prUrl(3353)]]],
      [0, "TypeScript", "Typed React frontends.", [["Dayleaf: React 19 and TypeScript", proj("Dayleaf")], ["Headlamp frontend: open links in the resource's cluster (#8090)", prUrl(8090)]]],
      [0, "JavaScript", "Node.js services, browser apps and open-source fixes.", [["Node-RED: support node:-prefixed core modules (#5993)", prUrl(5993)], ["Sugar Labs Music Blocks: tuner, bebop scales and pitch fixes", "#open-source"], ["AI Viva Agent", proj("AI Viva Agent")], ["This portfolio, written by hand", null]]],
      [0, "Python", "RAG pipelines, evaluation and tooling.", [["HR Policy RAG Assistant", proj("HR Policy RAG Assistant")], ["RAG over a Scanned PDF", proj("RAG over a Scanned PDF")], ["History Catalogue Bot", proj("History Catalogue Bot")], ["ScanCode Toolkit: handle a broken results cache (#5350)", prUrl(5350)]]],
      [0, "Java", "Object-oriented programming and JVM tooling.", [["Jenkins plugin modernizer: update JDK versions in Jenkinsfiles (#1954)", prUrl(1954)]]],
      [1, "React.js", "Component-driven single-page apps.", [["Dayleaf", proj("Dayleaf")], ["ShopKart", proj("ShopKart")], ["Course Enrollment", proj("Course Enrollment")], ["Library Book Manager", proj("Library Book Manager")]]],
      [1, "HTML & CSS", "Responsive layouts and motion without a framework.", [["This portfolio: one hand-written page", null], ["Dayleaf's interface", proj("Dayleaf")]]],
      [1, "three.js", "Interactive 3D scenes in the browser.", [["Dayleaf: a brass thali that fills as meals are logged, a breathing orb and 3D week bars", proj("Dayleaf")]]],
      [1, "Tailwind CSS", "Utility-first styling.", [["Athenaeum Library System", proj("Athenaeum Library System")]]],
      [1, "Vite", "Fast builds for React apps.", [["Dayleaf", proj("Dayleaf")], ["Library Book Manager", proj("Library Book Manager")]]],
      [2, "Node.js", "Server-side JavaScript.", [["AI Viva Agent", proj("AI Viva Agent")], ["Course Enrollment", proj("Course Enrollment")], ["Athenaeum Library System", proj("Athenaeum Library System")], ["Node-RED: use the plugin file for load-error lines (#6040)", prUrl(6040)]]],
      [2, "Express.js", "REST APIs with auth and business rules.", [["AI Viva Agent", proj("AI Viva Agent")], ["Course Enrollment: seat allocation without overbooking", proj("Course Enrollment")], ["Athenaeum Library System", proj("Athenaeum Library System")]]],
      [2, "MongoDB", "Document data for full-stack apps.", [["Dayleaf: members, sessions and rate limits", proj("Dayleaf")], ["Course Enrollment", proj("Course Enrollment")], ["Athenaeum Library System", proj("Athenaeum Library System")]]],
      [2, "REST APIs", "Designing and consuming HTTP APIs.", [["Dayleaf: journal and coach functions on Vercel", proj("Dayleaf")], ["ShopKart", proj("ShopKart")], ["This site's coding-stats function", "#coding"]]],
      [2, "JWT", "Token-based sign-in and roles.", [["Course Enrollment", proj("Course Enrollment")]]],
      [2, "Mongoose", "Schemas and validation for MongoDB in Node.js.", []],
      [3, "Gemini", "Google's models for grounded answers.", [["Dayleaf: Mira, the coach that answers from your journal", proj("Dayleaf")], ["HR Policy RAG Assistant", proj("HR Policy RAG Assistant")], ["History Catalogue Bot", proj("History Catalogue Bot")]]],
      [3, "Claude API", "Anthropic's models for spoken evaluation.", [["AI Viva Agent: adaptive questions and rubric scoring", proj("AI Viva Agent")]]],
      [3, "ChromaDB", "Vector search over my own documents.", [["HR Policy RAG Assistant", proj("HR Policy RAG Assistant")], ["RAG over a Scanned PDF", proj("RAG over a Scanned PDF")], ["History Catalogue Bot", proj("History Catalogue Bot")]]],
      [3, "BM25", "Keyword retrieval, fused with vectors.", [["HR Policy RAG Assistant: hybrid BM25 + vector retrieval", proj("HR Policy RAG Assistant")], ["RAG over a Scanned PDF", proj("RAG over a Scanned PDF")]]],
      [3, "LangChain", "Retrieval pipelines.", [["History Catalogue Bot", proj("History Catalogue Bot")]]],
      [3, "OCR", "Turning scans and images into searchable text.", [["RAG over a Scanned PDF: Tesseract OCR", proj("RAG over a Scanned PDF")], ["AI Viva Agent: Tesseract.js", proj("AI Viva Agent")]]],
      [4, "DSA", "Data structures and algorithms, practised every week.", [["Hundreds of problems across LeetCode, Codeforces and CodeChef", "#coding"], ["ICPC Kanpur Regional 2026", "#achievements"]]],
      [4, "Git & GitHub", "Reading history, rebasing and reviewing in public.", [[PRS.length + " merged pull requests across 19 organizations", "#open-source"]]],
      [4, "OOP", "Object-oriented design.", [["B.Tech coursework", null]]],
      [4, "Vercel", "Deploying full-stack apps.", [["Dayleaf", proj("Dayleaf")], ["This portfolio", null]]],
      [4, "VS Code", "My everyday editor.", []],
    ].map(([cat, n, d, used]) => ({ cat, n, d, used }));
    CATS.forEach((c, i) => {
      const mine = S.filter(s => s.cat === i);
      mine.forEach((s, j) => { s.t = (6.2832 / mine.length) * j + i * .7; });
      c.count = mine.length; c.w = .00013 * Math.pow(.4 / c.r, 1.2);
    });

    const chips = document.getElementById("sk-filters"), list = document.getElementById("sk-list"), detail = document.getElementById("sk-detail");
    let x, w = 0, h = 0, cx = 0, cy = 0, R = 100, yaw = .5, pitch = .8, vyaw = 0, filter = -1, hover = null, pinned = null, drag = null, speed = 1;
    const F = 3.4;

    function size() { w = box.clientWidth; h = box.clientHeight; x = fitCanvas(cv, w, h); cx = w / 2; cy = h / 2; R = Math.min(w * .45, h * .46); }
    function project(c, t, out) {
      let X = c.r * Math.cos(t), Z = c.r * Math.sin(t), Y = -Z * Math.sin(c.inc); Z = Z * Math.cos(c.inc);
      const a = c.node + yaw, ca = Math.cos(a), sa = Math.sin(a);
      [X, Z] = [X * ca + Z * sa, -X * sa + Z * ca];
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      [Y, Z] = [Y * cp - Z * sp, Y * sp + Z * cp];
      const s = F / (F - Z);
      out.X = cx + X * R * s; out.Y = cy - Y * R * s; out.Z = Z; out.s = s;
      return out;
    }
    const dim = i => filter >= 0 && filter !== i;
    function pill(b, on) {
      const t = b.n, fs = on ? 11.5 : 10.5;
      x.font = `500 ${fs}px ${MONO}`;
      const tw = x.measureText(t).width, pw = tw + 16, ph = fs + 11, bx = clamp(b.X - pw / 2, 4, w - pw - 4), by = Math.min(b.Y + 9 * b.s, h - ph - 4);
      x.beginPath(); x.roundRect(bx, by, pw, ph, ph / 2);
      x.fillStyle = rgba(theme.bg, theme.light ? .86 : .74); x.fill();
      x.strokeStyle = on ? rgba(theme.gold, .95) : rgba(CATS[b.cat].c, .5); x.lineWidth = 1; x.stroke();
      x.fillStyle = theme.text; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(t, bx + pw / 2, by + ph / 2 + .5);
      b.box = [bx, by, pw, ph];
    }
    function draw() {
      if (!x) return;
      x.clearRect(0, 0, w, h);
      // core
      let g = x.createRadialGradient(cx, cy, 0, cx, cy, R * .3);
      g.addColorStop(0, rgba(theme.gold, .35)); g.addColorStop(1, rgba(theme.gold, 0));
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R * .3, 0, 6.2832); x.fill();
      x.fillStyle = theme.gold; x.font = `italic ${Math.round(R * .12)}px ${SERIF}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("SK", cx, cy);
      // orbit paths, faded by depth
      const pt = {};
      CATS.forEach((c, i) => {
        const col = dim(i) ? theme.text : c.c, base = dim(i) ? .05 : (filter === i ? .75 : .38);
        let prev = null;
        for (let j = 0; j <= 96; j++) {
          project(c, j / 96 * 6.2832, pt);
          if (prev) { x.strokeStyle = rgba(col, base * (.35 + .65 * (pt.Z + 1) / 2)); x.lineWidth = filter === i ? 1.6 : 1; x.beginPath(); x.moveTo(prev[0], prev[1]); x.lineTo(pt.X, pt.Y); x.stroke(); }
          prev = [pt.X, pt.Y];
        }
      });
      // bodies, far to near
      S.forEach(b => project(CATS[b.cat], b.t, b));
      const shown = hover || pinned;
      [...S].sort((a, b) => a.Z - b.Z).forEach(b => {
        const c = CATS[b.cat].c, off = dim(b.cat), on = b === shown;
        x.globalAlpha = off ? .16 : .5 + .5 * (b.Z + 1) / 2;
        const s = (on ? 8.5 : 6) * b.s * (R / 260 > 1 ? 1.1 : .95);
        if (on) { g = x.createRadialGradient(b.X, b.Y, s, b.X, b.Y, s * 4); g.addColorStop(0, rgba(c, .45)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.beginPath(); x.arc(b.X, b.Y, s * 4, 0, 6.2832); x.fill(); }
        sphere(x, b.X, b.Y, s, c, (cx - b.X) / R, (cy - b.Y) / R);
        if (!off && (on || filter >= 0 || b.Z > (w < 560 ? .35 : -.12))) pill(b, on); else b.box = null;
        x.globalAlpha = 1;
      });
    }
    function hit(e) {
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = null, bz = -Infinity;
      for (const b of S) {
        if (dim(b.cat)) continue;
        const near = Math.hypot(mx - b.X, my - b.Y) < 14 * b.s;
        const inBox = b.box && mx >= b.box[0] && mx <= b.box[0] + b.box[2] && my >= b.box[1] && my <= b.box[1] + b.box[3];
        if ((near || inBox) && b.Z > bz) { best = b; bz = b.Z; }
      }
      return best;
    }
    const usedHtml = u => u.length ? `<h5>Where I've used it</h5><ul>${u.map(([t, href]) => `<li>${href ? `<a href="${esc(href)}"${href.startsWith("#") ? "" : ' target="_blank" rel="noopener"'}>${esc(t)}${href.startsWith("#") ? " ↓" : " ↗"}</a>` : esc(t)}</li>`).join("")}</ul>` : `<p class="muted">Part of my everyday toolkit.</p>`;
    function inspect() {
      const b = hover || pinned;
      if (b) {
        const c = CATS[b.cat];
        detail.innerHTML = `<h3><i style="background:${c.c}"></i>${esc(b.n)}</h3><div class="cat">${esc(c.name)} orbit</div><p>${esc(b.d)}</p>${usedHtml(b.used)}`;
      } else if (filter >= 0) {
        const c = CATS[filter];
        detail.innerHTML = `<h3><i style="background:${c.c}"></i>${esc(c.name)}</h3><div class="cat">${c.count} bodies in this orbit</div><p>${esc(c.d)}</p><p class="muted">Pick a body to see where I've used it.</p>`;
      } else {
        detail.innerHTML = `<p class="muted">Hover or tap a body, or pick one from the list below, to see where I've used it.</p>`;
      }
      list.querySelectorAll("button").forEach(btn => btn.setAttribute("aria-pressed", String(S[btn.dataset.i] === pinned)));
    }
    function renderList() {
      list.innerHTML = S.map((b, i) => ({ b, i })).filter(({ b }) => filter < 0 || b.cat === filter)
        .map(({ b, i }) => `<button type="button" data-i="${i}" aria-pressed="false"><i style="background:${CATS[b.cat].c}"></i>${esc(b.n)}</button>`).join("");
      inspect();
    }
    chips.innerHTML = `<button type="button" data-f="-1" aria-pressed="true">All orbits</button>` +
      CATS.map((c, i) => `<button type="button" data-f="${i}" aria-pressed="false"><i style="background:${c.c}"></i>${esc(c.name)} · ${c.count}</button>`).join("");
    chips.addEventListener("click", e => {
      const btn = e.target.closest("button"); if (!btn) return;
      filter = +btn.dataset.f; pinned = null;
      chips.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      renderList(); refresh();
    });
    list.addEventListener("click", e => { const btn = e.target.closest("button"); if (!btn) return; const b = S[btn.dataset.i]; pinned = pinned === b ? null : b; inspect(); refresh(); });
    const enter = e => { const btn = e.target.closest?.("button"); if (btn) { hover = S[btn.dataset.i]; inspect(); refresh(); } };
    const leave = () => { hover = null; inspect(); refresh(); };
    list.addEventListener("mouseover", enter); list.addEventListener("focusin", enter);
    list.addEventListener("mouseleave", leave); list.addEventListener("focusout", leave);

    cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); vyaw = 0; });
    cv.addEventListener("pointermove", e => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
        yaw += dx * .007; vyaw = dx * .007; pitch = clamp(pitch + dy * .004, .15, 1.35);
        box.classList.add("grabbing"); refresh(); return;
      }
      if (e.pointerType !== "mouse") return;
      const b = hit(e);
      if (b !== hover) { hover = b; box.classList.toggle("pointing", !!b); inspect(); refresh(); }
    });
    cv.addEventListener("pointerup", e => {
      if (drag && drag.moved < 6) { const b = hit(e); pinned = b && b === pinned ? null : b; inspect(); refresh(); }
      drag = null; box.classList.remove("grabbing");
    });
    cv.addEventListener("pointercancel", () => { drag = null; box.classList.remove("grabbing"); });
    cv.addEventListener("pointerleave", () => { if (!drag && hover) { hover = null; box.classList.remove("pointing"); inspect(); refresh(); } });

    const kick = animator(box, dt => {
      speed += ((hover || pinned ? .12 : 1) - speed) * .08;
      if (!drag) { yaw += vyaw + .00005 * dt * speed; vyaw *= .93; }
      CATS.forEach((c, i) => S.forEach(b => { if (b.cat === i) b.t += c.w * dt * speed; }));
      draw();
    });
    const refresh = () => still ? draw() : kick();
    redraws.push(refresh);
    new ResizeObserver(() => { size(); draw(); kick(); }).observe(box);
    size(); renderList(); draw(); kick();
  })();

  // =====================================================================
  // 3. Milestones constellation: brighter stars are bigger results.
  // =====================================================================
  (function constellation() {
    const svg = document.getElementById("ms-sky"), grid = document.getElementById("ms-grid");
    if (!svg || !grid) return;
    const M = [
      { x: 110, y: 175, m: 3, cat: "Competitive programming", t: "ICPC Regionalist 2026", d: "Qualified for the ICPC Kanpur Regional with Team HariAnanta.", lp: "b" },
      { x: 255, y: 85, m: 2, cat: "Problem solving", t: '<span data-live="total">858</span> problems solved', d: "On LeetCode, Codeforces and CodeChef, mostly in C++.", href: "#coding", lp: "t", label: "Problems solved" },
      { x: 300, y: 290, m: 2, cat: "Competitive programming", t: "CodeChef 2★", d: 'Highest rating <span data-live="cc-high">1423</span> across <span data-live="cc-contests">32</span> rated contests.', href: "https://www.codechef.com/users/pure_frost_82", lp: "b" },
      { x: 470, y: 185, m: 3, cat: "Open source", t: PRS.length + " merged pull requests", d: "Across 19 organizations, from Kubernetes Headlamp to WasmEdge's LLVM backend.", href: "#open-source", lp: "t" },
      { x: 625, y: 80, m: 2, cat: "Open source", t: "+2,559 lines in Headlamp", d: "Kubernetes SIG UI: read the OIDC client ID and secret from files (#7869).", href: prUrl(7869), lp: "t" },
      { x: 645, y: 300, m: 1, cat: "Open source", t: "First merged PRs", d: "9 Oct 2026: BeagleBoard, ArduPilot and freeCodeCamp merged my first fixes on the same day.", lp: "b" },
      { x: 800, y: 215, m: 2, cat: "Club", t: "War of Clubs win", d: "Inter-college win with Kaizen Tech Coding Club.", href: "#leadership", lp: "b" },
      { x: 905, y: 105, m: 1, cat: "Project", t: "Dayleaf shipped", d: "An AI wellness journal with a Gemini coach in English and Hindi, and three.js scenes.", href: proj("Dayleaf"), lp: "t" },
    ];
    const E = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [5, 6], [4, 6], [6, 7]];
    const NS = "http://www.w3.org/2000/svg";
    let dust = "";
    for (let i = 0; i < 90; i++) { const r = Math.random(); dust += `<circle cx="${(Math.random() * 1000).toFixed(1)}" cy="${(Math.random() * 380).toFixed(1)}" r="${(r * r * 1.3 + .3).toFixed(2)}" class="dust" style="animation-delay:${(Math.random() * 5).toFixed(2)}s"/>`; }
    const plain = s => s.replace(/<[^>]+>/g, "");
    svg.innerHTML = `<g aria-hidden="true">${dust}</g>` +
      E.map(([a, b]) => `<line class="ms-line" data-a="${a}" data-b="${b}" x1="${M[a].x}" y1="${M[a].y}" x2="${M[b].x}" y2="${M[b].y}"/>`).join("") +
      M.map((s, i) => `<g class="ms-star m${s.m}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(plain(s.t))}: ${esc(plain(s.d))}">
        <circle class="halo" cx="${s.x}" cy="${s.y}" r="${8 + s.m * 7}"/><circle class="core" cx="${s.x}" cy="${s.y}" r="${2 + s.m * 1.4}" style="animation-delay:${(i * .7).toFixed(1)}s"/>
        <text x="${s.x}" y="${s.lp === "t" ? s.y - 18 - s.m * 3 : s.y + 26 + s.m * 3}" text-anchor="middle">${esc(s.label || plain(s.t))}</text></g>`).join("");
    grid.innerHTML = M.map((s, i) => `<article class="glass ms-card m${s.m} reveal" data-i="${i}">
      <div class="top"><span>${String(i + 1).padStart(2, "0")}</span><span>${esc(s.cat)}</span></div>
      <h3>${s.t}</h3><p>${s.d}</p>${s.href ? `<a href="${esc(s.href)}"${s.href.startsWith("#") ? "" : ' target="_blank" rel="noopener"'}>${s.href.startsWith("#") ? "See it ↓" : "Proof ↗"}</a>` : ""}</article>`).join("");
    if (typeof observe === "function") observe(grid.querySelectorAll(".reveal"));
    const light = i => {
      svg.querySelectorAll(".ms-star").forEach(g => g.classList.toggle("on", +g.dataset.i === i));
      svg.querySelectorAll(".ms-line").forEach(l => l.classList.toggle("on", +l.dataset.a === i || +l.dataset.b === i));
      grid.querySelectorAll(".ms-card").forEach(c => c.classList.toggle("on", +c.dataset.i === i));
    };
    const pick = e => { const el = e.target.closest?.("[data-i]"); light(el ? +el.dataset.i : -1); };
    [svg, grid].forEach(el => { el.addEventListener("mouseover", pick); el.addEventListener("focusin", pick); el.addEventListener("mouseleave", () => light(-1)); el.addEventListener("focusout", () => light(-1)); });
    const open = e => {
      const g = e.target.closest?.(".ms-star"); if (!g) return;
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      const card = grid.querySelector(`[data-i="${g.dataset.i}"]`);
      card.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" });
      card.classList.remove("ping"); void card.offsetWidth; card.classList.add("ping");
    };
    svg.addEventListener("click", open); svg.addEventListener("keydown", open);
  })();
})();
