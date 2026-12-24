/* 독서 활동: 빈칸을 채워 제출하면 선생님 구글 시트에 한 줄씩 쌓입니다.
   글은 data/reading.json에서, 받는 곳은 그 안의 "제출주소"에서 바꿉니다.
   학생이 쓴 내용은 이 기기(브라우저)에 저장하지 않습니다. */
startPage("reading", async (main) => {
  const r = await loadData("reading.json");
  const q = r["질문"] || {};
  const endpoint = String(r["제출주소"] || "").trim();
  const canSend = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(endpoint);
  const rounds = Math.max(1, Math.min(10, parseInt(r["회차수"], 10) || 3));
  const year = new Date().getFullYear();

  // 빈칸 하나 (글 사이에 들어가는 노란 칸)
  const blank = (name, label, extra = "") =>
    `<input class="rd-blank" name="${name}" aria-label="${label}" autocomplete="off" ${extra}>`;
  const box = (name, label, rows = 3) =>
    `<textarea class="rd-box" name="${name}" aria-label="${label}" rows="${rows}"></textarea>`;

  main.innerHTML = `
    <section class="rd-hero">
      <p class="rd-kicker">${icon("openbook")} ${escapeHtml(r["부제"] || "미술 독서 활동 기록")}</p>
      <h1 class="page-title"><span class="rd-mark">${escapeHtml(r["제목"] || "미술 상식 UP")}</span></h1>
      <p class="page-desc">${escapeHtml(r["안내"] || "")}</p>
    </section>

    ${canSend ? "" : `<div class="notice" style="margin-bottom:1.5rem"><strong>아직 제출 준비 중이에요.</strong>
      지금은 연습으로 작성만 할 수 있어요. 선생님이 구글 시트를 연결하면 [제출하기]가 켜집니다.</div>`}

    <form id="rd-form" class="rd-sheet" novalidate>
      <div class="rd-card">
        <span class="rd-step">기본 정보</span>
        <div class="rd-line">
          <label>학번 ${blank("학번", "학번 다섯 자리", 'inputmode="numeric" maxlength="5" placeholder="30101" style="width:7.5em"')}</label>
          <label>이름 ${blank("이름", "이름", 'maxlength="20" style="width:7em"')}</label>
        </div>
        <div class="rd-line">
          <label class="rd-grow">도서명 ${blank("도서명", "도서명", 'maxlength="80"')}</label>
        </div>
        <div class="rd-line">
          <label>회차
            <select class="rd-blank" name="회차" aria-label="회차">
              ${Array.from({ length: rounds }, (_, i) => `<option value="${i + 1}">${i + 1}회차</option>`).join("")}
            </select>
          </label>
          <label>독서 날짜 <input class="rd-blank" type="date" name="독서날짜" aria-label="독서 날짜"
            min="${year - 1}-01-01" max="${year + 1}-12-31"></label>
          <label>독서 분량 ${blank("시작쪽", "시작 쪽", 'inputmode="numeric" maxlength="4" style="width:4.5em"')} 쪽 ~
            ${blank("끝쪽", "끝 쪽", 'inputmode="numeric" maxlength="4" style="width:4.5em"')} 쪽</label>
        </div>
      </div>

      <div class="rd-card">
        <span class="rd-step">STEP 1</span> <h2 class="rd-q">중요한 정보 3가지</h2>
        <p class="rd-hint">★ ${escapeHtml(q["정보"] || "")}</p>
        ${[1, 2, 3].map(n => `
          <div class="rd-num-row"><span class="rd-num">${n}</span>${box("정보" + n, `중요한 정보 ${n}`, 2)}</div>`).join("")}
      </div>

      <div class="rd-card">
        <span class="rd-step">STEP 2</span> <h2 class="rd-q">미술 용어 정리</h2>
        <p class="rd-hint">★ ${escapeHtml(q["용어"] || "")}</p>
        <div class="rd-line"><label class="rd-grow">미술 용어 ${blank("용어", "미술 용어", 'maxlength="60"')}</label></div>
        <label class="rd-label">정의</label>
        ${box("정의", "용어의 정의", 3)}
      </div>

      <div class="rd-card">
        <span class="rd-step">STEP 3</span> <h2 class="rd-q">오늘 나의 One Pick</h2>
        <p class="rd-hint">★ ${escapeHtml(q["원픽"] || "")}</p>
        <div class="rd-line"><label class="rd-grow">작품명 ${blank("작품명", "작품명", 'maxlength="80"')}</label></div>
        <label class="rd-label">인상 깊은 이유</label>
        ${box("이유", "인상 깊은 이유", 5)}
      </div>

      <div id="rd-msg" role="status" aria-live="polite"></div>
      <div class="btn-row rd-actions">
        <button type="submit" class="btn" ${canSend ? "" : "disabled"}>${icon("check")} 제출하기</button>
        <button type="button" class="btn secondary" id="rd-clear">다시 쓰기</button>
      </div>
    </form>`;

  const form = main.querySelector("#rd-form");
  const msg = main.querySelector("#rd-msg");
  const field = name => form.elements[name];
  let dirty = false;
  form.addEventListener("input", () => { dirty = true; });
  window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  // 숫자 칸에는 숫자만
  ["학번", "시작쪽", "끝쪽"].forEach(n => field(n).addEventListener("input", e => {
    e.target.value = e.target.value.replace(/\D/g, "");
  }));

  const REQUIRED = [
    ["학번", "학번"], ["이름", "이름"], ["도서명", "도서명"], ["독서날짜", "독서 날짜"],
    ["시작쪽", "시작 쪽"], ["끝쪽", "끝 쪽"], ["정보1", "중요한 정보 1"], ["정보2", "중요한 정보 2"],
    ["정보3", "중요한 정보 3"], ["용어", "미술 용어"], ["정의", "용어의 정의"], ["작품명", "작품명"], ["이유", "인상 깊은 이유"]
  ];

  function show(type, html) { msg.className = "notice" + (type === "error" ? " error" : " rd-ok"); msg.innerHTML = html; }

  function check() {
    form.querySelectorAll(".rd-missing").forEach(el => el.classList.remove("rd-missing"));
    const missing = REQUIRED.filter(([n]) => !String(field(n).value).trim());
    missing.forEach(([n]) => field(n).classList.add("rd-missing"));
    if (missing.length) return `빈칸을 채워 주세요: ${missing.map(m => m[1]).join(", ")}`;
    if (!/^\d{5}$/.test(field("학번").value)) { field("학번").classList.add("rd-missing"); return "학번은 숫자 다섯 자리로 써 주세요. (예: 30101)"; }
    if (Number(field("끝쪽").value) < Number(field("시작쪽").value)) { field("끝쪽").classList.add("rd-missing"); return "끝 쪽이 시작 쪽보다 작아요. 쪽수를 확인해 주세요."; }
    return "";
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const problem = check();
    if (problem) { show("error", escapeHtml(problem)); form.querySelector(".rd-missing")?.focus(); return; }
    if (!canSend) return;

    const data = { "종류": "독서활동" };
    ["학번", "이름", "도서명", "회차", "독서날짜", "시작쪽", "끝쪽", "정보1", "정보2", "정보3", "용어", "정의", "작품명", "이유"]
      .forEach(n => { data[n] = String(field(n).value).trim(); });

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    show("ok", "보내는 중이에요…");
    try {
      // 구글 Apps Script는 다른 사이트의 응답을 읽을 수 없게 막아 두어서, 보내기만 하고 결과는 시트에서 확인합니다.
      await fetch(endpoint, {
        method: "POST", mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(data)
      });
      dirty = false;
      show("ok", `<strong>${icon("check")} 제출했어요!</strong> ${escapeHtml(data["회차"])}회차 기록이 선생님께 전달됐어요.
        다음 회차를 쓰려면 아래 [다음 회차 쓰기]를 누르세요.
        <div class="btn-row" style="margin-top:.8rem"><button type="button" class="btn secondary" id="rd-next">다음 회차 쓰기</button></div>`);
      msg.querySelector("#rd-next").addEventListener("click", () => nextRound(Number(data["회차"])));
    } catch (err) {
      show("error", "인터넷 연결이 끊겨 보내지 못했어요. 연결을 확인하고 다시 [제출하기]를 눌러 주세요. 쓴 내용은 그대로 남아 있어요.");
    } finally {
      btn.disabled = false;
    }
  });

  // 학번·이름·도서명은 남기고 나머지만 비웁니다.
  function nextRound(done) {
    ["독서날짜", "시작쪽", "끝쪽", "정보1", "정보2", "정보3", "용어", "정의", "작품명", "이유"].forEach(n => { field(n).value = ""; });
    field("회차").value = String(Math.min(rounds, done + 1));
    msg.className = ""; msg.innerHTML = "";
    dirty = false;
    form.scrollIntoView({ behavior: "smooth" });
  }

  main.querySelector("#rd-clear").addEventListener("click", () => {
    if (dirty && !window.confirm("쓴 내용을 모두 지울까요?")) return;
    form.reset(); dirty = false; msg.className = ""; msg.innerHTML = "";
    form.querySelectorAll(".rd-missing").forEach(el => el.classList.remove("rd-missing"));
  });
});
