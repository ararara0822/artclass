/**
 * ARA's Art Class · 독서 활동 → 구글 시트 저장 코드
 *
 * 사용법 (사용설명서.md의 "독서 활동 구글 시트 연결하기" 참고)
 * 1) 응답을 모을 구글 시트를 열고 [확장 프로그램] → [Apps Script]를 누릅니다.
 * 2) 원래 있던 코드를 모두 지우고 이 파일 내용을 통째로 붙여 넣은 뒤 저장(💾)합니다.
 * 3) [배포] → [새 배포] → 유형 ⚙️ [웹 앱]
 *      - 다음 사용자 인증 정보로 실행: 나
 *      - 액세스 권한이 있는 사용자: 모든 사용자
 *    → [배포] → 권한 허용 → 나온 "웹 앱 URL"(…/exec)을 복사합니다.
 * 4) 사이트의 data/reading.json "제출주소"에 그 주소를 붙여 넣습니다.
 *
 * 코드를 고친 뒤에는 [배포] → [배포 관리] → ✏️ → 버전 "새 버전" → [배포]를 눌러야 반영됩니다.
 */

const SHEET_NAME = "독서활동";

// 시트 첫 줄 제목 ← 사이트에서 보내는 이름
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
  lock.waitLock(10000); // 여러 학생이 동시에 보내도 줄이 섞이지 않게
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (data["종류"] !== "독서활동") return reply_({ ok: false, error: "알 수 없는 요청" });
    if (!/^\d{5}$/.test(String(data["학번"] || ""))) return reply_({ ok: false, error: "학번 형식 오류" });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(COLUMNS.map(c => c[0]));
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight("bold").setBackground("#eee9f6");
    }

    const row = COLUMNS.map(([, key]) => key === null ? new Date() : clean_(data[key]));
    sheet.appendRow(row);
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// 주소를 브라우저로 열었을 때 작동 여부 확인용
function doGet() {
  return reply_({ ok: true, message: "독서 활동 수신 코드가 작동 중입니다." });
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
