/**
 * 분장놀이 우수팀 투표 → 투표 결과 시트 저장 코드 (독서 활동 시트와 따로 씁니다)
 * 투표 결과 시트의 [확장 프로그램] → [Apps Script]에 붙여 넣고 저장한 뒤
 * [배포] → [새 배포] → [웹 앱] (실행: 나, 액세스: 모든 사용자)으로 배포합니다.
 * 나온 주소(…/exec)를 사이트의 data/vote.json "제출주소"에 적습니다.
 * 코드를 고치면 [배포 관리] → ✏️ → "새 버전"으로 다시 배포해야 반영됩니다.
 * @OnlyCurrentDoc
 */
const TAB = "투표 기록";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    let team = String(data["우수팀"] || "").trim().slice(0, 60);
    if (data["종류"] !== "투표" || !team) return reply_({ ok: false });
    if (/^[=+\-@]/.test(team)) team = "'" + team;
    SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB).appendRow([new Date(), team]);
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return reply_({ ok: true, message: "투표 받기가 작동 중입니다." });
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
