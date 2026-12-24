/* 수업 자료: 학년 탭 → 주제 폴더 → 폴더 안(프레젠테이션 · 활동지 · 퀴즈)
   - 폴더는 lessons.json의 "주제"가 같은 차시끼리 묶입니다. (예전 이름 "단원"도 읽어요)
   - 프레젠테이션은 canva.json, 퀴즈는 quiz.json에서 "학년"과 "주제"로 찾아 붙입니다.
   - 주소 끝에 #topic=주제이름 이 붙어서, 뒤로 가기 버튼으로 폴더 목록에 돌아갈 수 있어요. */

/* ---------- 프레젠테이션 (캔바) ---------- */

/* 캔바 링크를 화면에 넣을 수 있는 주소(임베드 주소)로 바꿉니다.
   - /design/디자인ID/보기코드/view 형태 또는 <iframe> 코드: 화면 안에 슬라이드가 보입니다.
   - 짧은 링크(canva.com/d/...) 등 그 밖의 링크: '캔바에서 열기' 버튼만 보입니다. */
function canvaLinks(raw) {
  let text = String(raw || "").trim();
  if (!text) return { embed: null, open: null };

  const srcMatch = text.match(/src=["']([^"']+)["']/i);
  if (srcMatch) text = srcMatch[1];
  if (text.startsWith("//")) text = "https:" + text;
  if (!/^https?:\/\//i.test(text)) text = "https://" + text;

  let url;
  try { url = new URL(text); } catch (e) { return { embed: null, open: null }; }
  if (!/(^|\.)canva\.com$/i.test(url.hostname)) return { embed: null, open: url.href };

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

/* ---------- 활동지 ---------- */
/* lessons.json의 "활동지방식"에 따라 다르게 열립니다.
   캔바: 새 창 / 구글폼·패들렛: 이 페이지 안에 펼침 / PDF: "활동지PDF"를 적었을 때만 내려받기 버튼 */
const WORKSHEET_TYPES = {
  canva:  { badge: "🎨 캔바 템플릿", inline: false, hint: "새 창에서 캔바가 열려요. [템플릿 사용] 또는 [사본 만들기]를 누른 뒤 작성하세요." },
  form:   { badge: "📋 구글 폼",     inline: true,  hint: "" },
  padlet: { badge: "📌 패들렛",      inline: true,  hint: "" },
  link:   { badge: "🔗 링크",        inline: false, hint: "" },
  site:   { badge: "✏️ 사이트에서 작성", inline: true, hint: "" }
};
// 사이트 활동지(data/forms.json)와 제출 주소 — 페이지를 열 때 채워집니다.
let SITE_FORMS = {};
let SUBMIT_URL = "";
const pdfOf = l => String(l["활동지PDF"] || l["활동지"] || "").trim();
const linkOf = l => String(l["활동지링크"] || "").trim();
const hasWorksheet = l => !!(pdfOf(l) || linkOf(l));

/* 참고 링크: lessons.json의 "참고링크" [{ "이름", "주소", "설명" }] → 프레젠테이션 아래에 새 창 링크로 보여 줍니다. */
function refLinksHtml(lesson) {
  const links = asList(lesson["참고링크"])
    .filter(x => x && /^https?:\/\//i.test(String(x["주소"] || "").trim()));
  if (!links.length) return "";
  return `
    <div class="ref-links">
      ${links.map(x => `
        <a class="ref-link" href="${escapeHtml(String(x["주소"]).trim())}" target="_blank" rel="noopener">
          <span class="ref-icon" aria-hidden="true">🔗</span>
          <span class="ref-text">
            <strong>${escapeHtml(x["이름"] || x["주소"])} ↗</strong>
            ${x["설명"] ? `<small>${escapeHtml(x["설명"])}</small>` : ""}
          </span>
        </a>`).join("")}
    </div>`;
}

function worksheetHtml(lesson, key) {
  const link = linkOf(lesson);
  const pdf = pdfOf(lesson);
  const type = worksheetType(lesson["활동지방식"], link);
  const info = WORKSHEET_TYPES[type];
  // 사이트 활동지: 링크 칸에 적은 이름으로 forms.json에서 찾습니다.
  const siteForm = type === "site" && SITE_FORMS[link] ? link : "";
  const { embed, open } = type === "site"
    ? { embed: siteForm ? "site" : "", open: siteForm ? "site" : "" }
    : toEmbedLink(link);

  let writeBtn;
  if (type === "site" && !siteForm) {
    writeBtn = `<span class="btn disabled" aria-disabled="true">활동지 준비 중</span>`;
  } else if (!link || !open) {
    writeBtn = pdf ? "" : `<span class="btn disabled" aria-disabled="true">활동지 준비 중</span>`;
  } else if (info && info.inline && embed) {
    writeBtn = `<button type="button" class="btn ws-toggle" data-key="${key}" aria-expanded="false"
                  aria-controls="ws-panel-${key}">✏️ 활동지 작성하기</button>`;
  } else {
    writeBtn = `<a class="btn" href="${escapeHtml(open)}" target="_blank" rel="noopener">✏️ 활동지 작성하기 ↗</a>`;
  }
  const pdfBtn = pdf
    ? `<a class="btn secondary" href="worksheets/${encodeURIComponent(pdf)}" download>📄 PDF 내려받기</a>` : "";

  return `
    <div class="part ws-part">
      <div class="btn-row ws-buttons">${writeBtn}${pdfBtn}</div>
      ${info && info.inline && embed ? `
        <div class="ws-panel" id="ws-panel-${key}" hidden ${siteForm ? `data-form="${escapeHtml(siteForm)}"` : ""}
             data-embed="${escapeHtml(embed)}" data-open="${escapeHtml(open)}"
             data-title="${escapeHtml((lesson["제목"] || "") + " 활동지")}"></div>` : ""}
    </div>`;
}

/* 구글 폼·패들렛: 버튼을 처음 누를 때 불러와 페이지 안에 펼칩니다. */
function bindWorksheetToggles(root) {
  root.querySelectorAll(".ws-toggle").forEach(btn => {
    btn.addEventListener("click", () => {
      const panel = root.querySelector(`#ws-panel-${btn.dataset.key}`);
      if (!panel) return;
      const opening = panel.hidden;
      if (opening && !panel.dataset.loaded && panel.dataset.form) {
        renderSiteForm(panel, SITE_FORMS[panel.dataset.form], SUBMIT_URL, btn.dataset.key);
        panel.dataset.loaded = "1";
      } else if (opening && !panel.dataset.loaded) {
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

/* ---------- 퀴즈 (점수는 화면에만 보이고 저장하지 않습니다) ---------- */
function runQuiz(box, quiz, onExit) {
  const questions = asList(quiz["문제들"]);
  let index = 0;
  let score = 0;
  const top = () => box.scrollIntoView({ behavior: "smooth", block: "start" });

  function showQuestion() {
    const q = questions[index];
    const choices = asList(q["보기"]);
    const answer = Number(q["정답"]);
    const answerOk = Number.isInteger(answer) && answer >= 1 && answer <= choices.length;

    box.innerHTML = `
      <div class="quiz-box">
        <h2>${icon("question")} ${escapeHtml(quiz["퀴즈이름"] || "퀴즈")}</h2>
        <div class="q-meta"><span>${index + 1} / ${questions.length}번 문제</span><span>맞힌 문제 ${score}개</span></div>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${questions.length}" aria-valuenow="${index}">
          <div style="width:${(index / questions.length) * 100}%"></div>
        </div>
        <div class="card">
          <p class="question">Q${index + 1}. ${escapeHtml(q["문제"])}</p>
          ${answerOk ? "" : `<div class="notice error" style="margin-bottom:1rem">이 문제의 '정답' 번호를 확인해 주세요. (1부터 ${choices.length} 사이의 숫자여야 해요)</div>`}
          <div class="choices">
            ${choices.map((c, i) => `
              <button type="button" class="choice" data-no="${i + 1}">
                <span class="num">${i + 1}</span><span>${escapeHtml(c)}</span>
              </button>`).join("")}
          </div>
          <div class="feedback-holder" aria-live="polite"></div>
          <div class="btn-row next-row" hidden>
            <button type="button" class="btn next-btn">${index + 1 < questions.length ? "다음 문제 ➜" : "결과 보기 🎉"}</button>
          </div>
        </div>
        <div class="btn-row" style="margin-top:1rem">
          <button type="button" class="btn secondary quit-btn">← 그만 풀기</button>
        </div>
      </div>`;

    box.querySelectorAll(".choice").forEach(btn => {
      btn.addEventListener("click", () => {
        const picked = Number(btn.dataset.no);
        const correct = picked === answer;
        if (correct) score++;
        box.querySelectorAll(".choice").forEach(b => {
          b.disabled = true;
          const no = Number(b.dataset.no);
          if (no === answer) b.classList.add("correct");
          else if (no === picked) b.classList.add("wrong");
        });
        const explain = q["해설"] ? `<div>${escapeHtml(q["해설"])}</div>` : "";
        box.querySelector(".feedback-holder").innerHTML = correct
          ? `<div class="feedback ok"><strong>⭕ 정답이에요!</strong>${explain}</div>`
          : `<div class="feedback no"><strong>❌ 아쉬워요! 정답은 ${answerOk ? answer + "번" : "(정답 미설정)"}이에요.</strong>${explain}</div>`;
        box.querySelector(".q-meta span:last-child").textContent = `맞힌 문제 ${score}개`;
        box.querySelector(".next-row").hidden = false;
        box.querySelector(".next-btn").focus();
      });
    });
    box.querySelector(".next-btn").addEventListener("click", () => {
      index++;
      if (index < questions.length) showQuestion(); else showResult();
    });
    box.querySelector(".quit-btn").addEventListener("click", onExit);
    top();
  }

  function showResult() {
    const total = questions.length;
    const rate = score / total;
    const message =
      rate === 1 ? "모두 맞혔어요! 완벽해요 🏆" :
      rate >= 0.8 ? "아주 잘했어요! 👏" :
      rate >= 0.5 ? "좋아요! 틀린 문제의 해설을 다시 살펴봐요 💪" :
      "괜찮아요! 프레젠테이션으로 복습하고 다시 도전해 봐요 📚";
    box.innerHTML = `
      <div class="quiz-box">
        <div class="card result">
          <h2>${escapeHtml(quiz["퀴즈이름"] || "퀴즈")} 결과</h2>
          <div class="big">${score} / ${total}</div>
          <p style="font-size:1.25rem;font-weight:700">${message}</p>
          <div class="btn-row">
            <button type="button" class="btn retry-btn">🔄 다시 풀기</button>
            <button type="button" class="btn secondary back-btn">폴더로 돌아가기</button>
          </div>
        </div>
      </div>`;
    box.querySelector(".retry-btn").addEventListener("click", () => runQuiz(box, quiz, onExit));
    box.querySelector(".back-btn").addEventListener("click", onExit);
    top();
  }

  showQuestion();
}

/* ---------- 페이지 ---------- */
/* 화면 단계: 대주제 폴더 목록 → 대주제 폴더(소주제 폴더들 + 대주제 퀴즈) → 소주제 폴더(차시별 프레젠테이션·활동지 + 소주제 퀴즈)
   주소 끝: #topic=대주제  또는  #topic=대주제&sub=소주제  (뒤로 가기 버튼으로 한 단계씩 돌아갑니다) */
startPage("materials", async (main, site) => {
  const [lessonData, canvaData, quizData, formData, readingData] = await Promise.all([
    loadData("lessons.json"), loadData("canva.json"), loadData("quiz.json"),
    loadData("forms.json"), loadData("reading.json")
  ]);
  SITE_FORMS = (formData && formData["활동지목록"]) || {};
  SUBMIT_URL = String((readingData && readingData["제출주소"]) || "").trim();
  const lessons = asList(lessonData["차시목록"]);
  const canva = asList(canvaData["캔바자료"]);
  const quizzes = asList(quizData["퀴즈목록"]).filter(q => asList(q["문제들"]).length);
  const grades = gradeList(site);

  const topicOf = item => String(item["주제"] || item["단원"] || "기타").trim();
  // 소주제가 비어 있으면 차시 제목이 소주제 폴더 이름이 됩니다.
  const subOf = item => String(item["소주제"] || item["제목"] || "기타").trim();
  const lessonsIn = (grade, topic, sub) => lessons.filter(l =>
    inGrade(l, grade) && topicOf(l) === topic && (sub === undefined || subOf(l) === sub));
  const quizzesIn = (grade, topic, sub) => quizzes.filter(q =>
    inGrade(q, grade) && topicOf(q) === topic && String(q["소주제"] || "").trim() === (sub || ""));
  const allQuizzesIn = (grade, topic) => quizzes.filter(q => inGrade(q, grade) && topicOf(q) === topic);
  const topicsOf = grade => [...new Set(lessons.filter(l => inGrade(l, grade)).map(topicOf))];
  const subsOf = (grade, topic) => [...new Set(lessonsIn(grade, topic).map(subOf))];
  const slidesOf = (lesson, grade) =>
    canva.filter(c => String(c["차시번호"]) === String(lesson["차시번호"] || "") && inGrade(c, grade));
  const countSlides = ls => ls.filter(l => slidesOf(l, grade).length).length;

  main.innerHTML = `
    <h1 class="page-title">${icon("books")} 수업 자료</h1>
    <p class="page-desc" id="page-desc"></p>
    <div id="grade-tabs"></div>
    <div id="grade-body"></div>`;
  const body = main.querySelector("#grade-body");
  const desc = main.querySelector("#page-desc");
  let grade = null;

  const readHash = () => {
    const p = new URLSearchParams(location.hash.slice(1));
    return { topic: p.get("topic") || "", sub: p.get("sub") || "" };
  };
  const hashFor = (topic, sub) =>
    "#topic=" + encodeURIComponent(topic) + (sub ? "&sub=" + encodeURIComponent(sub) : "");

  const metaHtml = (ls, qz) => `
    <span class="topic-meta">
      <span>${icon("computer")} 프레젠테이션 ${countSlides(ls)}</span>
      <span>${icon("memo")} 활동지 ${ls.filter(hasWorksheet).length}</span>
      <span>${icon("question")} 퀴즈 ${qz}</span>
    </span>`;

  function crumbs(topic, sub) {
    return `
      <nav class="crumbs" aria-label="현재 위치">
        <a href="${sub ? hashFor(topic) : "#"}" class="btn secondary crumb-back">← ${sub ? escapeHtml(topic) : "주제 목록"}</a>
        <span class="crumb-now">
          <a href="#">📁 ${grade}학년</a> ›
          ${sub ? `<a href="${hashFor(topic)}">${escapeHtml(topic)}</a> › <span>📂 ${escapeHtml(sub)}</span>`
                : `<span>📂 ${escapeHtml(topic)}</span>`}
        </span>
      </nav>`;
  }

  /* 퀴즈 목록(+ 그 자리에서 풀기) */
  function mountQuizzes(holder, list, area) {
    function draw() {
      holder.innerHTML = list.length ? `
        <div class="grid cols-2">
          ${list.map((q, i) => `
            <button type="button" class="card quiz-pick" data-i="${i}">
              <span class="count">문제 ${asList(q["문제들"]).length}개</span>
              <span class="quiz-title">${escapeHtml(q["퀴즈이름"] || `퀴즈 ${i + 1}`)}</span>
              <span>${escapeHtml(q["설명"] || "")}</span>
            </button>`).join("")}
        </div>`
        : `<p class="ws-hint">이 주제의 퀴즈를 준비하고 있어요.</p>`;
      holder.querySelectorAll(".quiz-pick").forEach(b => {
        b.addEventListener("click", () => runQuiz(holder, list[Number(b.dataset.i)], () => {
          draw();
          area.scrollIntoView({ behavior: "smooth", block: "start" });
        }));
      });
    }
    draw();
  }

  /* 1) 대주제 폴더 목록 */
  function showTopics() {
    desc.textContent = "내 학년을 고르고, 공부할 주제 폴더를 눌러 보세요. 폴더 안에 차시별 소주제 폴더가 들어 있어요.";
    const topics = topicsOf(grade);
    if (!topics.length) {
      body.innerHTML = `<div class="notice"><h2>아직 ${grade}학년 자료가 없어요</h2>
        <p>data/lessons.json에 <strong>"학년": ${grade}</strong>인 차시를 추가하면 여기에 나와요.</p></div>`;
      return;
    }
    body.innerHTML = `
      <div class="topic-grid">
        ${topics.map((t, i) => `
          <a class="topic-card t${i % 5}" href="${hashFor(t)}">
            <span class="topic-icon" aria-hidden="true">📁</span>
            <span class="topic-name">${escapeHtml(t)}</span>
            <span class="topic-sub">소주제 폴더 ${subsOf(grade, t).length}개</span>
            ${metaHtml(lessonsIn(grade, t), allQuizzesIn(grade, t).length)}
          </a>`).join("")}
      </div>`;
  }

  /* 2) 대주제 폴더 안: 소주제 폴더들 + 대주제 전체 퀴즈 */
  function showTopic(topic) {
    const subs = subsOf(grade, topic);
    if (!subs.length) { history.replaceState(null, "", location.pathname + location.search); showTopics(); return; }
    const qz = quizzesIn(grade, topic, "");
    desc.textContent = "소주제 폴더를 열어 프레젠테이션을 보고 활동지를 작성해요. 다 배우면 아래 퀴즈로 복습해요.";
    body.innerHTML = `
      ${crumbs(topic)}
      <div class="topic-grid sub-grid">
        ${subs.map((s, i) => {
          const ls = lessonsIn(grade, topic, s);
          const nums = ls.map(l => l["차시번호"]).filter(Boolean).join(" · ");
          return `
            <a class="topic-card sub-card t${(i + 1) % 5}" href="${hashFor(topic, s)}">
              <span class="topic-icon" aria-hidden="true">📂</span>
              ${nums ? `<span class="tag">${escapeHtml(nums)}차시</span>` : ""}
              <span class="topic-name">${escapeHtml(s)}</span>
              ${metaHtml(ls, quizzesIn(grade, topic, s).length)}
            </a>`;
        }).join("")}
      </div>
      ${qz.length ? `
        <section class="card quiz-part" id="quiz-area">
          <div class="part-head"><strong>${icon("question")} ${escapeHtml(topic)} 정리 퀴즈</strong></div>
          <div id="quiz-holder"></div>
        </section>` : ""}`;
    if (qz.length) mountQuizzes(body.querySelector("#quiz-holder"), qz, body.querySelector("#quiz-area"));
    window.scrollTo({ top: 0 });
  }

  /* 3) 소주제 폴더 안: 차시별 프레젠테이션 + 활동지, 소주제 퀴즈 */
  function showSub(topic, sub) {
    const ls = lessonsIn(grade, topic, sub);
    if (!ls.length) { history.replaceState(null, "", location.pathname + location.search + hashFor(topic)); showTopic(topic); return; }
    const qz = quizzesIn(grade, topic, sub);
    desc.textContent = "프레젠테이션을 보고 활동지를 작성해 보세요.";
    body.innerHTML = `
      ${crumbs(topic, sub)}
      <div class="folder-body">
        ${ls.map(l => {
          const id = String(l["차시번호"] || "");
          const goals = asList(l["학습목표"]);
          const slides = slidesOf(l, grade);
          return `
            <article class="card lesson-card" id="lesson-${grade}-${escapeHtml(id)}">
              <div><span class="tag">${escapeHtml(id)}차시</span></div>
              <h2 class="lesson-title">${escapeHtml(l["제목"] || "제목 없음")}</h2>
              ${goals.length ? `
                <div class="goals">
                  <strong>${icon("target")} 학습 목표</strong>
                  <ol>${goals.map(g => `<li>${escapeHtml(g)}</li>`).join("")}</ol>
                </div>` : ""}
              <div class="part">
                <div class="part-head"><strong>${icon("computer")} 프레젠테이션</strong></div>
                ${slides.length
                  ? slides.map(s => `${s["제목"] ? `<strong>${escapeHtml(s["제목"])}</strong>` : ""}${slideHtml(s["링크"], l["제목"])}`).join("")
                  : slideHtml("", l["제목"])}
              </div>
              ${refLinksHtml(l)}
              ${worksheetHtml(l, lessons.indexOf(l))}
            </article>`;
        }).join("")}
        ${qz.length ? `
          <section class="card quiz-part" id="quiz-area">
            <div class="part-head"><strong>${icon("question")} 퀴즈로 복습하기</strong></div>
            <div id="quiz-holder"></div>
          </section>` : ""}
      </div>`;
    bindWorksheetToggles(body);
    if (qz.length) mountQuizzes(body.querySelector("#quiz-holder"), qz, body.querySelector("#quiz-area"));
    window.scrollTo({ top: 0 });
  }

  function render() {
    const { topic, sub } = readHash();
    if (topic && sub) showSub(topic, sub);
    else if (topic) showTopic(topic);
    else showTopics();
  }

  // 홈의 '수업 자료 보러 가기'(#lesson-학년-차시번호)로 들어오면 그 차시가 든 소주제 폴더를 열고 강조합니다.
  let jumpTo = "";
  const lessonHash = location.hash.match(/^#lesson-(\d+)-(.+)$/);
  if (lessonHash) {
    const g = Number(lessonHash[1]);
    const lesson = lessons.find(l => inGrade(l, g) && String(l["차시번호"]) === decodeURIComponent(lessonHash[2]));
    if (lesson) {
      jumpTo = `lesson-${g}-${lesson["차시번호"]}`;
      history.replaceState(null, "", `${location.pathname}?grade=${g}${hashFor(topicOf(lesson), subOf(lesson))}`);
    }
  }

  window.addEventListener("hashchange", render);
  setupGradeTabs(
    main.querySelector("#grade-tabs"), grades,
    g => topicsOf(g).length, "개 주제",
    g => {
      const changed = grade !== null && grade !== g;
      grade = g;
      // 학년을 바꾸면 주제 목록으로 돌아갑니다.
      if (changed && readHash().topic) history.replaceState(null, "", location.pathname + location.search);
      render();
    }
  );

  if (jumpTo) {
    const target = document.getElementById(jumpTo);
    if (target) {
      target.classList.add("highlight");
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
});
