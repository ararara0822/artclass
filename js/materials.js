/* 자료실: 단원·차시별 카드 + 캔바 슬라이드 */

/* 캔바 링크를 화면에 넣을 수 있는 주소(임베드 주소)로 바꿉니다.
   - 캔바 [공유 → 임베드]에서 복사한 링크나 <iframe> 코드: 화면 안에 슬라이드가 보입니다.
   - 짧은 링크(canva.com/d/...) 등 그 밖의 링크: '캔바에서 열기' 버튼만 보입니다. */
function canvaLinks(raw) {
  let text = String(raw || "").trim();
  if (!text) return { embed: null, open: null };

  const srcMatch = text.match(/src=["']([^"']+)["']/i);   // <iframe src="..."> 통째로 붙여 넣은 경우
  if (srcMatch) text = srcMatch[1];
  if (text.startsWith("//")) text = "https:" + text;
  if (!/^https?:\/\//i.test(text)) text = "https://" + text;

  let url;
  try { url = new URL(text); } catch (e) { return { embed: null, open: null }; }
  if (!/(^|\.)canva\.com$/i.test(url.hostname)) return { embed: null, open: url.href };

  // /design/디자인ID/(토큰/)view 형태인지 확인
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] === "design" && parts[1]) {
    const modeIndex = parts.findIndex((p, i) => i >= 2 && ["view", "edit", "watch"].includes(p));
    if (modeIndex !== -1) {
      const base = "https://www.canva.com/" + parts.slice(0, modeIndex).join("/") + "/view";
      return { embed: base + "?embed", open: base };
    }
  }
  return { embed: null, open: url.href };
}

function slideHtml(link, title) {
  const { embed, open } = canvaLinks(link);
  if (embed) {
    return `
      <div class="slide-frame">
        <iframe loading="lazy" src="${escapeHtml(embed)}" title="${escapeHtml(title)} 슬라이드"
                allowfullscreen allow="fullscreen"></iframe>
      </div>
      <div class="btn-row">
        <a class="btn secondary" href="${escapeHtml(open)}" target="_blank" rel="noopener">🔍 새 창에서 크게 보기</a>
      </div>`;
  }
  if (open) {
    return `
      <div class="slide-placeholder">
        <span class="icon" aria-hidden="true">${icon("computer")}</span>
        <span>버튼을 누르면 캔바에서 슬라이드가 열려요.</span>
        <a class="btn" href="${escapeHtml(open)}" target="_blank" rel="noopener">캔바에서 슬라이드 열기</a>
      </div>`;
  }
  return `
    <div class="slide-placeholder">
      <span class="icon" aria-hidden="true">${icon("hourglass")}</span>
      <span>슬라이드를 준비하고 있어요.</span>
    </div>`;
}

startPage("materials", async (main, site) => {
  const [lessonData, canvaData] = await Promise.all([loadData("lessons.json"), loadData("canva.json")]);
  const lessons = asList(lessonData["차시목록"]);
  const canva = asList(canvaData["캔바자료"]);
  const grades = gradeList(site);

  function cardHtml(lesson, grade) {
    const id = String(lesson["차시번호"] || "");
    const goals = asList(lesson["학습목표"]);
    // 같은 차시번호라도 학년이 다르면 다른 자료입니다.
    const slides = canva.filter(c => String(c["차시번호"]) === id && inGrade(c, grade));
    const slidesHtml = slides.length
      ? slides.map(s => `${s["제목"] ? `<strong>${escapeHtml(s["제목"])}</strong>` : ""}${slideHtml(s["링크"], lesson["제목"])}`).join("")
      : slideHtml("", lesson["제목"]);
    return `
      <article class="card lesson-card" id="lesson-${grade}-${escapeHtml(id)}">
        <div><span class="tag">${escapeHtml(id)}차시</span></div>
        <h3>${escapeHtml(lesson["제목"] || "제목 없음")}</h3>
        ${goals.length ? `
          <div class="goals">
            <strong>${icon("target")} 학습 목표</strong>
            <ol>${goals.map(g => `<li>${escapeHtml(g)}</li>`).join("")}</ol>
          </div>` : ""}
        ${slidesHtml}
      </article>`;
  }

  main.innerHTML = `
    <h1 class="page-title">${icon("books")} 자료실</h1>
    <p class="page-desc">먼저 내 학년을 고르고, 단원 버튼으로 원하는 단원만 골라 볼 수 있어요.</p>
    <div id="grade-tabs"></div>
    <div id="grade-body"></div>`;

  const body = document.getElementById("grade-body");

  function showGrade(grade) {
    const list = lessons.filter(l => inGrade(l, grade));
    if (!list.length) {
      body.innerHTML = `<div class="notice"><h2>아직 ${grade}학년 자료가 없어요</h2>
        <p>data/lessons.json에 <strong>"학년": ${grade}</strong>인 차시를 추가하면 여기에 나와요.</p></div>`;
      return;
    }
    const units = [...new Set(list.map(l => l["단원"] || "기타"))];
    body.innerHTML = `
      <div class="filter" role="group" aria-label="단원 고르기">
        ${["전체", ...units].map(u => `<button type="button" data-unit="${escapeHtml(u)}">${escapeHtml(u)}</button>`).join("")}
      </div>
      <div id="unit-list"></div>`;

    function showUnit(selected) {
      body.querySelector("#unit-list").innerHTML = units
        .filter(u => selected === "전체" || u === selected)
        .map(u => `
          <section>
            <h2 class="unit-title">${escapeHtml(u)}</h2>
            <div class="grid cols-2">
              ${list.filter(l => (l["단원"] || "기타") === u).map(l => cardHtml(l, grade)).join("")}
            </div>
          </section>`).join("");
      body.querySelectorAll(".filter button").forEach(b => {
        b.setAttribute("aria-pressed", String(b.dataset.unit === selected));
      });
    }
    body.querySelectorAll(".filter button").forEach(b => {
      b.addEventListener("click", () => showUnit(b.dataset.unit));
    });
    showUnit("전체");
  }

  setupGradeTabs(
    document.getElementById("grade-tabs"), grades,
    g => lessons.filter(l => inGrade(l, g)).length, "차시",
    showGrade
  );

  // 홈의 '수업 자료 보러 가기'로 들어오면 해당 차시 카드로 이동해 강조합니다.
  if (location.hash.startsWith("#lesson-")) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) {
      target.classList.add("highlight");
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
});
