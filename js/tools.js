/* =========================================================
   수업 도구 (교사 모드를 켠 컴퓨터에서만 오른쪽 아래 🛠 버튼이 보입니다)
   - 🔍 확대 (ZoomIt처럼): 마우스가 있는 곳을 크게. 휠로 배율 조절.
   - ✏️ 판서: 화면 위에 펜·형광펜·화살표·도장(①②③ 번호, ★ 별)으로 표시. (확대 중에도 가능)
   - 📸 캡처 (PicPick처럼): 화면을 찍어서 자르기·표시 → 복사하거나 저장.
   - ⏱️ 타이머: 지금 보고 있는 화면 위에 떠 있는 타이머. (다른 페이지로 가도 이어집니다)
   단축키: Alt+1 확대 · Alt+2 판서 · Alt+3 캡처 · Alt+4 타이머 · Esc 끝내기
   캡처한 그림은 이 컴퓨터 안에서만 다루며 어디에도 올라가지 않습니다.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- 교사 모드 (수업 도구는 선생님 컴퓨터에서만 보입니다) ----------
     켜기: 키보드 Ctrl+Alt+T  또는  주소 끝에 #teacher  → data/site.json의 "교사암호" 입력
     한 번 켜면 그 컴퓨터(브라우저)에서는 계속 켜져 있고, 🛠 메뉴의 [🔒 교사 모드 끄기]로 끕니다. */
  const TEACHER_KEY = "artclass-teacher";
  const isTeacher = () => { try { return localStorage.getItem(TEACHER_KEY) === "1"; } catch (e) { return false; } };
  document.documentElement.classList.toggle("tl-teacher", isTeacher());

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
    { name: "노랑", value: "#ffd400" }
  ];
  const YELLOW = "#ffd400";
  const colorButtons = () => COLORS.map((c, i) =>
    `<button type="button" class="tl-color${i === 0 ? " on" : ""}" data-color="${c.value}" title="${c.name}" aria-label="${c.name}" style="--c:${c.value}"></button>`).join("");

  /* ---------- 그리기 공통 (판서·캡처 편집기에서 함께 씀) ---------- */
  function strokeStyle(ctx, mode, color, size) {
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // 형광펜은 '곱하기'로 칠해 아래 글씨가 그대로 또렷하게 보입니다.
    ctx.globalCompositeOperation = mode === "eraser" ? "destination-out" : mode === "marker" ? "multiply" : "source-over";
    ctx.globalAlpha = mode === "marker" ? 0.45 : 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = mode === "marker" ? size * 3 : mode === "eraser" ? size * 4 : size;
  }
  // 형광펜: 지나온 길 전체를 한 번에 칠해서 겹친 곳에 진한 점이 생기지 않게 합니다.
  function strokePath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 1) ctx.lineTo(pts[0][0] + .01, pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    if (pts.length > 1) ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.stroke();
  }
  function resetStyle(ctx) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
  function drawArrow(ctx, x1, y1, x2, y2, color, width) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 2) return;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.max(width * 3.6, 14);
    resetStyle(ctx);
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * head * 0.8, y2 - Math.sin(ang) * head * 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
    ctx.closePath();
    ctx.fill();
  }
  function drawNumber(ctx, x, y, n, color, r) {
    resetStyle(ctx);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = "#fff"; ctx.stroke();
    ctx.fillStyle = color === YELLOW ? "#222" : "#fff";
    ctx.font = `800 ${Math.round(r * (n > 9 ? 1.05 : 1.25))}px "Pretendard", "Malgun Gothic", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(n), x, y + r * 0.06);
  }
  function drawStar(ctx, x, y, r, color) {
    resetStyle(ctx);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      ctx.lineTo(x + rad * Math.cos(a), y + rad * Math.sin(a));
    }
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.lineJoin = "round"; ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.strokeStyle = color === YELLOW ? "#b8860b" : "#fff"; ctx.stroke();
  }
  // 형광펜을 고르면 노랑으로 바꿔 줍니다.
  function pickColorFor(mode, bar, state) {
    if (mode !== "marker") return;
    state.color = YELLOW;
    bar.querySelectorAll(".tl-color").forEach(x => x.classList.toggle("on", x.dataset.color === YELLOW));
  }
  // 도장 버튼에 다음 번호를 보여 줍니다.
  const circled = n => (n >= 1 && n <= 20 ? String.fromCharCode(0x2460 + n - 1) : String(n));

  /* ---------- 도구 상자 ---------- */
  const dock = document.createElement("div");
  dock.className = "tl-dock";
  dock.innerHTML = `
    <div class="tl-menu" id="tl-menu" hidden>
      <button type="button" data-tool="zoom" title="확대 (Alt+1)">🔍<span>확대</span></button>
      <button type="button" data-tool="draw" title="판서 (Alt+2)">✏️<span>판서</span></button>
      <button type="button" data-tool="capture" title="캡처 (Alt+3)">📸<span>캡처</span></button>
      <button type="button" data-tool="timer" title="타이머 (Alt+4)">⏱️<span>타이머</span></button>
      <button type="button" data-tool="lock" class="tl-lock" title="이 컴퓨터에서 수업 도구 숨기기">🔒<span>교사 모드 끄기</span></button>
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
    if (t === "timer") toggleTimer();
    if (t === "lock") teacherOff();
  }));
  function markActive() {
    dock.querySelector('[data-tool="zoom"]').classList.toggle("on", zoom.on);
    dock.querySelector('[data-tool="draw"]').classList.toggle("on", draw.on);
    dock.querySelector('[data-tool="timer"]').classList.toggle("on", !timerBox.hidden);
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
  const draw = { on: false, color: COLORS[0].value, size: 7, mode: "pen", drawing: false, last: null, start: null, base: null, num: 1 };
  const board = document.createElement("canvas");
  board.className = "tl-board";
  board.hidden = true;
  const bctx = board.getContext("2d");
  const pen = document.createElement("div");
  pen.className = "tl-penbar";
  pen.hidden = true;
  pen.innerHTML = `
    ${colorButtons()}
    <span class="tl-sep"></span>
    <button type="button" data-mode="pen" class="on" title="펜">✏️<span>펜</span></button>
    <button type="button" data-mode="marker" title="형광펜 (노랑)">🖍️<span>형광펜</span></button>
    <button type="button" data-mode="arrow" title="화살표: 시작점에서 끝점까지 드래그">➡️<span>화살표</span></button>
    <button type="button" data-mode="num" title="번호 도장: 누를 때마다 ①②③…">
      <b class="tl-num-next">①</b><span>번호</span></button>
    <button type="button" data-mode="star" title="별 도장: 중요한 곳에 ★">⭐<span>별</span></button>
    <button type="button" data-mode="eraser" title="지우개">🧽<span>지우개</span></button>
    <span class="tl-sep"></span>
    <button type="button" data-size="3" title="가늘게">●</button>
    <button type="button" data-size="7" class="on" title="보통" style="font-size:1.2em">●</button>
    <button type="button" data-size="14" title="굵게" style="font-size:1.6em">●</button>
    <span class="tl-sep"></span>
    <button type="button" data-act="clear" title="모두 지우기 (번호도 ①부터)">🗑️<span>모두 지우기</span></button>
    <button type="button" data-act="close" title="판서 끝내기 (Esc)">✕<span>끝내기</span></button>`;
  document.body.append(board, pen);
  const penNumLabel = pen.querySelector(".tl-num-next");

  function sizeBoard() {
    const ratio = window.devicePixelRatio || 1;
    const keep = board.width ? bctx.getImageData(0, 0, board.width, board.height) : null;
    board.width = innerWidth * ratio; board.height = innerHeight * ratio;
    bctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (keep) bctx.putImageData(keep, 0, 0);
  }
  function clearBoard() {
    bctx.save(); bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, board.width, board.height);
    bctx.restore();
    draw.num = 1; penNumLabel.textContent = circled(1);
  }
  function toggleDraw(force) {
    draw.on = force === undefined ? !draw.on : force;
    board.hidden = pen.hidden = !draw.on;
    if (draw.on) {
      sizeBoard();
      say("✏️ 판서 중 · 화면에 그려 보세요 · Esc로 끝 (그린 것은 사라져요)");
    } else {
      clearBoard();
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
    if (b.dataset.mode) { draw.mode = b.dataset.mode; group("[data-mode]"); pickColorFor(draw.mode, pen, draw); }
    if (b.dataset.size) { draw.size = Number(b.dataset.size); group("[data-size]"); }
    if (b.dataset.act === "clear") clearBoard();
    if (b.dataset.act === "close") toggleDraw(false);
  });
  const stampR = () => 10 + draw.size * 1.6;
  board.addEventListener("pointerdown", e => {
    const x = e.clientX, y = e.clientY;
    if (draw.mode === "num") {
      drawNumber(bctx, x, y, draw.num, draw.color, stampR());
      draw.num += 1; penNumLabel.textContent = circled(draw.num);
      return;
    }
    if (draw.mode === "star") { drawStar(bctx, x, y, stampR() * 1.25, draw.color); return; }
    draw.drawing = true; draw.last = [x, y]; draw.start = [x, y];
    board.setPointerCapture(e.pointerId);
    if (draw.mode === "arrow" || draw.mode === "marker") {
      draw.base = bctx.getImageData(0, 0, board.width, board.height);
      draw.pts = [[x, y]];
      if (draw.mode === "marker") { strokeStyle(bctx, "marker", draw.color, draw.size); strokePath(bctx, draw.pts); }
      return;
    }
    strokeStyle(bctx, draw.mode, draw.color, draw.size);
    bctx.beginPath(); bctx.moveTo(x, y); bctx.lineTo(x + .01, y); bctx.stroke();
  });
  board.addEventListener("pointermove", e => {
    if (!draw.drawing) return;
    const x = e.clientX, y = e.clientY;
    if (draw.mode === "arrow") {
      bctx.putImageData(draw.base, 0, 0);
      drawArrow(bctx, draw.start[0], draw.start[1], x, y, draw.color, Math.max(3, draw.size * 0.8));
      return;
    }
    if (draw.mode === "marker") {
      draw.pts.push([x, y]);
      bctx.putImageData(draw.base, 0, 0);
      strokeStyle(bctx, "marker", draw.color, draw.size);
      strokePath(bctx, draw.pts);
      return;
    }
    strokeStyle(bctx, draw.mode, draw.color, draw.size);
    bctx.beginPath(); bctx.moveTo(...draw.last); bctx.lineTo(x, y); bctx.stroke();
    draw.last = [x, y];
  });
  ["pointerup", "pointercancel"].forEach(t => board.addEventListener(t, () => {
    draw.drawing = false; draw.base = null; resetStyle(bctx);
  }));
  window.addEventListener("resize", () => { if (draw.on) sizeBoard(); });

  /* =========================================================
     3) 캡처 → 편집기 (자르기 · 펜 · 형광펜 · 화살표 · 네모 · 도장 → 복사/저장)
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
        <button type="button" data-mode="marker" title="형광펜 (노랑)">🖍️<span>형광펜</span></button>
        <button type="button" data-mode="arrow" title="화살표: 시작점에서 끝점까지 드래그">➡️<span>화살표</span></button>
        <button type="button" data-mode="rect" title="네모 표시">⬜<span>네모</span></button>
        <button type="button" data-mode="num" title="번호 도장: 누를 때마다 ①②③…"><b class="tl-num-next">①</b><span>번호</span></button>
        <button type="button" data-mode="star" title="별 도장: 중요한 곳에 ★">⭐<span>별</span></button>
        <span class="tl-sep"></span>
        ${colorButtons()}
        <span class="tl-sep"></span>
        <button type="button" data-act="undo" title="되돌리기 (Ctrl+Z)">↶<span>되돌리기</span></button>
        <span class="tl-grow"></span>
        <button type="button" data-act="copy" class="tl-primary" title="복사 (Ctrl+C) → 붙여넣기(Ctrl+V)로 바로 사용">📋<span>복사</span></button>
        <button type="button" data-act="save" title="그림 파일로 저장">💾<span>저장</span></button>
        <button type="button" data-act="close" title="닫기 (Esc)">✕<span>닫기</span></button>
      </div>
      <div class="tl-stage"><canvas class="tl-canvas"></canvas><div class="tl-crop" hidden></div></div>
      <p class="tl-edhint">✂️ 필요한 부분만 드래그해서 자르고, 화살표·번호·별로 표시한 뒤 <b>📋 복사</b> → 한글·PPT·패들렛에 <b>Ctrl+V</b>로 붙여 넣으세요.</p>`;
    document.body.appendChild(wrap);
    document.body.classList.add("no-scroll");

    const bar = wrap.querySelector(".tl-edbar");
    const numLabel = bar.querySelector(".tl-num-next");
    const cv = wrap.querySelector(".tl-canvas");
    const ctx = cv.getContext("2d");
    const cropBox = wrap.querySelector(".tl-crop");
    const ed = { mode: "crop", color: COLORS[0].value, start: null, last: null, base: null, num: 1 };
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
      history.push({ img: c, num: ed.num });
      if (history.length > MAX_HISTORY) history.shift();
    }
    setImage(shot);

    // 화면 좌표 → 그림 좌표
    function toImg(e) {
      const r = cv.getBoundingClientRect();
      return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height];
    }
    const lineScale = () => cv.width / cv.getBoundingClientRect().width;
    const setNum = n => { ed.num = n; numLabel.textContent = circled(n); };

    cv.addEventListener("pointerdown", e => {
      const p = toImg(e);
      if (ed.mode === "num" || ed.mode === "star") {
        snapshot();
        const r = 22 * lineScale();
        if (ed.mode === "num") { drawNumber(ctx, p[0], p[1], ed.num, ed.color, r); setNum(ed.num + 1); }
        else drawStar(ctx, p[0], p[1], r * 1.3, ed.color);
        return;
      }
      cv.setPointerCapture(e.pointerId);
      ed.start = p; ed.last = p;
      if (ed.mode === "crop") {
        cropBox.hidden = false; placeCrop(e, e);
        ed.startClient = [e.clientX, e.clientY];
        return;
      }
      snapshot();
      if (ed.mode === "rect" || ed.mode === "arrow" || ed.mode === "marker") {
        ed.base = history[history.length - 1].img;
        ed.pts = [p];
        if (ed.mode === "marker") { strokeStyle(ctx, "marker", ed.color, 5 * lineScale()); strokePath(ctx, ed.pts); }
      } else {
        strokeStyle(ctx, ed.mode, ed.color, 5 * lineScale());
        ctx.beginPath(); ctx.moveTo(...ed.start); ctx.lineTo(ed.start[0] + .01, ed.start[1]); ctx.stroke();
      }
    });
    cv.addEventListener("pointermove", e => {
      if (!ed.start) return;
      const p = toImg(e);
      if (ed.mode === "crop") { placeCrop({ clientX: ed.startClient[0], clientY: ed.startClient[1] }, e); return; }
      if (ed.mode === "marker") {
        ed.pts.push(p);
        resetStyle(ctx);
        ctx.drawImage(ed.base, 0, 0);
        strokeStyle(ctx, "marker", ed.color, 5 * lineScale());
        strokePath(ctx, ed.pts);
        return;
      }
      if (ed.mode === "rect" || ed.mode === "arrow") {
        resetStyle(ctx);
        ctx.drawImage(ed.base, 0, 0);
        if (ed.mode === "arrow") {
          drawArrow(ctx, ed.start[0], ed.start[1], p[0], p[1], ed.color, 5 * lineScale());
        } else {
          ctx.strokeStyle = ed.color; ctx.lineWidth = 5 * lineScale(); ctx.lineJoin = "round";
          ctx.strokeRect(ed.start[0], ed.start[1], p[0] - ed.start[0], p[1] - ed.start[1]);
        }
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
          say("✂️ 잘랐어요. 화살표·번호·별로 표시해 보세요.");
          setMode("pen");
        }
      }
      ed.start = null; ed.base = null;
      resetStyle(ctx);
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
      bar.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x.dataset.mode === m));
      pickColorFor(m, bar, ed);
    }
    function undo() {
      const prev = history.pop();
      if (prev) { setImage(prev.img); setNum(prev.num); } else say("더 되돌릴 것이 없어요.");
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
    bar.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.mode) setMode(b.dataset.mode);
      if (b.dataset.color) {
        ed.color = b.dataset.color;
        bar.querySelectorAll(".tl-color").forEach(x => x.classList.toggle("on", x === b));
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

  /* =========================================================
     4) 타이머 (지금 화면 위에 떠 있음 · 끌어서 옮기기 · 크게 보기)
     다른 페이지로 가도 같은 탭에서는 이어서 흘러갑니다.
     ========================================================= */
  const TKEY = "artclass-timer";
  const tm = { total: 5 * 60, left: 5 * 60, endAt: 0, running: false, tick: null, done: false, audio: null };
  const timerBox = document.createElement("div");
  timerBox.className = "tl-timer";
  timerBox.hidden = true;
  timerBox.setAttribute("role", "dialog");
  timerBox.setAttribute("aria-label", "타이머");
  timerBox.innerHTML = `
    <div class="tl-timer-head" title="끌어서 옮길 수 있어요">
      <strong>⏱️ 타이머</strong>
      <span class="tl-grow"></span>
      <button type="button" data-t="big" title="크게 보기 / 작게 보기">⛶</button>
      <button type="button" data-t="close" title="닫기 (타이머 멈춤)">✕</button>
    </div>
    <div class="tl-timer-time" aria-live="off">05:00</div>
    <div class="tl-timer-bar"><span></span></div>
    <div class="tl-timer-row tl-timer-set">
      <button type="button" data-t="m-1" title="1분 빼기">−1분</button>
      <button type="button" data-p="60">1분</button>
      <button type="button" data-p="180">3분</button>
      <button type="button" data-p="300">5분</button>
      <button type="button" data-p="600">10분</button>
      <button type="button" data-t="m+1" title="1분 더하기">+1분</button>
    </div>
    <div class="tl-timer-row">
      <button type="button" data-t="start" class="tl-primary">▶ 시작</button>
      <button type="button" data-t="reset">↺ 다시</button>
    </div>`;
  document.body.appendChild(timerBox);
  const tTime = timerBox.querySelector(".tl-timer-time");
  const tBar = timerBox.querySelector(".tl-timer-bar span");
  const tStart = timerBox.querySelector('[data-t="start"]');

  const fmt = s => {
    s = Math.max(0, Math.ceil(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const p = n => String(n).padStart(2, "0");
    return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
  };
  function saveTimer() {
    try {
      if (timerBox.hidden) { sessionStorage.removeItem(TKEY); return; }
      sessionStorage.setItem(TKEY, JSON.stringify({
        total: tm.total, left: tm.left, endAt: tm.running ? tm.endAt : 0,
        big: timerBox.classList.contains("big"),
        x: timerBox.style.left, y: timerBox.style.top
      }));
    } catch (e) { /* 저장이 안 되면 이 페이지에서만 동작 */ }
  }
  function render() {
    if (tm.running) tm.left = Math.max(0, (tm.endAt - Date.now()) / 1000);
    tTime.textContent = tm.done ? "끝!" : fmt(tm.left);
    tBar.style.width = (tm.total ? Math.max(0, Math.min(1, tm.left / tm.total)) * 100 : 0) + "%";
    timerBox.classList.toggle("warn", !tm.done && tm.left <= 10 && tm.left > 0 && tm.running);
    timerBox.classList.toggle("done", tm.done);
    tStart.textContent = tm.running ? "⏸ 일시정지" : (tm.left < tm.total && tm.left > 0 ? "▶ 계속" : "▶ 시작");
    if (tm.running && tm.left <= 0) finish();
  }
  function beep() {
    try {
      const ac = tm.audio || (tm.audio = new (window.AudioContext || window.webkitAudioContext)());
      [0, 0.45, 0.9].forEach(t => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "sine"; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, ac.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.35, ac.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.35);
        o.connect(g).connect(ac.destination);
        o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.4);
      });
    } catch (e) { /* 소리가 안 나도 화면 표시는 됩니다 */ }
  }
  function finish() {
    tm.running = false; tm.left = 0; tm.done = true;
    clearInterval(tm.tick);
    beep();
    render(); saveTimer();
  }
  function start() {
    if (tm.done || tm.left <= 0) { tm.left = tm.total; tm.done = false; }
    if (tm.left <= 0) return;
    if (tm.audio && tm.audio.state === "suspended") tm.audio.resume();
    else if (!tm.audio) { try { tm.audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    tm.endAt = Date.now() + tm.left * 1000;
    tm.running = true;
    clearInterval(tm.tick);
    tm.tick = setInterval(render, 250);
    render(); saveTimer();
  }
  function pause() {
    render();
    tm.running = false;
    clearInterval(tm.tick);
    render(); saveTimer();
  }
  function setTime(sec) {
    pause();
    tm.total = tm.left = Math.max(10, Math.min(sec, 3 * 3600));
    tm.done = false;
    render(); saveTimer();
  }
  function toggleTimer(force) {
    const show = force === undefined ? timerBox.hidden : force;
    timerBox.hidden = !show;
    if (!show) { pause(); tm.done = false; tm.left = tm.total; }
    render(); saveTimer(); markActive();
  }
  timerBox.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.p) setTime(Number(b.dataset.p));
    const t = b.dataset.t;
    if (t === "start") tm.running ? pause() : start();
    if (t === "reset") { pause(); tm.left = tm.total; tm.done = false; render(); saveTimer(); }
    if (t === "m-1") setTime((tm.running || tm.left < tm.total ? tm.left : tm.total) - 60);
    if (t === "m+1") setTime((tm.running || tm.left < tm.total ? tm.left : tm.total) + 60);
    if (t === "big") {
      timerBox.classList.toggle("big");
      if (timerBox.classList.contains("big")) { timerBox.style.left = ""; timerBox.style.top = ""; }
      saveTimer();
    }
    if (t === "close") toggleTimer(false);
  });
  // 시간 글자를 눌러도 시작/일시정지
  tTime.addEventListener("click", () => (tm.running ? pause() : start()));
  // 머리 부분을 끌어서 옮기기
  const head = timerBox.querySelector(".tl-timer-head");
  head.addEventListener("pointerdown", e => {
    if (e.target.closest("button") || timerBox.classList.contains("big")) return;
    const r = timerBox.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const move = ev => {
      const x = Math.max(0, Math.min(innerWidth - r.width, ev.clientX - dx));
      const y = Math.max(0, Math.min(innerHeight - r.height, ev.clientY - dy));
      Object.assign(timerBox.style, { left: x + "px", top: y + "px", right: "auto" });
    };
    const up = () => { head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); saveTimer(); };
    head.addEventListener("pointermove", move);
    head.addEventListener("pointerup", up);
  });
  // 다른 페이지에서 켜 둔 타이머 이어서 보여 주기
  try {
    const s = JSON.parse(sessionStorage.getItem(TKEY) || "null");
    if (s && isTeacher()) {
      tm.total = s.total || 300;
      tm.left = s.endAt ? Math.max(0, (s.endAt - Date.now()) / 1000) : (s.left ?? tm.total);
      timerBox.hidden = false;
      if (s.big) timerBox.classList.add("big");
      if (s.x && !s.big) Object.assign(timerBox.style, { left: s.x, top: s.y, right: "auto" });
      if (s.endAt) {
        if (tm.left > 0) { tm.endAt = s.endAt; tm.running = true; tm.tick = setInterval(render, 250); }
        else { tm.done = true; tm.left = 0; }
      }
      render(); markActive();
    }
  } catch (e) { /* 무시 */ }

  /* ---------- 단축키 ---------- */
  /* ---------- 교사 모드 켜기/끄기 ---------- */
  function teacherOff() {
    toggleZoom(false); toggleDraw(false); toggleTimer(false);
    menu.hidden = true;
    mainBtn.setAttribute("aria-expanded", "false");
    try { localStorage.removeItem(TEACHER_KEY); } catch (e) {}
    document.documentElement.classList.remove("tl-teacher");
    say("🔒 교사 모드를 껐어요. 다시 켜려면 Ctrl+Alt+T", 3500);
  }
  function teacherOn() {
    try { localStorage.setItem(TEACHER_KEY, "1"); } catch (e) {}
    document.documentElement.classList.add("tl-teacher");
    say("🛠 교사 모드가 켜졌어요! 오른쪽 아래 [수업 도구]를 눌러 보세요.", 3500);
  }
  function askTeacher() {
    if (isTeacher()) { say("이미 교사 모드예요. 오른쪽 아래 [🛠 수업 도구]를 눌러 보세요."); return; }
    if (document.querySelector(".tl-unlock")) return;
    const box = document.createElement("div");
    box.className = "tl-unlock";
    box.innerHTML = `
      <form class="tl-unlock-card" role="dialog" aria-modal="true" aria-label="교사 모드 켜기">
        <h2>🔐 교사 모드</h2>
        <p>선생님 암호를 입력하면 이 컴퓨터에서 수업 도구(확대·판서·캡처·타이머)를 쓸 수 있어요.</p>
        <input type="password" autocomplete="off" placeholder="교사 암호" aria-label="교사 암호" required>
        <p class="tl-unlock-msg" role="alert"></p>
        <div class="tl-unlock-row">
          <button type="button" data-u="cancel">취소</button>
          <button type="submit" class="tl-primary">확인</button>
        </div>
      </form>`;
    document.body.appendChild(box);
    const form = box.querySelector("form"), input = box.querySelector("input"), msg = box.querySelector(".tl-unlock-msg");
    const close = () => {
      box.remove();
      if (location.hash === "#teacher") history.replaceState(null, "", location.pathname + location.search);
    };
    box.querySelector('[data-u="cancel"]').addEventListener("click", close);
    box.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    form.addEventListener("submit", async e => {
      e.preventDefault();
      let code = "";
      try {
        const site = await (await fetch("data/site.json?v=" + Date.now(), { cache: "no-store" })).json();
        code = String(site["교사암호"] || "").trim();
      } catch (err) { msg.textContent = "설정 파일을 읽지 못했어요. 잠시 뒤 다시 해 주세요."; return; }
      if (!code) { msg.textContent = "data/site.json에 \"교사암호\"를 먼저 정해 주세요."; return; }
      if (input.value.trim() === code) { close(); teacherOn(); }
      else { msg.textContent = "암호가 맞지 않아요."; input.select(); }
    });
    setTimeout(() => input.focus(), 30);
  }
  if (location.hash === "#teacher") setTimeout(askTeacher, 300);
  window.addEventListener("hashchange", () => { if (location.hash === "#teacher") askTeacher(); });

  document.addEventListener("keydown", e => {
    if (e.ctrlKey && e.altKey && !e.shiftKey && (e.code === "KeyT" || e.key.toLowerCase() === "t")) { e.preventDefault(); askTeacher(); return; }
    if (!isTeacher()) return;
    if (document.querySelector(".tl-editor")) return;
    if (e.altKey && !e.ctrlKey && !e.shiftKey) {
      if ((e.code === "Digit1" || e.key === "1")) { e.preventDefault(); toggleZoom(); }
      if ((e.code === "Digit2" || e.key === "2")) { e.preventDefault(); toggleDraw(); }
      if ((e.code === "Digit3" || e.key === "3")) { e.preventDefault(); startCapture(); }
      if ((e.code === "Digit4" || e.key === "4")) { e.preventDefault(); toggleTimer(); }
    }
    if (e.key === "Escape") {
      if (draw.on) toggleDraw(false);
      else if (zoom.on) toggleZoom(false);
      else if (timerBox.classList.contains("big")) { timerBox.classList.remove("big"); saveTimer(); }
    }
  });
})();
