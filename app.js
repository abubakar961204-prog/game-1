(() => {
  "use strict";

  const STORAGE_KEY_BEST = "ipas4mi_best_score_v1";
  const STORAGE_KEY_NAME = "ipas4mi_player_name_v1";
  const STORAGE_KEY_MUTE = "ipas4mi_muted_v1";
  const LETTERS = ["A", "B", "C", "D"];
  const SERU_TIME_SECONDS = 25;
  const MAX_LIVES = 3;

  const state = {
    topic: "semua",
    count: "10",
    mode: "santai",
    muted: localStorage.getItem(STORAGE_KEY_MUTE) === "1",
    bestScore: Number(localStorage.getItem(STORAGE_KEY_BEST) || 0),
    questions: [],
    currentIndex: 0,
    score: 0,
    correctCount: 0,
    lives: MAX_LIVES,
    streak: 0,
    bestStreak: 0,
    fiftyLeft: 1,
    hintLeft: 1,
    answered: false,
    timerId: null,
    timeLeft: SERU_TIME_SECONDS,
    history: []
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  const screens = {
    home: $("screenHome"),
    quiz: $("screenQuiz"),
    result: $("screenResult")
  };

  // Audio sederhana menggunakan Web Audio API (tanpa file eksternal)
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.14, type = "sine", volume = 0.12, delay = 0) {
    if (state.muted) return;
    const ctx = getAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function sfxClick() {
    playTone(520, 0.06, "triangle", 0.08);
  }

  function sfxCorrect() {
    playTone(523.25, 0.13, "triangle", 0.12, 0);
    playTone(659.25, 0.13, "triangle", 0.12, 0.08);
    playTone(783.99, 0.22, "triangle", 0.13, 0.16);
  }

  function sfxWrong() {
    playTone(260, 0.16, "sawtooth", 0.06, 0);
    playTone(210, 0.24, "sawtooth", 0.06, 0.12);
  }

  function sfxFanfare() {
    playTone(523.25, 0.14, "triangle", 0.12, 0);
    playTone(659.25, 0.14, "triangle", 0.12, 0.12);
    playTone(783.99, 0.16, "triangle", 0.12, 0.24);
    playTone(1046.5, 0.36, "triangle", 0.14, 0.38);
  }

  // Konfeti canvas ringan
  const confettiCanvas = $("confettiCanvas");
  const confettiCtx = confettiCanvas.getContext("2d");
  let particles = [];
  let confettiRaf = null;

  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  function launchConfetti(amount = 75) {
    resizeCanvas();
    const colors = ["#10b981", "#0ea5e9", "#f59e0b", "#ec4899", "#8b5cf6", "#facc15"];
    for (let i = 0; i < amount; i++) {
      particles.push({
        x: window.innerWidth * (0.2 + Math.random() * 0.6),
        y: -15 - Math.random() * 100,
        vx: (Math.random() - 0.5) * 6,
        vy: 2.5 + Math.random() * 4.5,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 140 + Math.random() * 60
      });
    }
    if (!confettiRaf) animateConfetti();
  }

  function animateConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles = particles.filter((p) => p.life > 0 && p.y < confettiCanvas.height + 40);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.rot += p.vrot;
      p.life -= 1;

      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rot);
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      confettiCtx.restore();
    }
    if (particles.length > 0) {
      confettiRaf = requestAnimationFrame(animateConfetti);
    } else {
      confettiRaf = null;
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  // Utilitas
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function getTopicInfo(topicId) {
    return window.IPAS_TOPICS.find((t) => t.id === topicId) || window.IPAS_TOPICS[0];
  }

  function getFilteredPool() {
    if (state.topic === "semua") return window.IPAS_QUESTIONS.slice();
    return window.IPAS_QUESTIONS.filter((q) => q.topic === state.topic);
  }

  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove("active"));
    screens[name].classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateSoundIcon() {
    $("btnSound").textContent = state.muted ? "🔇" : "🔊";
  }

  function updateBestScoreDisplay() {
    $("bestScoreVal").textContent = state.bestScore;
  }

  function renderTopics() {
    const grid = $("topicGrid");
    grid.innerHTML = "";
    window.IPAS_TOPICS.forEach((topic) => {
      const count = topic.id === "semua"
        ? window.IPAS_QUESTIONS.length
        : window.IPAS_QUESTIONS.filter((q) => q.topic === topic.id).length;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "topic-card" + (state.topic === topic.id ? " active" : "");
      btn.innerHTML = `
        <span class="topic-icon" aria-hidden="true">${topic.icon}</span>
        <span class="topic-title">${topic.title}</span>
        <span class="topic-sub">${count} soal • ${topic.subtitle}</span>
      `;
      btn.addEventListener("click", () => {
        sfxClick();
        state.topic = topic.id;
        renderTopics();
        updateSummary();
      });
      grid.appendChild(btn);
    });
  }

  function updateSummary() {
    const info = getTopicInfo(state.topic);
    const poolSize = getFilteredPool().length;
    const requested = state.count === "all" ? poolSize : Math.min(Number(state.count), poolSize);
    const modeLabel = state.mode === "seru" ? "Mode Seru" : "Mode Santai";

    $("selectedSummary").innerHTML =
      `Siap bermain <strong>${info.icon} ${info.title}</strong> • ${requested} soal • ${modeLabel}`;

    $("modeNote").textContent = state.mode === "seru"
      ? "Mode Seru: 25 detik/soal, 3 nyawa & bonus kecepatan"
      : "Mode Santai: tanpa batas waktu & nyawa";
  }

  // Mulai permainan
  function startGame() {
    sfxClick();
    const rawName = $("playerName").value.trim();
    if (rawName) {
      localStorage.setItem(STORAGE_KEY_NAME, rawName);
    }

    const pool = shuffle(getFilteredPool());
    const targetCount = state.count === "all"
      ? pool.length
      : Math.min(Number(state.count), pool.length);

    // Acak urutan pilihan jawaban sambil menjaga indeks jawaban benar
    state.questions = pool.slice(0, targetCount).map((q) => {
      const indexed = q.options.map((text, idx) => ({ text, isAnswer: idx === q.answer }));
      const shuffledOpts = shuffle(indexed);
      return {
        ...q,
        options: shuffledOpts.map((o) => o.text),
        answer: shuffledOpts.findIndex((o) => o.isAnswer)
      };
    });

    state.currentIndex = 0;
    state.score = 0;
    state.correctCount = 0;
    state.lives = MAX_LIVES;
    state.streak = 0;
    state.bestStreak = 0;
    state.fiftyLeft = 1;
    state.hintLeft = 1;
    state.answered = false;
    state.history = [];

    showScreen("quiz");
    renderQuestion();
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    const timerWrap = $("timerWrap");
    if (state.mode !== "seru") {
      timerWrap.hidden = true;
      return;
    }
    timerWrap.hidden = false;
    timerWrap.classList.remove("warning");
    state.timeLeft = SERU_TIME_SECONDS;
    $("timerText").textContent = state.timeLeft;

    state.timerId = setInterval(() => {
      state.timeLeft -= 1;
      $("timerText").textContent = Math.max(0, state.timeLeft);
      if (state.timeLeft <= 6) {
        timerWrap.classList.add("warning");
      }
      if (state.timeLeft <= 0) {
        stopTimer();
        handleAnswer(-1, true);
      }
    }, 1000);
  }

  function renderHud() {
    const total = state.questions.length;
    const current = Math.min(state.currentIndex + 1, total);
    const pct = ((state.currentIndex) / total) * 100;
    $("questionCounter").textContent = `Soal ${current} / ${total}`;
    $("progressFill").style.width = `${pct}%`;
    $("scoreText").textContent = state.score;

    const livesWrap = $("livesWrap");
    if (state.mode === "seru") {
      livesWrap.hidden = false;
      $("livesText").textContent = "❤️".repeat(Math.max(0, state.lives)) + "🤍".repeat(Math.max(0, MAX_LIVES - state.lives));
    } else {
      livesWrap.hidden = true;
    }

    const streakBanner = $("streakBanner");
    if (state.streak >= 2) {
      streakBanner.hidden = false;
      $("streakCount").textContent = state.streak;
    } else {
      streakBanner.hidden = true;
    }

    $("fiftyLeft").textContent = state.fiftyLeft;
    $("hintLeft").textContent = state.hintLeft;
    $("btnFifty").disabled = state.fiftyLeft <= 0 || state.answered;
    $("btnHint").disabled = state.hintLeft <= 0 || state.answered;
  }

  function renderQuestion() {
    const q = state.questions[state.currentIndex];
    if (!q) {
      finishGame();
      return;
    }

    state.answered = false;
    const topicInfo = getTopicInfo(q.topic);
    $("topicBadge").textContent = `${topicInfo.icon} ${topicInfo.title}`;
    $("qLabel").textContent = `Pertanyaan #${state.currentIndex + 1}`;
    $("questionText").textContent = q.question;
    $("hintBox").hidden = true;
    $("feedbackBox").hidden = true;

    const grid = $("optionsGrid");
    grid.innerHTML = "";
    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.dataset.index = String(idx);
      btn.innerHTML = `
        <span class="opt-key">${LETTERS[idx]}</span>
        <span class="opt-label">${optText}</span>
      `;
      btn.addEventListener("click", () => handleAnswer(idx, false));
      grid.appendChild(btn);
    });

    renderHud();
    startTimer();
  }

  function useFiftyFifty() {
    if (state.answered || state.fiftyLeft <= 0) return;
    sfxClick();
    const q = state.questions[state.currentIndex];
    const wrongButtons = Array.from(document.querySelectorAll(".option-btn"))
      .filter((btn) => Number(btn.dataset.index) !== q.answer);

    shuffle(wrongButtons).slice(0, 2).forEach((btn) => {
      btn.classList.add("eliminated");
      btn.disabled = true;
    });

    state.fiftyLeft -= 1;
    renderHud();
  }

  function useHint() {
    if (state.answered || state.hintLeft <= 0) return;
    sfxClick();
    const q = state.questions[state.currentIndex];
    $("hintContent").textContent = q.hint;
    $("hintBox").hidden = false;
    state.hintLeft -= 1;
    renderHud();
  }

  function handleAnswer(selectedIndex, timedOut) {
    if (state.answered) return;
    state.answered = true;
    stopTimer();
    $("timerWrap").classList.remove("warning");

    const q = state.questions[state.currentIndex];
    const isCorrect = selectedIndex === q.answer;
    const buttons = Array.from(document.querySelectorAll(".option-btn"));

    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.index);
      btn.disabled = true;
      if (idx === q.answer) {
        btn.classList.add("correct");
      } else if (idx === selectedIndex && !isCorrect) {
        btn.classList.add("wrong");
      }
    });

    let earned = 0;
    if (isCorrect) {
      state.correctCount += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;

      const base = 100;
      const streakBonus = state.streak >= 2 ? Math.min((state.streak - 1) * 15, 60) : 0;
      const speedBonus = state.mode === "seru" ? Math.max(0, state.timeLeft) * 3 : 0;
      earned = base + streakBonus + speedBonus;
      state.score += earned;
      sfxCorrect();
      if (state.streak >= 3) launchConfetti(40);
    } else {
      state.streak = 0;
      if (state.mode === "seru") {
        state.lives -= 1;
      }
      sfxWrong();
    }

    state.history.push({
      question: q.question,
      options: q.options,
      selectedIndex,
      correctIndex: q.answer,
      isCorrect,
      timedOut,
      explanation: q.explanation,
      topic: q.topic
    });

    // Tampilkan umpan balik & pembahasan
    const fb = $("feedbackBox");
    fb.classList.remove("is-correct", "is-wrong");
    fb.classList.add(isCorrect ? "is-correct" : "is-wrong");
    fb.hidden = false;

    const correctText = `${LETTERS[q.answer]}. ${q.options[q.answer]}`;
    if (isCorrect) {
      $("feedbackIcon").textContent = "🎉";
      $("feedbackTitle").textContent = `Masya Allah, benar! (+${earned} poin)`;
    } else if (timedOut) {
      $("feedbackIcon").textContent = "⏰";
      $("feedbackTitle").textContent = `Waktu habis! Jawaban benar: ${correctText}`;
    } else {
      $("feedbackIcon").textContent = "💡";
      $("feedbackTitle").textContent = `Belum tepat. Jawaban benar: ${correctText}`;
    }
    $("feedbackExplain").textContent = q.explanation;

    const isLast = state.currentIndex >= state.questions.length - 1 || (state.mode === "seru" && state.lives <= 0);
    $("btnNext").textContent = isLast ? "Lihat Hasil Akhir 🏆" : "Soal Berikutnya →";
    $("progressFill").style.width = `${((state.currentIndex + 1) / state.questions.length) * 100}%`;

    renderHud();
  }

  function nextQuestion() {
    if (!state.answered) return;
    sfxClick();
    if (state.mode === "seru" && state.lives <= 0) {
      finishGame();
      return;
    }
    state.currentIndex += 1;
    if (state.currentIndex >= state.questions.length) {
      finishGame();
    } else {
      renderQuestion();
    }
  }

  function finishGame() {
    stopTimer();
    const total = state.history.length || state.questions.length;
    const accuracy = total > 0 ? Math.round((state.correctCount / total) * 100) : 0;
    const playerName = $("playerName").value.trim() || "Sahabat Hebat";

    let stars = "⭐";
    let predicate = "Ayo Semangat Lagi!";
    let subtitle = `${playerName}, terus berlatih agar makin paham pelajaran IPAS.`;
    if (accuracy >= 85) {
      stars = "⭐⭐⭐";
      predicate = "Mumtaz (Istimewa)!";
      subtitle = `Masya Allah, ${playerName}! Pengetahuan IPAS kelas 4 MI kamu sangat keren!`;
      launchConfetti(110);
      sfxFanfare();
    } else if (accuracy >= 65) {
      stars = "⭐⭐";
      predicate = "Jayyid Jiddan (Sangat Baik)";
      subtitle = `Alhamdulillah, ${playerName}! Hasilmu sudah sangat bagus, tinggal sedikit lagi sempurna.`;
      launchConfetti(55);
      sfxFanfare();
    } else if (accuracy >= 45) {
      stars = "⭐";
      predicate = "Jayyid (Baik)";
      subtitle = `Bagus, ${playerName}! Baca pembahasan di bawah agar nilaimu semakin tinggi.`;
    }

    let isNewRecord = false;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      localStorage.setItem(STORAGE_KEY_BEST, String(state.bestScore));
      updateBestScoreDisplay();
      isNewRecord = true;
    }

    $("resultStars").textContent = stars;
    $("predicateBadge").textContent = predicate;
    $("resultTitle").textContent = state.mode === "seru" && state.lives <= 0
      ? "Nyawa habis, tetap semangat!"
      : "Alhamdulillah, selesai!";
    $("resultSubtitle").textContent = subtitle;
    $("newRecordBadge").hidden = !isNewRecord;

    $("resScore").textContent = state.score;
    $("resCorrect").textContent = `${state.correctCount} / ${total}`;
    $("resAccuracy").textContent = `${accuracy}%`;
    $("resStreak").textContent = `${state.bestStreak}x`;
    $("reviewCount").textContent = `${total} soal`;

    const reviewList = $("reviewList");
    reviewList.innerHTML = "";
    state.history.forEach((item, i) => {
      const div = document.createElement("div");
      div.className = "review-item " + (item.isCorrect ? "ok" : "bad");
      const userAnsText = item.selectedIndex >= 0
        ? `${LETTERS[item.selectedIndex]}. ${item.options[item.selectedIndex]}`
        : "Tidak terjawab (waktu habis)";
      const rightAnsText = `${LETTERS[item.correctIndex]}. ${item.options[item.correctIndex]}`;
      div.innerHTML = `
        <p class="review-q">${item.isCorrect ? "✅" : "❌"} ${i + 1}. ${item.question}</p>
        <p class="review-ans">Jawabanmu: <span>${userAnsText}</span>${item.isCorrect ? "" : ` • Kunci: <strong>${rightAnsText}</strong>`}</p>
        <p class="review-exp">${item.explanation}</p>
      `;
      reviewList.appendChild(div);
    });

    showScreen("result");
  }

  function copyResult() {
    const playerName = $("playerName").value.trim() || "Siswa MI";
    const info = getTopicInfo(state.topic);
    const total = state.history.length;
    const accuracy = total > 0 ? Math.round((state.correctCount / total) * 100) : 0;
    const text = `🏆 Hasil Kuis IPAS Kelas 4 MI\nNama: ${playerName}\nTopik: ${info.title}\nSkor: ${state.score}\nBenar: ${state.correctCount}/${total} (${accuracy}%)\nStreak Terbaik: ${state.bestStreak}x`;

    const btn = $("btnShareResult");
    const doneLabel = () => {
      const old = btn.textContent;
      btn.textContent = "✅ Tersalin!";
      setTimeout(() => { btn.textContent = old; }, 1800);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(doneLabel).catch(doneLabel);
    } else {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); } catch (_) {}
      area.remove();
      doneLabel();
    }
  }

  // Event listeners
  function bindEvents() {
    $("btnSound").addEventListener("click", () => {
      state.muted = !state.muted;
      localStorage.setItem(STORAGE_KEY_MUTE, state.muted ? "1" : "0");
      updateSoundIcon();
      if (!state.muted) sfxClick();
    });

    $("btnHomeLogo").addEventListener("click", () => {
      stopTimer();
      showScreen("home");
    });

    $("btnQuit").addEventListener("click", () => {
      stopTimer();
      showScreen("home");
    });

    document.querySelectorAll("#countGroup .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfxClick();
        document.querySelectorAll("#countGroup .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.count = btn.dataset.count;
        updateSummary();
      });
    });

    document.querySelectorAll("#modeGroup .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfxClick();
        document.querySelectorAll("#modeGroup .seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.mode = btn.dataset.mode;
        updateSummary();
      });
    });

    $("btnStart").addEventListener("click", startGame);
    $("btnFifty").addEventListener("click", useFiftyFifty);
    $("btnHint").addEventListener("click", useHint);
    $("btnNext").addEventListener("click", nextQuestion);
    $("btnPlayAgain").addEventListener("click", startGame);
    $("btnBackHome").addEventListener("click", () => showScreen("home"));
    $("btnShareResult").addEventListener("click", copyResult);

    document.addEventListener("keydown", (e) => {
      if (!screens.quiz.classList.contains("active")) return;
      const key = e.key.toLowerCase();
      if (state.answered && key === "enter") {
        e.preventDefault();
        nextQuestion();
        return;
      }
      if (!state.answered) {
        const keyMap = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
        if (Object.prototype.hasOwnProperty.call(keyMap, key)) {
          const idx = keyMap[key];
          const btn = document.querySelector(`.option-btn[data-index="${idx}"]`);
          if (btn && !btn.disabled) handleAnswer(idx, false);
        }
      }
    });

    window.addEventListener("resize", resizeCanvas);
  }

  // Inisialisasi
  function init() {
    const savedName = localStorage.getItem(STORAGE_KEY_NAME);
    if (savedName) $("playerName").value = savedName;
    updateSoundIcon();
    updateBestScoreDisplay();
    renderTopics();
    updateSummary();
    bindEvents();
  }

  init();
})();
