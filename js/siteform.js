/* 사이트 안에서 작성하는 활동지 (data/forms.json)
   제출하면 구글 시트(reading.json의 "제출주소")로 보내집니다.
   사진은 이 기기에서 크기를 줄인 뒤 보내고, 선생님 드라이브에 저장됩니다.
   학생이 쓴 내용은 이 기기(브라우저)에 저장하지 않습니다. */

const SITEFORM_PHOTO_MAX_SIDE = 1600;   // 사진 긴 변 최대 픽셀
const SITEFORM_PHOTO_QUALITY = 0.82;

/* 사진 파일 → 크기를 줄인 JPEG(base64) */
function shrinkPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, SITEFORM_PHOTO_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const dataUrl = canvas.toDataURL("image/jpeg", SITEFORM_PHOTO_QUALITY);
      resolve({ preview: dataUrl, data: dataUrl.split(",")[1], type: "image/jpeg" });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("사진을 읽을 수 없어요")); };
    img.src = url;
  });
}

/* holder 안에 활동지를 그립니다. def: forms.json의 활동지 하나, endpoint: 구글 Apps Script 주소 */
function renderSiteForm(holder, def, endpoint, key) {
  const items = asList(def["항목"]);
  const canSend = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(String(endpoint || "").trim());
  const photos = {};   // 항목 번호 → [{ preview, data, type }]
  const fid = i => `sf-${key}-${i}`;

  const fieldHtml = (it, i) => {
    const name = String(it["이름"] || `항목 ${i + 1}`);
    const req = it["필수"] ? `<span class="sf-req" aria-label="필수">*</span>` : "";
    const help = it["도움말"] ? `<small class="sf-help">${escapeHtml(it["도움말"])}</small>` : "";
    const type = it["종류"];
    if (type === "구역") {
      return `<div class="sf-section"><h3>${escapeHtml(name)}</h3>${help}</div>`;
    }
    let input = "";
    if (type === "긴글") {
      input = `<textarea class="rd-box" id="${fid(i)}" rows="4" maxlength="3000"></textarea>`;
    } else if (type === "하나선택" || type === "여러선택") {
      const kind = type === "하나선택" ? "radio" : "checkbox";
      input = `<div class="sf-choices" role="group" aria-labelledby="${fid(i)}-label">
        ${asList(it["보기"]).map((o, j) => `
          <label class="sf-choice"><input type="${kind}" name="${fid(i)}" value="${escapeHtml(o)}"> <span>${escapeHtml(o)}</span></label>`).join("")}
        ${it["기타"] ? `
          <label class="sf-choice sf-other"><input type="${kind}" name="${fid(i)}" value="__기타__"> <span>기타:</span>
            <input class="rd-blank" type="text" id="${fid(i)}-other" maxlength="100" aria-label="${escapeHtml(name)} 기타 직접 쓰기"></label>` : ""}
      </div>`;
    } else if (type === "사진") {
      input = `
        <label class="btn secondary sf-photo-btn" for="${fid(i)}">📷 사진 고르기 · 찍기</label>
        <input class="sf-photo-input" type="file" id="${fid(i)}" accept="image/*" multiple hidden>
        <small class="sf-help">최대 ${Number(it["최대"]) || 5}장 · 올린 사진은 선생님 구글 드라이브에만 저장돼요.</small>
        <div class="sf-thumbs" id="${fid(i)}-thumbs"></div>`;
    } else {
      const isId = it["형식"] === "학번";
      input = `<input class="rd-blank sf-text" type="text" id="${fid(i)}" maxlength="${isId ? 5 : 200}"
        ${isId ? 'inputmode="numeric" placeholder="30101" style="width:7.5em"' : ""}>`;
    }
    return `
      <div class="sf-field" data-i="${i}">
        <label class="sf-label" id="${fid(i)}-label" for="${fid(i)}">${escapeHtml(name)} ${req}</label>
        ${type === "사진" ? "" : help}
        ${input}
        ${type === "사진" ? help : ""}
      </div>`;
  };

  holder.innerHTML = `
    <form class="sf-form" novalidate>
      <div class="sf-head">
        <h3>${escapeHtml(def["제목"] || "활동지")}</h3>
        ${def["설명"] ? `<p>${escapeHtml(def["설명"]).replace(/\n/g, "<br>")}</p>` : ""}
        <small class="sf-help"><span class="sf-req">*</span> 표시는 꼭 써야 하는 칸이에요.</small>
      </div>
      ${canSend ? "" : `<div class="notice">아직 제출 준비 중이에요. 지금은 연습으로 작성만 할 수 있어요.</div>`}
      ${items.map(fieldHtml).join("")}
      <div class="sf-msg" role="status" aria-live="polite"></div>
      <div class="btn-row rd-actions">
        <button type="submit" class="btn" ${canSend ? "" : "disabled"}>${icon("check")} 제출하기</button>
      </div>
    </form>`;

  const form = holder.querySelector("form");
  const msg = holder.querySelector(".sf-msg");
  const show = (type, html) => { msg.className = "sf-msg notice" + (type === "error" ? " error" : " rd-ok"); msg.innerHTML = html; };
  let dirty = false;
  form.addEventListener("input", () => { dirty = true; });
  window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  // 학번 칸은 숫자만
  items.forEach((it, i) => {
    if (it["형식"] === "학번") {
      const el = form.querySelector("#" + fid(i));
      el.addEventListener("input", () => { el.value = el.value.replace(/\D/g, ""); });
    }
    // '기타' 칸에 글을 쓰면 기타를 자동으로 고릅니다.
    const other = form.querySelector(`#${fid(i)}-other`);
    if (other) other.addEventListener("input", () => {
      const box = form.querySelector(`input[name="${fid(i)}"][value="__기타__"]`);
      if (other.value.trim()) box.checked = true;
    });
  });

  // 사진 고르기 → 줄여서 미리 보기
  function drawThumbs(i) {
    const list = photos[i] || [];
    form.querySelector(`#${fid(i)}-thumbs`).innerHTML = list.map((p, j) => `
      <figure class="sf-thumb"><img src="${p.preview}" alt="올린 사진 ${j + 1}">
        <button type="button" class="sf-thumb-del" data-i="${i}" data-j="${j}" aria-label="사진 ${j + 1} 빼기">✕</button></figure>`).join("");
    form.querySelectorAll(`.sf-thumb-del[data-i="${i}"]`).forEach(b => b.addEventListener("click", () => {
      photos[i].splice(Number(b.dataset.j), 1); drawThumbs(i);
    }));
  }
  form.querySelectorAll(".sf-photo-input").forEach(input => {
    const i = Number(input.closest(".sf-field").dataset.i);
    const max = Number(items[i]["최대"]) || 5;
    input.addEventListener("change", async () => {
      photos[i] = photos[i] || [];
      const files = [...input.files];
      input.value = "";
      for (const f of files) {
        if (photos[i].length >= max) { show("error", `사진은 최대 ${max}장까지 올릴 수 있어요.`); break; }
        try { photos[i].push(await shrinkPhoto(f)); dirty = true; }
        catch (e) { show("error", `"${escapeHtml(f.name)}" 사진을 읽지 못했어요. 다른 사진으로 골라 주세요.`); }
      }
      drawThumbs(i);
    });
  });

  // 답 모으기
  function valueOf(it, i) {
    const type = it["종류"];
    if (type === "하나선택" || type === "여러선택") {
      const picked = [...form.querySelectorAll(`input[name="${fid(i)}"]:checked`)].map(b =>
        b.value === "__기타__" ? `기타: ${form.querySelector(`#${fid(i)}-other`).value.trim()}` : b.value);
      return type === "하나선택" ? (picked[0] || "") : picked;
    }
    if (type === "사진") return (photos[i] || []).length;
    const el = form.querySelector("#" + fid(i));
    return el ? el.value.trim() : "";
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    form.querySelectorAll(".rd-missing").forEach(el => el.classList.remove("rd-missing"));
    const missing = [];
    const answers = {};
    const labels = [];
    items.forEach((it, i) => {
      if (it["종류"] === "구역") return;
      const name = String(it["이름"] || `항목 ${i + 1}`);
      const v = valueOf(it, i);
      labels.push(name);
      const empty = Array.isArray(v) ? !v.length : (it["종류"] === "사진" ? !v : !String(v));
      const badOther = (Array.isArray(v) ? v : [v]).some(x => x === "기타: ");
      const badId = it["형식"] === "학번" && v && !/^\d{5}$/.test(v);
      if ((it["필수"] && empty) || badOther || badId) {
        missing.push(badId ? `${name}(숫자 5자리)` : badOther ? `${name}(기타 내용)` : name);
        form.querySelector(`.sf-field[data-i="${i}"]`).classList.add("rd-missing");
      }
      if (it["종류"] !== "사진") answers[name] = v;
    });
    if (missing.length) {
      show("error", `빈칸을 확인해 주세요: ${escapeHtml(missing.join(", "))}`);
      form.querySelector(".rd-missing")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!canSend) return;

    const photoList = [];
    items.forEach((it, i) => (photos[i] || []).forEach(p =>
      photoList.push({ "항목": it["이름"], "형식": p.type, "데이터": p.data })));

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    show("ok", photoList.length ? `사진 ${photoList.length}장과 함께 보내는 중이에요… 창을 닫지 말고 기다려 주세요.` : "보내는 중이에요…");
    try {
      await fetch(endpoint, {
        method: "POST", mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ "종류": "활동지", "시트이름": def["시트이름"] || def["제목"], "항목": labels, "답": answers, "사진": photoList })
      });
      dirty = false;
      show("ok", `<strong>${icon("check")} 제출했어요!</strong> 활동지가 선생님께 전달됐어요. 수고했어요!`);
      btn.textContent = "제출 완료";
    } catch (err) {
      btn.disabled = false;
      show("error", "인터넷 연결이 끊겨 보내지 못했어요. 연결을 확인하고 다시 [제출하기]를 눌러 주세요. 쓴 내용은 그대로 남아 있어요.");
    }
  });
}
