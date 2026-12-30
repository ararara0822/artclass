/* 분장놀이 우수팀 투표 (data/vote.json)
   모든 반의 팀을 한 화면에 보여 주고, 한 팀을 골라 투표하면 구글 시트로 '우수팀'만 보냅니다.
   학번·이름은 받지 않습니다. 이 기기에서 투표했다는 표시만 브라우저에 남깁니다. */

function renderVote(main, vote, endpoint, send) {
  const teams = asList(vote["모둠목록"]);
  const canSend = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(String(endpoint || "").trim());
  const key = `artclass-vote-${vote["투표번호"] || ""}`;
  const label = t => t["반"] ? `${t["이름"]} (${t["반"]})` : t["이름"];

  main.innerHTML = `
    <h1 class="page-title">${escapeHtml(vote["제목"])}</h1>
    <p class="page-desc">${vote["날짜"] ? `<strong>${escapeHtml(vote["날짜"])}</strong> · ` : ""}${escapeHtml(vote["안내"])}</p>
    <div class="vt-body"></div>`;
  const body = main.querySelector(".vt-body");

  function drawDone(name) {
    body.innerHTML = `
      <div class="notice rd-ok vt-done" role="status" tabindex="-1">
        <h2>${icon("check")} 투표했어요!</h2>
        <p><strong>${escapeHtml(name)}</strong> 팀에 한 표를 보냈어요. 결과는 선생님이 발표할 거예요.</p>
      </div>`;
  }

  if (vote["열림"] === false) { body.innerHTML = `<div class="notice">지금은 투표 시간이 아니에요. 선생님의 안내를 기다려 주세요.</div>`; return; }
  if (!teams.length) { body.innerHTML = `<div class="notice">모둠 명단을 준비하고 있어요.</div>`; return; }
  let done = null;
  try { done = localStorage.getItem(key); } catch (e) { /* 저장 불가 환경 */ }
  if (done) { drawDone(done); return; }

  const sources = teams.filter(t => t["사진"] && t["출처"]).map(t => escapeHtml(t["출처"]));
  const others = teams.filter(t => t["사진"] && t["다른출처"]).map(t => `${escapeHtml(t["이름"])}: ${escapeHtml(t["다른출처"])}`);
  body.innerHTML = `
    <form novalidate>
      <fieldset class="vt-teams">
        <legend>우수팀을 한 팀만 골라 주세요.</legend>
        ${teams.map((t, i) => `
          <label class="vt-card">
            <input type="radio" name="team" value="${i}">
            ${t["사진"]
              ? `<img src="img/vote/${escapeHtml(t["사진"])}" alt="${escapeHtml(t["이름"])} 유물 사진">`
              : `<span class="vt-nophoto">사진 준비 중</span>`}
            <span class="vt-name">${escapeHtml(t["이름"])}${t["반"] ? ` <small>(${escapeHtml(t["반"])})</small>` : ""}</span>
          </label>`).join("")}
      </fieldset>
      <div class="sf-msg" role="status" aria-live="polite"></div>
      <div class="vt-actions"><button type="submit" class="btn" ${canSend ? "" : "disabled"}>투표하기</button></div>
      ${sources.length ? `<p class="vt-source">유물 사진: 국립중앙박물관, 공공누리 제1유형(출처표시), 일부는 잘라 씀. ${sources.join(", ")}</p>` : ""}
      ${others.length ? `<p class="vt-source">${others.join("<br>")}</p>` : ""}
    </form>`;

  const form = body.querySelector("form");
  const btn = form.querySelector("button");
  const msg = form.querySelector(".sf-msg");
  const show = (error, text) => { msg.className = "sf-msg notice" + (error ? " error" : " rd-ok"); msg.textContent = text; };
  form.addEventListener("change", () => {
    btn.textContent = `${label(teams[form.elements.team.value])} 팀에 투표하기`;
    msg.className = "sf-msg"; msg.textContent = "";
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const team = teams[form.elements.team.value];
    if (!team) { show(true, "투표할 팀을 먼저 골라 주세요."); return; }
    if (!canSend || btn.disabled) return;
    btn.disabled = true;
    form.querySelector("fieldset").disabled = true;
    show(false, "투표를 보내는 중이에요…");
    try {
      await send(endpoint, {
        "종류": "활동지", "시트이름": vote["시트이름"], "항목": ["우수팀"],
        "답": { "우수팀": label(team) }, "사진": []
      });
      try { localStorage.setItem(key, label(team)); } catch (err) { /* 저장 불가 환경 */ }
      drawDone(label(team));
      body.querySelector(".vt-done").focus();
    } catch (err) {
      btn.disabled = false;
      form.querySelector("fieldset").disabled = false;
      show(true, "인터넷 연결이 끊겨 보내지 못했어요. 연결을 확인하고 다시 눌러 주세요.");
    }
  });
}

function sendVote(endpoint, data) {
  return fetch(endpoint, {
    method: "POST", mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(data)
  });
}

startPage("vote", async (main, site) => {
  const [vote, reading] = await Promise.all([loadData("vote.json"), loadData("reading.json")]);
  document.title = `${vote["제목"]} | ${site["사이트이름"] || "미술실"}`;
  renderVote(main, vote, reading["제출주소"], sendVote);
});
