/* 퀴즈: 퀴즈 고르기 → 한 문제씩 풀기 → 정답 확인 → 점수 → 다시 풀기
   점수는 화면에만 보이고 어디에도 저장하지 않습니다. */
startPage("quiz", async (main, site) => {
  const data = await loadData("quiz.json");
  const quizzes = asList(data["퀴즈목록"]).filter(q => asList(q["문제들"]).length);
  const grades = gradeList(site);

  /* 1) 학년 탭 → 퀴즈 고르기 화면 */
  function showList() {
    main.innerHTML = `
      <h1 class="page-title">${icon("question")} 퀴즈</h1>
      <p class="page-desc">내 학년을 고르고 풀고 싶은 퀴즈를 골라 보세요. 몇 번이든 다시 풀 수 있어요.</p>
      <div id="grade-tabs"></div>
      <div id="grade-body"></div>`;
    const body = main.querySelector("#grade-body");

    function showGrade(grade) {
      const list = quizzes.filter(q => inGrade(q, grade));
      body.innerHTML = list.length ? `
        <div class="grid cols-3">
          ${list.map((q, i) => `
            <button type="button" class="card quiz-pick" data-index="${quizzes.indexOf(q)}">
              <span class="count">문제 ${asList(q["문제들"]).length}개</span>
              <span class="quiz-title">${escapeHtml(q["퀴즈이름"] || `퀴즈 ${i + 1}`)}</span>
              <span>${escapeHtml(q["설명"] || "")}</span>
            </button>`).join("")}
        </div>`
      : `<div class="notice"><h2>아직 ${grade}학년 퀴즈가 없어요</h2><p>data/quiz.json에 <strong>"학년": ${grade}</strong>인 퀴즈를 추가하면 여기에 나와요.</p></div>`;
      body.querySelectorAll(".quiz-pick").forEach(b => {
        b.addEventListener("click", () => startQuiz(quizzes[Number(b.dataset.index)]));
      });
    }

    setupGradeTabs(
      main.querySelector("#grade-tabs"), grades,
      g => quizzes.filter(q => inGrade(q, g)).length, "개",
      showGrade
    );
    window.scrollTo({ top: 0 });
  }

  /* 2) 문제 풀기 */
  function startQuiz(quiz) {
    const questions = asList(quiz["문제들"]);
    let index = 0;
    let score = 0;

    function showQuestion() {
      const q = questions[index];
      const choices = asList(q["보기"]);
      const answer = Number(q["정답"]);
      const answerOk = Number.isInteger(answer) && answer >= 1 && answer <= choices.length;

      main.innerHTML = `
        <div class="quiz-box">
          <h1 class="page-title">${escapeHtml(quiz["퀴즈이름"] || "퀴즈")}</h1>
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
            <div id="feedback" aria-live="polite"></div>
            <div class="btn-row" id="next-row" hidden>
              <button type="button" class="btn" id="next-btn">${index + 1 < questions.length ? "다음 문제 ➜" : "결과 보기 🎉"}</button>
            </div>
          </div>
          <div class="btn-row" style="margin-top:1rem">
            <button type="button" class="btn secondary" id="quit-btn">← 퀴즈 목록으로</button>
          </div>
        </div>`;

      main.querySelectorAll(".choice").forEach(btn => {
        btn.addEventListener("click", () => {
          const picked = Number(btn.dataset.no);
          const correct = picked === answer;
          if (correct) score++;

          main.querySelectorAll(".choice").forEach(b => {
            b.disabled = true;
            const no = Number(b.dataset.no);
            if (no === answer) b.classList.add("correct");
            else if (no === picked) b.classList.add("wrong");
          });

          const explain = q["해설"] ? `<div>${escapeHtml(q["해설"])}</div>` : "";
          main.querySelector("#feedback").innerHTML = correct
            ? `<div class="feedback ok"><strong>⭕ 정답이에요!</strong>${explain}</div>`
            : `<div class="feedback no"><strong>❌ 아쉬워요! 정답은 ${answerOk ? answer + "번" : "(정답 미설정)"}이에요.</strong>${explain}</div>`;
          main.querySelector(".q-meta span:last-child").textContent = `맞힌 문제 ${score}개`;

          const nextRow = main.querySelector("#next-row");
          nextRow.hidden = false;
          main.querySelector("#next-btn").focus();
        });
      });

      main.querySelector("#next-btn").addEventListener("click", () => {
        index++;
        if (index < questions.length) showQuestion();
        else showResult();
      });
      main.querySelector("#quit-btn").addEventListener("click", showList);
      window.scrollTo({ top: 0 });
    }

    /* 3) 결과 화면 */
    function showResult() {
      const total = questions.length;
      const rate = score / total;
      const message =
        rate === 1 ? "모두 맞혔어요! 완벽해요 🏆" :
        rate >= 0.8 ? "아주 잘했어요! 👏" :
        rate >= 0.5 ? "좋아요! 틀린 문제의 해설을 다시 살펴봐요 💪" :
        "괜찮아요! 자료실에서 복습하고 다시 도전해 봐요 📚";

      main.innerHTML = `
        <div class="quiz-box">
          <div class="card result">
            <h1 class="page-title">${escapeHtml(quiz["퀴즈이름"] || "퀴즈")} 결과</h1>
            <div class="big">${score} / ${total}</div>
            <p style="font-size:1.25rem;font-weight:700">${message}</p>
            <div class="btn-row">
              <button type="button" class="btn" id="retry-btn">🔄 다시 풀기</button>
              <button type="button" class="btn secondary" id="list-btn">다른 퀴즈 풀기</button>
            </div>
          </div>
        </div>`;
      main.querySelector("#retry-btn").addEventListener("click", () => startQuiz(quiz));
      main.querySelector("#list-btn").addEventListener("click", showList);
      window.scrollTo({ top: 0 });
    }

    showQuestion();
  }

  showList();
});
