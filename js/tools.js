/* =========================================================
   수업 도구 (모든 페이지 오른쪽 아래 🛠 버튼)
   - 🔍 확대 (ZoomIt처럼): 마우스가 있는 곳을 크게. 휠로 배율 조절.
   - ✏️ 판서: 화면 위에 펜·형광펜으로 표시. (확대 중에도 가능)
   - 📸 캡처 (PicPick처럼): 화면을 찍어서 자르기·표시 → 복사하거나 저장.
   단축키: Alt+1 확대 · Alt+2 판서 · Alt+3 캡처 · Esc 끝내기
   캡처한 그림은 이 컴퓨터 안에서만 다루며 어디에도 올라가지 않습니다.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- 페이지 내용을 한 상자로 묶기 (확대할 때 도구는 그대로 두려고) ---------- */
  const root = document.createElement("div");
  root.id = "zoom-root";
  [...document.body.childNodes].forEach(n => {
    if (n.nodeType === 1 && n.tagName === "SCRIPT") return;
    root.appendChild(n);
  });
  document.body.prepend(root);

  const COLORS = [
    { name: "빨강", value: "#e53935" },
    { name: "파랑", value: "#1e63d6" },
    { name: "초록", value: "#2e8b57" },
    { name: "검정", value: "#222222" },
    { name: "흰색", value: "#ffffff" }
  ];

  /* ---------- 도구 상자 ---------- */
  const dock = document.createElement("div");
  dock.className = "tl-dock";
  dock.innerHTML = `
    <div class="tl-menu" id="tl-menu" hidden>
      <button type="button" data-tool="zoom" title="확대 (Alt+1)">🔍<span>확대</span></button>
      <button type="button" data-tool="draw" title="판서 (Alt+2)">✏️<span>판서</span></button>
      <button type="button" data-tool="capture" title="캡처 (Alt+3)">📸<span>캡처</span></button>
    </div>
    <button type="button" class="tl-main" id="tl-main" aria-expanded="false" aria-controls="tl-menu" title="수업 도구">🛠<span>수업 도구</span></button>`;
  document.body.appendChild(dock);
  const menu = dock.querySelector("#tl-menu");
  const mainBtn = dock.querySelector("#tl-main");
  mainBtn.addEventListener("click", () => {
    menu.hidden = !menu.hidden;
    mainBtn.setAttribute("aria-expanded", String(!menu.hidden));
  });
  dock.querySelectorAll("[data-tool]").forEach(b => b.addEventListener("click", () => {
    const t = b.dataset.tool;
    if (t === "zoom") toggleZoom();
    if (t === "draw") toggleDraw();
    if (t === "capture") startCapture();
  }));
  function markActive() {
    dock.querySelector('[data-tool="zoom"]').classList.toggle("on", zoom.on);
    dock.querySelector('[data-tool="draw"]').classList.toggle("on", draw.on);
  }

  /* 알림 한 줄 */
  const toast = document.createElement("div");
  toast.className = "tl-toast";
  toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  let toastTimer;
  function say(msg, ms = 2600) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), ms);
  }

  /* =========================================================
     1) 확대
     ========================================================= */
  const zoom = { on: false, scale: 2, x: 0, y: 0 };
  function applyZoom() {
    if (!zoom.on) return;
    root.style.transformOrigin = `${window.scrollX + zoom.x}px ${window.scrollY + zoom.y}px`;
    root.style.transform = `scale(${zoom.scale})`;
  }
  function toggleZoom(force) {
    zoom.on = force === undefined ? !zoom.on : force;
    document.documentElement.classList.toggle("tl-zooming", zoom.on);
    if (zoom.on) {
      zoom.x = zoom.x || innerWidth / 2;
      zoom.y = zoom.y || innerHeight / 2;
      applyZoom();
      say(`🔍 ${zoom.scale}배 확대 · 마우스로 움직이고, 휠로 배율 조절 · Esc로 끝`);
    } else {
      root.style.transform = "";
      root.style.transformOrigin = "";
    }
    markActive();
  }
  document.addEventListener("mousemove", e => {
    zoom.x = e.clientX; zoom.y = e.clientY;
    if (zoom.on) applyZoom();
  });
  window.addEventListener("wheel", e => {
    if (!zoom.on) return;
    e.preventDefault();
    const next = zoom.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15);
    zoom.scale = Math.round(Math.min(8, Math.max(1.2, next)) * 10) / 10;
    applyZoom();
    say(`🔍 ${zoom.scale}배`, 900);
  }, { passive: false });

  /* =========================================================
     2) 판서 (화면 위에 그리기)
     ========================================================= */
  const draw = { on: false, color: COLORS[0].value, size: 4, mode: "pen", drawing: false, last: null };
  const board = document.createElement("canvas");
  board.className = "tl-board";
  board.hidden = true;
  const bctx = board.getContext("2d");
  const pen = document.createElement("div");
  pen.className = "tl-penbar";
  pen.hidden = true;
  pen.innerHTML = `
    ${COLORS.map((c, i) => `<button type="button" class="tl-color${i === 0 ? " on" : ""}" data-color="${c.value}" title="${c.name}" style="--c:${c.value}"></button>`).join("")}
    <span class="tl-sep"></span>
    <button type="button" data-mode="pen" class="on" title="펜">✏️</button>
    <button type="button" data-mode="marker" title="형광펜">🖍️</button>
    <button type="button" data-mode="eraser" title="지우개">🧽</button>
    <span class="tl-sep"></span>
    <button type="button" data-size="3" title="가늘게">●</button>
    <button type="button" data-size="7" class="on" title="보통" style="font-size:1.2em">●</button>
    <button type="button" data-size="14" title="굵게" style="font-size:1.6em">●</button>
    <span class="tl-sep"></span>
    <button type="button" data-act="clear" title="모두 지우기">🗑️<span>모두 지우기</span></button>
    <button type="button" data-act="close" title="판서 끝내기 (Esc)">✕<span>끝내기</span></button>`;
  document.body.append(board, pen);
  draw.size = 7;

  function sizeBoard() {
    const ratio = window.devicePixelRatio || 1;
    const keep = board.width ? bctx.getImageData(0, 0, board.width, board.height) : null;
    board.width = innerWidth * ratio; board.height = innerHeight * ratio;
    bctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (keep) bctx.putImageData(keep, 0, 0);
  }
  function toggleDraw(force) {
    draw.on = force === undefined ? !draw.on : force;
    board.hidden = pen.hidden = !draw.on;
    if (draw.on) {
      sizeBoard();
      say("✏️ 판서 중 · 화면에 그려 보세요 · Esc로 끝 (그린 것은 사라져요)");
    } else {
      bctx.clearRect(0, 0, board.width, board.height);
    }
    markActive();
  }
  pen.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    const group = sel => pen.querySelectorAll(sel).forEach(x => x.classList.toggle("on", x === b));
    if (b.dataset.color) {
      draw.color = b.dataset.color; group(".tl-color");
      if (draw.mode === "eraser") { draw.mode = "pen"; pen.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x.dataset.mode === "pen")); }
    }
    if (b.dataset.mode) { draw.mode = b.dataset.mode; group("[data-mode]"); }
    if (b.dataset.size) { draw.size = Number(b.dataset.size); group("[data-size]"); }
    if (b.dataset.act === "clear") bctx.clearRect(0, 0, board.width, board.height);
    if (b.dataset.act === "close") toggleDraw(false);
  });
  function strokeStyle(ctx, mode, color, size) {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.globalCompositeOperation = mode === "eraser" ? "destination-out" : "source-over";
    ctx.globalAlpha = mode === "marker" ? 0.35 : 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = mode === "marker" ? size * 3 : mode === "eraser" ? size * 4 : size;
  }
  board.addEventListener("pointerdown", e => {
    draw.drawing = true; draw.last = [e.clientX, e.clientY];
    board.setPointerCapture(e.pointerId);
    strokeStyle(bctx, draw.mode, draw.color, draw.size);
    bctx.beginPath(); bctx.moveTo(e.clientX, e.clientY); bctx.lineTo(e.clientX + .01, e.clientY); bctx.stroke();
  });
  board.addEventListener("pointermove", e => {
    if (!draw.drawing) return;
    strokeStyle(bctx, draw.mode, draw.color, draw.size);
    bctx.beginPath(); bctx.moveTo(...draw.last); bctx.lineTo(e.clientX, e.clientY); bctx.stroke();
    draw.last = [e.clientX, e.clientY];
  });
  ["pointerup", "pointercancel"].forEach(t => board.addEventListener(t, () => { draw.drawing = false; }));
  window.addEventListener("resize", () => { if (draw.on) sizeBoard(); });

  /* =========================================================
     3) 캡처 → 편집기 (자르기 · 펜 · 형광펜 · 네모 → 복사/저장)
     ========================================================= */
  async function startCapture() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      say("이 브라우저는 화면 캡처를 지원하지 않아요. 크롬이나 엣지에서 사용해 주세요.", 4000);
      return;
    }
    document.documentElement.classList.add("tl-capturing");   // 도구 상자 숨기기
    let stream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "browser" }, audio: false,
        preferCurrentTab: true, selfBrowserSurface: "include", surfaceSwitching: "exclude"
      });
    } catch (err) {
      document.documentElement.classList.remove("tl-capturing");
      say("캡처를 취소했어요.");
      return;
    }
    try {
      const video = document.createElement("video");
      video.muted = true; video.playsInline = true; video.srcObject = stream;
      await video.play();
      await new Promise(r => setTimeout(r, 450));   // 공유 안내창이 사라질 때까지 잠깐 기다림
      const shot = document.createElement("canvas");
      shot.width = video.videoWidth; shot.height = video.videoHeight;
      shot.getContext("2d").drawImage(video, 0, 0);
      openEditor(shot);
    } finally {
      stream.getTracks().forEach(t => t.stop());
      document.documentElement.classList.remove("tl-capturing");
    }
  }

  function openEditor(shot) {
    const wrap = document.createElement("div");
    wrap.className = "tl-editor";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-label", "캡처 편집");
    wrap.innerHTML = `
      <div class="tl-edbar">
        <button type="button" data-mode="crop" class="on" title="자를 부분을 드래그하세요">✂️<span>자르기</span></button>
        <button type="button" data-mode="pen" title="펜">✏️<span>펜</span></button>
        <button type="button" data-mode="marker" title="형광펜">🖍️<span>형광펜</span></button>
        <button type="button" data-mode="rect" title="네모 표시">⬜<span>네모</span></button>
        <span class="tl-sep"></span>
        ${COLORS.map((c, i) => `<button type="button" class="tl-color${i === 0 ? " on" : ""}" data-color="${c.value}" title="${c.name}" style="--c:${c.value}"></button>`).join("")}
        <span class="tl-sep"></span>
        <button type="button" data-act="undo" title="되돌리기 (Ctrl+Z)">↶<span>되돌리기</span></button>
        <span class="tl-grow"></span>
        <button type="button" data-act="copy" class="tl-primary" title="복사 (Ctrl+C) → 붙여넣기(Ctrl+V)로 바로 사용">📋<span>복사</span></button>
        <button type="button" data-act="save" title="그림 파일로 저장">💾<span>저장</span></button>
        <button type="button" data-act="close" title="닫기 (Esc)">✕<span>닫기</span></button>
      </div>
      <div class="tl-stage"><canvas class="tl-canvas"></canvas><div class="tl-crop" hidden></div></div>
      <p class="tl-edhint">✂️ 필요한 부분만 드래그해서 자르고, 펜·네모로 표시한 뒤 <b>📋 복사</b> → 한글·PPT·패들렛에 <b>Ctrl+V</b>로 붙여 넣으세요.</p>`;
    document.body.appendChild(wrap);
    document.body.classList.add("no-scroll");

    const cv = wrap.querySelector(".tl-canvas");
    const ctx = cv.getContext("2d");
    const cropBox = wrap.querySelector(".tl-crop");
    const ed = { mode: "crop", color: COLORS[0].value, start: null, last: null, base: null };
    const history = [];
    const MAX_HISTORY = 15;

    function setImage(src) {
      cv.width = src.width; cv.height = src.height;
      ctx.drawImage(src, 0, 0);
    }
    function snapshot() {
      const c = document.createElement("canvas");
      c.width = cv.width; c.height = cv.height;
      c.getContext("2d").drawImage(cv, 0, 0);
      history.push(c);
      if (history.length > MAX_HISTORY) history.shift();
    }
    setImage(shot);

    // 화면 좌표 → 그림 좌표
    function toImg(e) {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height];
    }
    const lineScale = () => cv.width / cv.getBoundingClientRect().width;

    cv.addEventListener("pointerdown", e => {
      cv.setPointerCapture(e.pointerId);
      ed.start = toImg(e); ed.last = ed.start;
      if (ed.mode === "crop") {
        cropBox.hidden = false; placeCrop(e, e);
        ed.startClient = [e.clientX, e.clientY];
        return;
      }
      snapshot();
      if (ed.mode === "rect") {
        ed.base = history[history.length - 1];
      } else {
        strokeStyle(ctx, ed.mode, ed.color, 5 * lineScale());
        ctx.beginPath(); ctx.moveTo(...ed.start); ctx.lineTo(ed.start[0] + .01, ed.start[1]); ctx.stroke();
      }
    });
    cv.addEventListener("pointermove", e => {
      if (!ed.start) return;
      const p = toImg(e);
      if (ed.mode === "crop") { placeCrop({ clientX: ed.startClient[0], clientY: ed.startClient[1] }, e); return; }
      if (ed.mode === "rect") {
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
        ctx.drawImage(ed.base, 0, 0);
        ctx.strokeStyle = ed.color; ctx.lineWidth = 5 * lineScale(); ctx.lineJoin = "round";
        ctx.strokeRect(ed.start[0], ed.start[1], p[0] - ed.start[0], p[1] - ed.start[1]);
        return;
      }
      strokeStyle(ctx, ed.mode, ed.color, 5 * lineScale());
      ctx.beginPath(); ctx.moveTo(...ed.last); ctx.lineTo(...p); ctx.stroke();
      ed.last = p;
    });
    cv.addEventListener("pointerup", e => {
      if (!ed.start) return;
      if (ed.mode === "crop") {
        const p = toImg(e);
        const x = Math.max(0, Math.min(ed.start[0], p[0])), y = Math.max(0, Math.min(ed.start[1], p[1]));
        const w = Math.min(cv.width - x, Math.abs(p[0] - ed.start[0])), h = Math.min(cv.height - y, Math.abs(p[1] - ed.start[1]));
        cropBox.hidden = true;
        if (w > 8 && h > 8) {
          snapshot();
          const part = document.createElement("canvas");
          part.width = Math.round(w); part.height = Math.round(h);
          part.getContext("2d").drawImage(cv, x, y, w, h, 0, 0, part.width, part.height);
          setImage(part);
          say("✂️ 잘랐어요. 펜이나 네모로 표시해 보세요.");
          setMode("pen");
        }
      }
      ed.start = null; ed.base = null;
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    });
    function placeCrop(a, b) {
      const s = wrap.querySelector(".tl-stage").getBoundingClientRect();
      const x1 = Math.min(a.clientX, b.clientX), y1 = Math.min(a.clientY, b.clientY);
      Object.assign(cropBox.style, {
        left: (x1 - s.left) + "px", top: (y1 - s.top) + "px",
        width: Math.abs(b.clientX - a.clientX) + "px", height: Math.abs(b.clientY - a.clientY) + "px"
      });
    }
    function setMode(m) {
      ed.mode = m;
      wrap.querySelectorAll(".tl-edbar [data-mode]").forEach(x => x.classList.toggle("on", x.dataset.mode === m));
      cv.style.cursor = "crosshair";
    }
    function undo() {
      const prev = history.pop();
      if (prev) setImage(prev); else say("더 되돌릴 것이 없어요.");
    }
    const toBlob = () => new Promise(r => cv.toBlob(r, "image/png"));
    async function copy() {
      try {
        const blob = await toBlob();
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        say("📋 복사했어요! 한글·PPT·패들렛 등에 Ctrl+V로 붙여 넣으세요.", 3500);
      } catch (err) {
        say("복사가 안 돼요. 💾 저장을 눌러 파일로 받아 주세요.", 4000);
      }
    }
    async function save() {
      const blob = await toBlob();
      const a = document.createElement("a");
      const d = new Date(), pad = n => String(n).padStart(2, "0");
      a.download = `캡처_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.png`;
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      say("💾 다운로드 폴더에 저장했어요.");
    }
    function close() {
      wrap.remove();
      document.body.classList.remove("no-scroll");
      document.removeEventListener("keydown", keys, true);
    }
    function keys(e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") { e.preventDefault(); copy(); }
    }
    document.addEventListener("keydown", keys, true);
    wrap.querySelector(".tl-edbar").addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.mode) setMode(b.dataset.mode);
      if (b.dataset.color) {
        ed.color = b.dataset.color;
        wrap.querySelectorAll(".tl-edbar .tl-color").forEach(x => x.classList.toggle("on", x === b));
        if (ed.mode === "crop") setMode("pen");
      }
      if (b.dataset.act === "undo") undo();
      if (b.dataset.act === "copy") copy();
      if (b.dataset.act === "save") save();
      if (b.dataset.act === "close") close();
    });
    setMode("crop");
    say("📸 찍었어요! 필요한 부분을 드래그해서 잘라 보세요.");
  }

  /* ---------- 단축키 ---------- */
  document.addEventListener("keydown", e => {
    if (document.querySelector(".tl-editor")) return;
    if (e.altKey && !e.ctrlKey && !e.shiftKey) {
      if (e.key === "1") { e.preventDefault(); toggleZoom(); }
      if (e.key === "2") { e.preventDefault(); toggleDraw(); }
      if (e.key === "3") { e.preventDefault(); startCapture(); }
    }
    if (e.key === "Escape") {
      if (draw.on) toggleDraw(false);
      else if (zoom.on) toggleZoom(false);
    }
  });
})();
