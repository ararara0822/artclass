/* 활동지: 학년 탭 → 차시별 "활동지 작성하기" 버튼
   lessons.json의 각 차시에 적은 방식에 따라 다르게 열립니다.
   - 캔바   : 캔바 템플릿 링크를 새 창으로 엽니다. (학생이 사본을 만들어 작성)
   - 구글폼 : 버튼을 누르면 이 페이지 안에 구글 폼이 펼쳐집니다.
   - 패들렛 : 버튼을 누르면 이 페이지 안에 패들렛이 펼쳐집니다.
   PDF 내려받기 버튼은 "활동지PDF"에 파일 이름을 적었을 때만 함께 나옵니다. (선택 사항) */

const WORKSHEET_TYPES = {
  canva:  { label: "캔바",   badge: "🎨 캔바 템플릿", inline: false, hint: "새 창에서 캔바가 열려요. [템플릿 사용] 또는 [사본 만들기]를 누른 뒤 작성하세요." },
  form:   { label: "구글 폼", badge: "📋 구글 폼",     inline: true,  hint: "" },
  padlet: { label: "패들렛", badge: "📌 패들렛",      inline: true,  hint: "" },
  link:   { label: "링크",   badge: "🔗 링크",        inline: false, hint: "" }
};

startPage("worksheets", async (main, site) => {
  const lessonData = await loadData("lessons.json");
  const lessons = asList(lessonData["차시목록"]);
  const grades = gradeList(site);

  // 예전 이름("활동지")으로 적은 PDF도 그대로 인식합니다.
  const pdfOf = l => String(l["활동지PDF"] || l["활동지"] || "").trim();
  const linkOf = l => String(l["활동지링크"] || "").trim();
  const hasWorksheet = l => !!(pdfOf(l) || linkOf(l));

  function itemHtml(lesson, index) {
    const link = linkOf(lesson);
    const type = worksheetType(lesson["활동지방식"], link);
    const info = WORKSHEET_TYPES[type];
    const { embed, open } = toEmbedLink(link);
    const pdf = pdfOf(lesson);

    let writeBtn;
    if (!link || !open) {
      // 링크가 없을 때: PDF가 있으면 PDF 버튼만, 둘 다 없으면 "준비 중"
      writeBtn = pdf ? "" : `<span class="btn disabled" aria-disabled="true">활동지 준비 중</span>`;
    } else if (info.inline && embed) {
      writeBtn = `<button type="button" class="btn ws-toggle" data-index="${index}" aria-expanded="false"
                    aria-controls="ws-panel-${index}">✏️ 활동지 작성하기</button>`;
    } else {
      writeBtn = `<a class="btn" href="${escapeHtml(open)}" target="_blank" rel="noopener">✏️ 활동지 작성하기 ↗</a>`;
    }
    const pdfBtn = pdf
      ? `<a class="btn secondary" href="worksheets/${encodeURIComponent(pdf)}" download>📄 PDF 내려받기</a>`
      : "";

    return `
      <div class="card ws-item">
        <div class="ws-row">
          <div class="info">
            <span>
              <span class="tag">${escapeHtml(lesson["차시번호"])}차시</span>
              ${info && link ? `<span class="ws-badge ws-${type}">${info.badge}</span>` : ""}
            </span>
            <strong>${escapeHtml(lesson["제목"] || "")}</strong>
            ${info && info.hint && link ? `<small class="ws-hint">${info.hint}</small>` : ""}
          </div>
          <div class="btn-row ws-buttons">${writeBtn}${pdfBtn}</div>
        </div>
        ${info && info.inline && embed ? `
          <div class="ws-panel" id="ws-panel-${index}" hidden
               data-embed="${escapeHtml(embed)}" data-open="${escapeHtml(open)}"
               data-title="${escapeHtml((lesson["제목"] || "") + " 활동지")}"></div>` : ""}
      </div>`;
  }

  /* 구글 폼·패들렛: 버튼을 누를 때 처음으로 불러와 페이지 안에 펼칩니다. */
  function bindToggles(root) {
    root.querySelectorAll(".ws-toggle").forEach(btn => {
      btn.addEventListener("click", () => {
        const panel = root.querySelector(`#ws-panel-${btn.dataset.index}`);
        if (!panel) return;
        const opening = panel.hidden;
        if (opening && !panel.dataset.loaded) {
          panel.innerHTML = `
            <iframe class="ws-frame" src="${escapeHtml(panel.dataset.embed)}" title="${escapeHtml(panel.dataset.title)}"
                    allow="camera;microphone;clipboard-write" allowfullscreen></iframe>
            <div class="btn-row ws-panel-foot">
              <a class="btn secondary" href="${escapeHtml(panel.dataset.open)}" target="_blank" rel="noopener">🔍 새 창에서 크게 열기</a>
              <span class="ws-hint">화면이 보이지 않으면 '새 창에서 크게 열기'를 눌러 주세요.</span>
            </div>`;
          panel.dataset.loaded = "1";
        }
        panel.hidden = !opening;
        btn.setAttribute("aria-expanded", String(opening));
        btn.textContent = opening ? "▲ 활동지 접기" : "✏️ 활동지 작성하기";
        if (opening) panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  }

  main.innerHTML = `
    <h1 class="page-title">${icon("memo")} 활동지</h1>
    <p class="page-desc">내 학년을 고르고 <strong>활동지 작성하기</strong>를 눌러 보세요. 받은 PDF 활동지는 파일에 잘 모아 두세요!</p>
    <div id="grade-tabs"></div>
    <div id="grade-body"></div>`;

  const body = document.getElementById("grade-body");

  function showGrade(grade) {
    const list = lessons.filter(l => inGrade(l, grade));
    if (!list.length) {
      body.innerHTML = `<div class="notice"><h2>아직 ${grade}학년 활동지가 없어요</h2></div>`;
      return;
    }
    const units = [...new Set(list.map(l => l["단원"] || "기타"))];
    body.innerHTML = units.map(u => `
      <section>
        <h2 class="unit-title">${escapeHtml(u)}</h2>
        <div class="ws-list">
          ${list.filter(l => (l["단원"] || "기타") === u).map(l => itemHtml(l, lessons.indexOf(l))).join("")}
        </div>
      </section>`).join("");
    bindToggles(body);
  }

  setupGradeTabs(
    document.getElementById("grade-tabs"), grades,
    g => lessons.filter(l => inGrade(l, g) && hasWorksheet(l)).length, "개",
    showGrade
  );
});
