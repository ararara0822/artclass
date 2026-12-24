/* 홈 화면: 사이트 소개, 이번 주 수업, 메뉴 바로가기 */
startPage("home", async (main, site) => {
  const name = site["사이트이름"] || "미술실";
  // "이번주수업"은 학년별로 여러 개 넣을 수 있어요. (하나만 넣어도 됩니다.)
  const rawWeek = site["이번주수업"];
  const weeks = (Array.isArray(rawWeek) ? rawWeek : rawWeek ? [rawWeek] : []).filter(w => w && w["제목"]);

  // 사이트 이름에 's 가 있으면 뒷부분에 색을 입힙니다. (예: ARA's Art Class)
  const nameHtml = escapeHtml(name).replace(/^(.*?&#39;s\s+)(.+)$/, '$1<span>$2</span>');

  function weekCard(week, i) {
    const notes = asList(week["안내"]);
    const grade = gradeOf(week);
    const gradeTag = grade ? `<span class="grade-chip g${grade}">${grade}학년</span>` : "";
    const link = week["차시번호"]
      ? (grade
          ? `materials.html?grade=${grade}#lesson-${grade}-${encodeURIComponent(week["차시번호"])}`
          : `materials.html`)
      : "";
    return `
      <section class="card week" aria-labelledby="week-title-${i}">
        <div class="week-label">${gradeTag}${icon("pin")} 이번 주 수업${week["날짜"] ? " · " + escapeHtml(week["날짜"]) : ""}</div>
        <h2 id="week-title-${i}">${escapeHtml(week["제목"])}</h2>
        ${notes.length ? `<ul>${notes.map(n => `<li>${escapeHtml(n)}</li>`).join("")}</ul>` : ""}
        ${link ? `
          <div class="btn-row">
            <a class="btn" href="${link}">${icon("books")} 수업 자료 보러 가기</a>
          </div>` : ""}
      </section>`;
  }

  const weekHtml = weeks.length
    ? `<div class="week-grid ${weeks.length > 1 ? "multi" : ""}">${weeks.map(weekCard).join("")}</div>`
    : "";

  main.innerHTML = `
    <section class="hero">
      <span class="hero-badge">WELCOME ${icon("wave")}</span>
      <h1>${nameHtml}</h1>
      <p>${escapeHtml(site["사이트소개"] || "")}</p>
    </section>

    ${weekHtml}

    <h2>바로 가기</h2>
    <nav class="menu-grid" aria-label="메뉴 바로 가기">
      <a class="menu-btn c1" href="materials.html"><span class="icon" aria-hidden="true">${icon("books")}</span>자료실<small>차시별 수업 슬라이드</small></a>
      <a class="menu-btn c2" href="worksheets.html"><span class="icon" aria-hidden="true">${icon("memo")}</span>활동지<small>차시별 활동지 작성</small></a>
      <a class="menu-btn c3" href="gallery.html"><span class="icon" aria-hidden="true">${icon("picture")}</span>작품 갤러리<small>친구들 작품 감상</small></a>
      <a class="menu-btn c5" href="reading.html"><span class="icon" aria-hidden="true">${icon("openbook")}</span>독서 활동<small>미술 상식 UP 기록</small></a>
      <a class="menu-btn c4" href="quiz.html"><span class="icon" aria-hidden="true">${icon("question")}</span>퀴즈<small>배운 내용 확인</small></a>
    </nav>`;
});
