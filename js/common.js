/* =========================================================
   모든 페이지가 함께 쓰는 코드 (메뉴, 데이터 불러오기, 오류 안내)
   선생님은 이 파일을 고치지 않아도 됩니다.
   ========================================================= */

/* 3D 아이콘 (Microsoft Fluent Emoji 3D, MIT 라이선스)
   그림을 불러오지 못하면 같은 모양의 일반 이모지가 대신 나옵니다. */
const ICON_BASE = "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/";
const ICONS = {
  house:     ["House/3D/house_3d.png", "🏠"],
  books:     ["Books/3D/books_3d.png", "📚"],
  memo:      ["Memo/3D/memo_3d.png", "📝"],
  picture:   ["Framed%20picture/3D/framed_picture_3d.png", "🖼️"],
  question:  ["Red%20question%20mark/3D/red_question_mark_3d.png", "❓"],
  palette:   ["Artist%20palette/3D/artist_palette_3d.png", "🎨"],
  pin:       ["Pushpin/3D/pushpin_3d.png", "📌"],
  target:    ["Bullseye/3D/bullseye_3d.png", "🎯"],
  computer:  ["Desktop%20computer/3D/desktop_computer_3d.png", "🖥️"],
  hourglass: ["Hourglass%20done/3D/hourglass_done_3d.png", "⏳"],
  wave:      ["Waving%20hand/Default/3D/waving_hand_3d_default.png", "👋"],
  openbook:  ["Open%20book/3D/open_book_3d.png", "📖"],
  check:     ["Check%20mark%20button/3D/check_mark_button_3d.png", "✅"]
};
function icon(name) {
  const item = ICONS[name];
  if (!item) return "";
  return `<img class="icon3d" src="${ICON_BASE}${item[0]}" alt="" aria-hidden="true" data-emoji="${item[1]}"
    onerror="this.replaceWith(this.dataset.emoji)">`;
}

const MENU = [
  { page: "home",       href: "index.html",      icon: "house",    label: "홈" },
  { page: "materials",  href: "materials.html",  icon: "books",    label: "자료실" },
  { page: "worksheets", href: "worksheets.html", icon: "memo",     label: "활동지" },
  { page: "gallery",    href: "gallery.html",    icon: "picture",  label: "작품 갤러리", short: "갤러리" },
  { page: "reading",    href: "reading.html",    icon: "openbook", label: "독서 활동", short: "독서" },
  { page: "quiz",       href: "quiz.html",       icon: "question", label: "퀴즈" }
];

/* 글자를 화면에 안전하게 넣기 위해 특수문자를 바꿉니다. */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* data 폴더의 JSON 파일을 읽어 옵니다. 문제가 있으면 한국어로 알려 줍니다. */
async function loadData(fileName) {
  if (location.protocol === "file:") {
    throw new Error("FILE_PROTOCOL");
  }
  let response;
  try {
    // 주소 끝에 시간을 붙여서, 파일을 고친 뒤 항상 새 내용이 보이게 합니다.
    response = await fetch(`data/${fileName}?v=${Date.now()}`, { cache: "no-store" });
  } catch (e) {
    throw new Error(`data/${fileName} 파일을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.`);
  }
  if (!response.ok) {
    throw new Error(`data/${fileName} 파일을 찾을 수 없어요. 파일 이름과 위치(data 폴더 안)를 확인해 주세요.`);
  }
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`data/${fileName} 파일에 오타가 있어요.${findErrorLine(text, e)} 쉼표(,), 큰따옴표("), 괄호({ } [ ])가 빠지거나 남지 않았는지 확인해 주세요.`);
  }
}

