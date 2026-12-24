/* 홈 화면: 사이트 소개, 이번 주 수업, 메뉴 바로가기 */
startPage("home", async (main, site) => {
  const name = site["사이트이름"] || "미술실";
  // "이번주수업"은 학년별로 여러 개 넣을 수 있어요. (하나만 넣어도 됩니다.)
  const rawWeek = site["이번주수업"];
  const weeks = (Array.isArray(rawWeek) ? rawWeek : rawWeek ? [rawWeek] : []).filter(w => w && w["제목"]);

  // QR 코드에 넣을 주소: site.json의 "사이트주소" (없으면 지금 보고 있는 사이트 주소)
  const siteUrl = String(site["사이트주소"] || (location.origin + location.pathname.replace(/[^\/]*$/, ""))).trim();
  const qrNote = site["QR안내"] || "휴대폰 카메라로 찍으면 사이트로 바로 들어와요!";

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

    <div class="home-tabs" role="tablist" aria-label="홈 메뉴">
      <button type="button" class="home-tab" role="tab" id="tab-menu" aria-controls="panel-menu">${icon("house")} 바로 가기</button>
      <button type="button" class="home-tab" role="tab" id="tab-qr" aria-controls="panel-qr">${icon("phone")} QR 코드</button>
    </div>

    <section id="panel-menu" role="tabpanel" aria-labelledby="tab-menu">
      <nav class="menu-grid" aria-label="메뉴 바로 가기">
        <a class="menu-btn c1" href="materials.html"><span class="icon" aria-hidden="true">${icon("books")}</span>수업 자료<small>주제별 프레젠테이션 · 활동지 · 퀴즈</small></a>
        <a class="menu-btn c3" href="gallery.html"><span class="icon" aria-hidden="true">${icon("picture")}</span>작품 갤러리<small>친구들 작품 감상</small></a>
        <a class="menu-btn c5" href="reading.html"><span class="icon" aria-hidden="true">${icon("openbook")}</span>독서 활동<small>미술 상식 UP 기록</small></a>
      </nav>
    </section>

    <section id="panel-qr" role="tabpanel" aria-labelledby="tab-qr" hidden>
      <div class="card qr-card">
        <div class="qr-box" id="qr-small"></div>
        <div class="qr-info">
          <h2>${icon("phone")} 사이트 바로 들어오기</h2>
          <p>${escapeHtml(qrNote)}</p>
          <p class="qr-url">${escapeHtml(siteUrl)}</p>
          <div class="btn-row">
            <button type="button" class="btn" id="qr-zoom">🔍 크게 보기</button>
          </div>
        </div>
      </div>
    </section>

    <div class="qr-overlay" id="qr-overlay" hidden role="dialog" aria-modal="true" aria-label="QR 코드 크게 보기">
      <button type="button" class="qr-close" id="qr-close" aria-label="닫기">✕ 닫기</button>
      <div class="qr-big-wrap">
        <div class="qr-box qr-big" id="qr-big"></div>
        <p class="qr-big-name">${escapeHtml(name)}</p>
        <p class="qr-big-note">${escapeHtml(qrNote)}</p>
        <p class="qr-big-url">${escapeHtml(siteUrl)}</p>
      </div>
    </div>`;

  /* ---------- 탭 (바로 가기 / QR 코드) ---------- */
  const tabs = { menu: main.querySelector("#tab-menu"), qr: main.querySelector("#tab-qr") };
  const panels = { menu: main.querySelector("#panel-menu"), qr: main.querySelector("#panel-qr") };
  function selectTab(key) {
    Object.keys(tabs).forEach(k => {
      const on = k === key;
      tabs[k].classList.toggle("active", on);
      tabs[k].setAttribute("aria-selected", on ? "true" : "false");
      panels[k].hidden = !on;
    });
  }
  tabs.menu.addEventListener("click", () => { selectTab("menu"); history.replaceState(null, "", location.pathname + location.search); });
  tabs.qr.addEventListener("click", () => { selectTab("qr"); history.replaceState(null, "", "#qr"); });
  selectTab(location.hash === "#qr" ? "qr" : "menu");

  /* ---------- QR 코드 그리기 (주소는 data/site.json의 "사이트주소") ---------- */
  function drawQr(holder) {
    if (typeof qrcode !== "function") {
      holder.innerHTML = `<p class="ws-hint">QR 코드를 만들지 못했어요. 인터넷 연결을 확인해 주세요.</p>`;
      return;
    }
    const qr = qrcode(0, "M");
    qr.addData(siteUrl);
    qr.make();
    holder.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true, alt: siteUrl + " QR 코드" });
  }
  drawQr(main.querySelector("#qr-small"));

  /* ---------- 크게 보기 (화면 가득, 전체 화면) ---------- */
  const overlay = main.querySelector("#qr-overlay");
  const zoomBtn = main.querySelector("#qr-zoom");
  function openBig() {
    drawQr(overlay.querySelector("#qr-big"));
    overlay.hidden = false;
    document.body.classList.add("no-scroll");
    if (overlay.requestFullscreen) overlay.requestFullscreen().catch(() => {});
    overlay.querySelector("#qr-close").focus();
  }
  function closeBig() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    document.body.classList.remove("no-scroll");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    zoomBtn.focus();
  }
  zoomBtn.addEventListener("click", openBig);
  overlay.querySelector("#qr-close").addEventListener("click", closeBig);
  overlay.addEventListener("click", e => { if (e.target === overlay) closeBig(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeBig(); });
  // 전체 화면에서 Esc로 빠져나오면 크게 보기도 닫습니다.
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) closeBig(); });
});

