/* 작품 갤러리: 학년 탭 → 패들렛 보드 고르기 → 페이지 안에서 감상
   site.json의 "작품갤러리" → "보드목록"에 학년별 패들렛 보드를 적습니다. */
startPage("gallery", async (main, site) => {
  const g = site["작품갤러리"] || {};
  const title = g["제목"] || "작품 갤러리";
  const grades = gradeList(site);

  // 예전 방식("주소" 하나만 적은 경우)도 그대로 보여 줍니다.
  const boards = asList(g["보드목록"]).slice();
  if (!boards.length && g["주소"]) boards.push({ "제목": title, "주소": g["주소"] });
  const ready = b => !!toEmbedLink(b["주소"]).open;

  main.innerHTML = `
    <h1 class="page-title">${icon("picture")} ${escapeHtml(title)}</h1>
    <p class="page-desc">${escapeHtml(g["안내"] || "")}</p>
    <div id="grade-tabs"></div>
    <div id="grade-body"></div>`;

  const body = document.getElementById("grade-body");

  function emptyHtml(text) {
    return `
      <div class="card gallery-empty">
        <div class="icon" aria-hidden="true">${icon("picture")}</div>
        <h2>${text}</h2>
        <p>곧 이곳에서 친구들의 멋진 작품을 감상할 수 있어요!</p>
      </div>`;
  }

  function showGrade(grade) {
    const list = boards.filter(b => inGrade(b, grade) && ready(b));
    if (!list.length) {
      body.innerHTML = emptyHtml(`${grade}학년 작품 갤러리를 준비하고 있어요`);
      return;
    }
    body.innerHTML = `
      <div class="filter board-pick" role="group" aria-label="보드 고르기">
        ${list.map((b, i) => `<button type="button" data-i="${i}">${escapeHtml(b["제목"] || `보드 ${i + 1}`)}</button>`).join("")}
      </div>
      <div id="board-view"></div>`;

    function showBoard(i) {
      const b = list[i];
      const { embed, open } = toEmbedLink(b["주소"]);
      body.querySelector("#board-view").innerHTML = `
        ${b["설명"] ? `<p class="page-desc">${escapeHtml(b["설명"])}</p>` : ""}
        ${embed ? `<iframe class="gallery-frame" src="${escapeHtml(embed)}" title="${escapeHtml(b["제목"] || title)}"
                    allow="camera;microphone;geolocation;clipboard-write" allowfullscreen></iframe>` : ""}
        <div class="btn-row" style="margin-top:1rem">
          <a class="btn secondary" href="${escapeHtml(open)}" target="_blank" rel="noopener">🔍 새 창에서 크게 보기</a>
        </div>`;
      body.querySelectorAll(".board-pick button").forEach(btn => {
        btn.setAttribute("aria-pressed", String(Number(btn.dataset.i) === i));
      });
    }
    body.querySelectorAll(".board-pick button").forEach(btn => {
      btn.addEventListener("click", () => showBoard(Number(btn.dataset.i)));
    });
    showBoard(0);
  }

  setupGradeTabs(
    document.getElementById("grade-tabs"), grades,
    gr => boards.filter(b => inGrade(b, gr) && ready(b)).length, "개",
    showGrade
  );
});