/* JSON 오류가 몇째 줄 근처인지 찾아 줍니다. */
function findErrorLine(text, error) {
  const msg = String(error && error.message);
  let line = null;
  const lineMatch = msg.match(/line (\d+)/i);
  const posMatch = msg.match(/position (\d+)/i);
  const lineOf = index => text.slice(0, index).split("\n").length;
  if (lineMatch) {
    line = Number(lineMatch[1]);
  } else if (posMatch) {
    line = lineOf(Number(posMatch[1]));
  }
  if (line) return ` (${line}번째 줄 근처를 살펴보세요.)`;

  // 브라우저가 위치를 알려 주지 않으면, 자주 하는 실수를 직접 찾아봅니다.
  const extraComma = /,\s*[\]}]/.exec(text);                        // 마지막 항목 뒤에 쉼표가 남은 경우
  if (extraComma) return ` (${lineOf(extraComma.index)}번째 줄 끝에 쉼표(,)가 하나 더 있는 것 같아요.)`;
  const missingComma = /["\d\]}el]\s*\n\s*["{\[]/.exec(text);       // 줄 끝에 쉼표를 빠뜨린 경우
  if (missingComma) return ` (${lineOf(missingComma.index + 1)}번째 줄 끝에 쉼표(,)가 빠진 것 같아요.)`;
  return "";
}

/* 오류 안내 상자를 그립니다. */
function showError(container, error) {
  if (error && error.message === "FILE_PROTOCOL") {
    container.innerHTML = `
      <div class="notice error">
        <h2>잠깐! 이 방법으로는 자료가 보이지 않아요 🙂</h2>
        <p>HTML 파일을 더블클릭해서 열면 브라우저 보안 규칙 때문에 data 폴더의 내용을 읽을 수 없어요.</p>
        <p><strong>VS Code의 Live Server</strong>로 열거나, GitHub Pages에 올린 주소로 열어 주세요.
        자세한 방법은 <strong>사용설명서.md</strong>의 ‘① 내 컴퓨터에서 미리 보기’에 있어요.</p>
      </div>`;
    return;
  }
  container.innerHTML = `
    <div class="notice error">
      <h2>내용을 불러오지 못했어요</h2>
      <p>${escapeHtml(error && error.message ? error.message : error)}</p>
    </div>`;
  console.error(error);
}

/* 머리말(사이트 이름 + 메뉴)과 바닥글을 그립니다. */
function renderFrame(currentPage, site) {
  const name = (site && site["사이트이름"]) || "미술실";
  const header = document.getElementById("site-header");
  if (header) {
    header.className = "site-header";
    header.innerHTML = `
      <div class="container">
        <a class="logo" href="index.html"><span class="logo-icon">${icon("palette")}</span><span class="logo-text">${escapeHtml(name)}</span></a>
        <nav class="nav" aria-label="주 메뉴">
          ${MENU.map(m => `
            <a href="${m.href}" class="${m.page === currentPage ? "active" : ""}"
               ${m.page === currentPage ? 'aria-current="page"' : ""}>
              <span class="nav-icon" aria-hidden="true">${icon(m.icon)}</span><span class="nav-long">${m.label}</span><span class="nav-short">${m.short || m.label}</span>
            </a>`).join("")}
        </nav>
      </div>`;
  }
  const footer = document.getElementById("site-footer");
  if (footer) {
    footer.className = "site-footer";
    footer.innerHTML = `<div class="container">${escapeHtml((site && site["바닥글"]) || name)}</div>`;
  }
  const pageLabel = MENU.find(m => m.page === currentPage);
  document.title = pageLabel && currentPage !== "home" ? `${pageLabel.label} | ${name}` : name;
}

/* 각 페이지가 시작할 때 부르는 함수입니다.
   site.json을 먼저 읽고, 메뉴를 그린 뒤, 페이지별 내용을 그립니다. */
async function startPage(currentPage, renderContent) {
  const main = document.getElementById("content");
  let site = {};
  try {
    site = await loadData("site.json");
  } catch (error) {
    renderFrame(currentPage, null);
    showError(main, error);
    return;
  }
  renderFrame(currentPage, site);
  try {
    await renderContent(main, site);
  } catch (error) {
    showError(main, error);
  }
}

/* 배열이 아니면 빈 배열로 바꿔 줍니다. (데이터가 비어 있어도 화면이 깨지지 않게) */
function asList(value) {
  return Array.isArray(value) ? value : [];
}

/* ---------- 학년 탭 (1학년 / 2학년 / 3학년) ---------- */

/* 자료의 "학년" 값을 숫자로 읽습니다. 2, "2", "2학년" 모두 2로 읽어요. 비어 있으면 null. */
function gradeOf(item) {
  const raw = item && item["학년"] != null ? String(item["학년"]) : "";
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

/* 학년이 적혀 있지 않은 자료는 모든 학년 탭에 보여 줍니다. */
function inGrade(item, grade) {
  const g = gradeOf(item);
  return g === null || g === grade;
}

/* site.json의 "학년목록"을 읽습니다. 없으면 1, 2, 3학년. */
function gradeList(site) {
  const list = asList(site && site["학년목록"]).map(g => parseInt(String(g), 10)).filter(Number.isFinite);
  return list.length ? list : [1, 2, 3];
}

/* 처음 보여 줄 학년: 주소(?grade=2) → 마지막으로 본 학년 → 첫 학년 순서로 정합니다. */
function startGrade(grades) {
  const fromUrl = parseInt(new URLSearchParams(location.search).get("grade"), 10);
  if (grades.includes(fromUrl)) return fromUrl;
  let saved = NaN;
  try { saved = parseInt(localStorage.getItem("artclass-grade"), 10); } catch (e) { /* 저장 불가 환경 */ }
  if (grades.includes(saved)) return saved;
  return grades[0];
}

/* 고른 학년을 기억합니다. (이 기기 브라우저에만 학년 숫자 하나를 저장하며, 개인정보는 저장하지 않아요.) */
function rememberGrade(grade) {
  try { localStorage.setItem("artclass-grade", String(grade)); } catch (e) { /* 무시 */ }
  const url = new URL(location.href);
  url.searchParams.set("grade", grade);
  history.replaceState(null, "", url);
}

/* 학년 탭 버튼을 그립니다. countOf가 있으면 버튼 아래에 개수를 적어요. */
function gradeTabsHtml(grades, current, countOf, unit) {
  return `
    <div class="grade-tabs" role="tablist" aria-label="학년 고르기" style="grid-template-columns: repeat(${grades.length}, 1fr)">
      ${grades.map(g => `
        <button type="button" role="tab" class="grade-tab g${g}" data-grade="${g}" aria-selected="${g === current}">
          <span class="grade-num">${g}학년</span>
          ${countOf ? `<small>${countOf(g)}${unit || "개"}</small>` : ""}
        </button>`).join("")}
    </div>`;
}

/* 학년 탭을 화면에 붙이고, 누르면 onChange(학년)을 부릅니다. */
function setupGradeTabs(holder, grades, countOf, unit, onChange) {
  function select(grade) {
    rememberGrade(grade);
    holder.innerHTML = gradeTabsHtml(grades, grade, countOf, unit);
    holder.querySelectorAll(".grade-tab").forEach(b => {
      b.addEventListener("click", () => select(Number(b.dataset.grade)));
    });
    onChange(grade);
  }
  select(startGrade(grades));
}

/* ---------- 구글 폼·패들렛·캔바 링크 정리 ---------- */

/* 붙여 넣은 링크(또는 <iframe> 코드)를 정리해서
   embed: 페이지 안에 넣을 주소, open: 새 창으로 열 주소 를 돌려줍니다. */
function toEmbedLink(raw) {
  let text = String(raw || "").trim();
  if (!text) return { embed: "", open: "" };
  const srcMatch = text.match(/src=["']([^"']+)["']/i);   // <iframe src="..."> 통째로 붙여 넣은 경우
  if (srcMatch) text = srcMatch[1];
  if (text.startsWith("//")) text = "https:" + text;
  if (!/^https?:\/\//i.test(text)) text = "https://" + text;
  let url;
  try { url = new URL(text); } catch (e) { return { embed: "", open: "" }; }

  // 구글 폼 짧은 링크(forms.gle)는 페이지 안에 넣을 수 없어 새 창으로만 엽니다.
  if (/(^|\.)forms\.gle$/i.test(url.hostname)) return { embed: "", open: url.href };

  // 구글 폼: 주소 끝에 embedded=true가 있어야 화면 안에 보입니다.
  if (/(^|\.)docs\.google\.com$/i.test(url.hostname) && url.pathname.includes("/forms/")) {
    url.pathname = url.pathname.replace(/\/(edit|viewform)?$/, "/viewform");
    const open = new URL(url.href); open.searchParams.delete("embedded");
    url.searchParams.set("embedded", "true");
    return { embed: url.href, open: open.href };
  }
  return { embed: url.href, open: url.href };
}

/* 활동지 방식 이름을 알아듣기 쉽게 정리합니다. 비어 있으면 링크 주소로 짐작해요. */
function worksheetType(typeText, link) {
  const t = String(typeText || "").replace(/\s/g, "").toLowerCase();
  if (/캔바|canva/.test(t)) return "canva";
  if (/구글|폼|form|google/.test(t)) return "form";
  if (/패들렛|padlet/.test(t)) return "padlet";
  const l = String(link || "").toLowerCase();
  if (l.includes("canva.com")) return "canva";
  if (l.includes("docs.google.com/forms") || l.includes("forms.gle")) return "form";
  if (l.includes("padlet.")) return "padlet";
  return l ? "link" : "";
}
