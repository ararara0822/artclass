/**
 * ARA's Art Class · 사이트 → 구글 시트 저장 코드
 *   ① 독서 활동  → "독서활동" 탭
 *   ② 사이트 활동지(data/forms.json) → 활동지마다 정한 탭 (예: "국중박 작품조사")
 *      사진은 내 드라이브 "ARA 활동지 사진/탭이름" 폴더에 저장되고, 시트에는 사진 링크가 남습니다.
 *
 * 사용법 (사용설명서.md의 "독서 활동 구글 시트 연결하기" 참고)
 * 1) 응답을 모을 구글 시트에서 [확장 프로그램] → [Apps Script]를 엽니다.
 * 2) 원래 있던 코드를 모두 지우고 이 파일 내용을 통째로 붙여 넣은 뒤 저장(💾)합니다.
 * 3) [배포] → [새 배포] → 유형 ⚙️ [웹 앱]
 *      - 다음 사용자 인증 정보로 실행: 나
 *      - 액세스 권한이 있는 사용자: 모든 사용자
 *    → [배포] → 권한 허용 → 나온 "웹 앱 URL"(…/exec)을 복사합니다.
 * 4) 사이트의 data/reading.json "제출주소"에 그 주소를 붙여 넣습니다. (활동지도 같은 주소를 씁니다)
 *
 * 코드를 고친 뒤에는 [배포] → [배포 관리] → ✏️ → 버전 "새 버전" → [배포]를 눌러야 반영됩니다.
 */

const SHEET_NAME = "독서활동";
const PHOTO_ROOT = "ARA 활동지 사진";
const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;   // 사진 한 장 최대 4MB (사이트에서 줄여서 보냅니다)
const MAX_SHEETS = 40;                     // 탭이 끝없이 늘어나지 않게

// 독서 활동: 시트 첫 줄 제목 ← 사이트에서 보내는 이름
const COLUMNS = [
  ["제출 시각", null],
  ["학번", "학번"],
  ["이름", "이름"],
  ["도서명", "도서명"],
  ["회차", "회차"],
  ["독서 날짜", "독서날짜"],
  ["시작 쪽", "시작쪽"],
  ["끝 쪽", "끝쪽"],
  ["중요 정보 1", "정보1"],
  ["중요 정보 2", "정보2"],
  ["중요 정보 3", "정보3"],
  ["미술 용어", "용어"],
  ["용어 정의", "정의"],
  ["One Pick 작품명", "작품명"],
  ["인상 깊은 이유", "이유"]
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // 여러 학생이 동시에 보내도 줄이 섞이지 않게
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (data["종류"] === "독서활동") return saveReading_(data);
    if (data["종류"] === "활동지") return saveWorksheet_(data);
    return reply_({ ok: false, error: "알 수 없는 요청" });
  } catch (err) {
    return reply_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ① 독서 활동 */
function saveReading_(data) {
  if (!/^\d{5}$/.test(String(data["학번"] || ""))) return reply_({ ok: false, error: "학번 형식 오류" });
  const sheet = sheetWithHeader_(SHEET_NAME, COLUMNS.map(c => c[0]));
  sheet.appendRow(COLUMNS.map(([, key]) => key === null ? new Date() : clean_(data[key])));
  return reply_({ ok: true });
}

/* ② 사이트 활동지: { 시트이름, 항목: ["학번", "이름", ...], 답: { 항목: 값 }, 사진: [{ 항목, 이름, 형식, 데이터(base64) }] } */
function saveWorksheet_(data) {
  const tab = String(data["시트이름"] || "").replace(/[\[\]\*\?\/\\:]/g, " ").trim().slice(0, 40);
  const labels = (Array.isArray(data["항목"]) ? data["항목"] : []).map(l => String(l).slice(0, 100)).slice(0, 60);
  const answers = data["답"] || {};
  if (!tab || !labels.length) return reply_({ ok: false, error: "활동지 정보가 없습니다" });

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName(tab) && ss.getSheets().length >= MAX_SHEETS) return reply_({ ok: false, error: "탭이 너무 많습니다" });

  // 사진 저장 → 항목별 링크 모으기
  const photos = Array.isArray(data["사진"]) ? data["사진"].slice(0, MAX_PHOTOS) : [];
  const links = {};
  if (photos.length) {
    const folder = folder_(PHOTO_ROOT, tab);
    const who = clean_(answers["학번"] || "") + "_" + clean_(answers["이름"] || "");
    photos.forEach((p, i) => {
      const type = String(p["형식"] || "");
      if (!/^image\/(jpeg|png|webp)$/.test(type)) return;
      const bytes = Utilities.base64Decode(String(p["데이터"] || ""));
      if (!bytes.length || bytes.length > MAX_PHOTO_BYTES) return;
      const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
      const name = `${who}_${Utilities.formatDate(new Date(), "Asia/Seoul", "MMdd-HHmmss")}_${i + 1}.${ext}`.replace(/[\\/:*?"<>|]/g, "");
      const file = folder.createFile(Utilities.newBlob(bytes, type, name));
      const key = String(p["항목"] || "사진");
      links[key] = (links[key] ? links[key] + "\n" : "") + file.getUrl();
    });
  }

  const sheet = sheetWithHeader_(tab, ["제출 시각"].concat(labels));
  // 활동지 질문이 바뀌어 새 항목이 생기면 오른쪽 끝에 칸을 추가합니다.
  let header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  labels.forEach(l => {
    if (header.indexOf(l) === -1) {
      sheet.getRange(1, header.length + 1).setValue(l).setFontWeight("bold").setBackground("#eee9f6");
      header.push(l);
    }
  });
  const row = header.map(h => {
    if (h === "제출 시각") return new Date();
    if (links[h]) return links[h];
    const v = answers[h];
    return clean_(Array.isArray(v) ? v.join(", ") : v);
  });
  sheet.appendRow(row);
  return reply_({ ok: true });
}

function sheetWithHeader_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#eee9f6");
  }
  return sheet;
}

function folder_(rootName, subName) {
  const roots = DriveApp.getFoldersByName(rootName);
  const root = roots.hasNext() ? roots.next() : DriveApp.createFolder(rootName);
  const subs = root.getFoldersByName(subName);
  return subs.hasNext() ? subs.next() : root.createFolder(subName);
}

// 주소를 브라우저로 열었을 때 작동 여부 확인용
function doGet() {
  return reply_({ ok: true, message: "ARA's Art Class 수신 코드가 작동 중입니다." });
}

// 너무 긴 글은 자르고, =·+·-·@로 시작하는 글은 수식으로 실행되지 않게 막습니다.
function clean_(value) {
  let s = String(value == null ? "" : value).slice(0, 3000);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// 편집기에서 이 함수를 한 번 실행하면 구글 드라이브(사진 저장) 권한을 허용하는 창이 나옵니다.
// 권한 창에서 "구글 드라이브"와 "스프레드시트" 항목을 모두 체크한 뒤 [계속]을 누르세요.
function checkPermissions() {
  const folder = folder_(PHOTO_ROOT, "권한 확인");
  Logger.log("드라이브 권한 OK: " + folder.getName());
  folder.setTrashed(true);
  Logger.log("시트 권한 OK: " + SpreadsheetApp.getActiveSpreadsheet().getName());
}
