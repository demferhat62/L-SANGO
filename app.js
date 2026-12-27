/* ==========================================
   LISANGO - App Logic
   ========================================== */
(() => {
  'use strict';

  // ---------- Utilities ----------
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const clamp = (n,a,b) => Math.max(a, Math.min(b, n));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const escapeHtml = (s) => String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const normalize = (s) => String(s||'')
    .toLowerCase()
    .replace(/[’'`]/g,'')
    .replace(/[.,!?;:()"]/g,'')
    .replace(/\s+/g,' ')
    .trim();

  // ---------- Storage ----------
  const STORE_KEY = 'lisango_v1';
  function defaultState() {
    return {
      onboarded: false,
      name: 'Misafir',
      audience: 'adult',      // 'adult' | 'kid'
      lang: 'en',             // target language id
      dailyGoal: 50,
      xp: 0,
      weekXp: 0,
      weekKey: getWeekKey(),
      streak: 0,
      lastActiveDate: null,
      lastGoalDate: null,
      hearts: 5,
      totalSeconds: 0,
      totalCorrect: 0,
      totalAnswered: 0,
      completed: {},          // lessonId: { stars: 0-3, xp: n, best: n }
      learnedWords: {},       // wordKey: true
      reminderEnabled: false,
      reminderTime: '19:00',
      lastReminderDay: null
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch {
      return defaultState();
    }
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
  }
  function getWeekKey() {
    const d = new Date();
    const onejan = new Date(d.getFullYear(), 0, 1);
    const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
    return `${d.getFullYear()}-W${week}`;
  }

  let state = loadState();

  // ---------- Language helpers ----------
  function getLang(id) { return LANGUAGES.find(l => l.id === id) || LANGUAGES[0]; }
  function targetLang() { return getLang(state.lang); }
  function ttsLang() { return targetLang().speech; }

  // Translate a base English word/phrase to the selected target language
  function trWord(base) {
    const lang = state.lang;
    if (lang === 'en') return base;
    const entry = TRANSLATIONS[base];
    if (entry && entry[lang]) return entry[lang];
    // fallback: try without trailing punctuation variants
    const key = Object.keys(TRANSLATIONS).find(k => k.toLowerCase() === String(base).toLowerCase());
    if (key && TRANSLATIONS[key][lang]) return TRANSLATIONS[key][lang];
    return base; // fallback to English
  }
  // Reverse: from target word back to english key (for matching)
  function baseFromTarget(target) {
    const lang = state.lang;
    if (lang === 'en') return target;
    const n = normalize(target);
    for (const [en, map] of Object.entries(TRANSLATIONS)) {
      if (map[lang] && normalize(map[lang]) === n) return en;
    }
    return target;
  }

  // ---------- TTS ----------
  let cachedVoices = [];
  function loadVoices() {
    cachedVoices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  function speak(text, langCode) {
    if (!('speechSynthesis' in window)) { toast('Tarayıcın sesli okumayı desteklemiyor.'); return; }
    const lang = langCode || ttsLang();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.95;
    u.pitch = 1;
    // try to pick a matching voice
    const voices = cachedVoices.length ? cachedVoices : speechSynthesis.getVoices();
    const match = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang.toLowerCase().split('-')[0]))
      || voices.find(v => v.lang && v.lang.toLowerCase() === lang.toLowerCase());
    if (match) u.voice = match;
    speechSynthesis.speak(u);
    return u;
  }
  function speakTarget(text) { speak(text, ttsLang()); }
  function speakTR(text) { speak(text, 'tr-TR'); }

  // ---------- Small UI helpers ----------
  function toast(msg) {
    // lightweight toast using info modal auto-close
    let t = $('#toastEl');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toastEl';
      t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#3C3C3C;color:#fff;padding:12px 20px;border-radius:14px;font-weight:800;font-size:14px;z-index:9999;box-shadow:0 8px 24px rgba(0,0,0,.2);transition:opacity .25s;max-width:90vw;text-align:center;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.style.opacity = '0'; }, 2400);
  }

  function openOverlay(id) { const el = $(id); if (el) el.classList.remove('hidden'); }
  function closeOverlay(id) { const el = $(id); if (el) el.classList.add('hidden'); }

  function showInfo(title, bodyHtml, okText='Tamam') {
    $('#infoModalTitle').textContent = title;
    $('#infoModalBody').innerHTML = bodyHtml;
    $('#btnOkInfo').textContent = okText;
    openOverlay('#infoModal');
  }

  // ---------- Week / streak ----------
  function ensureWeek() {
    const wk = getWeekKey();
    if (state.weekKey !== wk) { state.weekKey = wk; state.weekXp = 0; }
  }
  function touchStreak() {
    const today = todayKey();
    if (state.lastActiveDate === today) return;
    const yesterday = (() => {
      const d = new Date(); d.setDate(d.getDate()-1);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    })();
    if (state.lastActiveDate === yesterday) state.streak = (state.streak || 0) + 1;
    else state.streak = 1;
    state.lastActiveDate = today;
  }
  function awardXP(amount) {
    ensureWeek();
    touchStreak();
    state.xp += amount;
    state.weekXp += amount;
    saveState();
    renderTopStats();
    renderSideStats();
  }

  // ---------- Level / League ----------
  function getLevel() {
    // every 100 XP = +1 level, min 1
    return Math.floor(state.xp / 100) + 1;
  }
  function getLeague() {
    const xp = state.xp;
    if (xp >= 3000) return { id:'diamond', name:'Elmas Ligi', icon:'💠', next: null, min:3000 };
    if (xp >= 1500) return { id:'gold', name:'Altın Ligi', icon:'🥇', next:'Elmas', min:1500 };
    if (xp >= 500)  return { id:'silver', name:'Gümüş Ligi', icon:'🥈', next:'Altın', min:500 };
    return { id:'bronze', name:'Bronz Ligi', icon:'🥉', next:'Gümüş', min:0 };
  }

  // ---------- Derived course data ----------
  function getCourse() {
    return COURSE[state.audience] || COURSE.adult;
  }
  function getAllLessons() {
    const c = getCourse();
    const out = [];
    c.units.forEach((u, ui) => {
      u.lessons.forEach((l, li) => out.push({ ...l, unit: u, unitIndex: ui, lessonIndex: li }));
    });
    return out;
  }
  function getLessonById(id) {
    return getAllLessons().find(l => l.id === id);
  }
  function isLessonDone(id) { return !!(state.completed[id] && state.completed[id].stars > 0); }
  function lessonStars(id) { return (state.completed[id] && state.completed[id].stars) || 0; }
  function completedLessonsCount() {
    return getAllLessons().filter(l => isLessonDone(l.id)).length;
  }
  function learnedWordCount() { return Object.keys(state.learnedWords || {}).length; }
  function totalSeconds() { return state.totalSeconds || 0; }
  function formatDuration(sec) {
    const m = Math.floor(sec / 60);
    if (m < 60) return m + 'dk';
    const h = Math.floor(m/60); const rm = m%60;
    return h + 'sa ' + rm + 'dk';
  }
  function accuracy() {
    if (!state.totalAnswered) return 0;
    return Math.round((state.totalCorrect / state.totalAnswered) * 100);
  }
  // ---------- Rendering: Top / Side ----------
  function renderTopStats() {
    $('#statStreak').textContent = String(state.streak || 0);
    $('#statXP').textContent = String(state.xp || 0);
    $('#statHearts').textContent = String(state.hearts ?? 5);
    const lang = targetLang();
    $('#topFlag').textContent = lang.flag;
    $('#topLangName').textContent = lang.name;
    $('#avatarLetter').textContent = (state.name || 'K').trim().charAt(0).toUpperCase() || 'K';
  }

  function renderSideStats() {
    ensureWeek();
    const league = getLeague();
    $('#sideLeague').textContent = league.name;
    $('#sideWeekXP').textContent = String(state.weekXp || 0);

    // rank (computed in rank page but show estimate)
    const { rank } = computeRank();
    $('#sideRank').textContent = '#' + rank;

    // goal
    const goal = Number(state.dailyGoal) || 50;
    const todayXP = getTodayXP();
    const pct = clamp((todayXP / goal) * 100, 0, 100);
    $('#goalText').textContent = `${todayXP} / ${goal} XP`;
    $('#goalFill').style.width = pct + '%';
    $('#goalFill').classList.toggle('green', pct >= 100);
    $('#goalNote').textContent = pct >= 100
      ? 'Harika! Günlük hedefini tamamladın 🎉'
      : `Hedefe ${goal - todayXP} XP kaldı. Devam et!`;

    // progress
    $('#pstatLessons').textContent = String(completedLessonsCount());
    $('#pstatWords').textContent = String(learnedWordCount());
    $('#pstatTime').textContent = formatDuration(totalSeconds());

    // reminder
    $('#remindTime').value = state.reminderTime || '19:00';
    if (state.reminderEnabled) {
      $('#remindNote').textContent = `Hatırlatma açık: her gün ${state.reminderTime} saatinde.`;
    } else {
      $('#remindNote').textContent = 'Günlük hatırlatma kapalı.';
    }

    // hero
    const course = getCourse();
    const next = getNextLesson();
    $('#heroKicker').textContent = next ? `BÖLÜM ${next.unitIndex + 1}` : 'TÜM DERSLER';
    $('#heroTitle').textContent = next ? next.unit.title : 'Tamamlandı!';
    $('#heroSub').textContent = next
      ? (state.audience === 'kid' ? 'Oyna, dinle ve öğren!' : 'Önce öğren, sonra alıştırma yap!')
      : 'Tebrikler, tüm dersleri bitirdin!';
    $('#levelBadge').textContent = state.audience === 'kid' ? `Seviye: ${course.level}` : `Seviye: ${course.level}`;

    // audience toggle
    $$('.aud-btn').forEach(b => b.classList.toggle('active', b.dataset.audience === state.audience));
  }

  function getTodayXP() {
    // store daily xp by date
    const k = 'xp_' + todayKey();
    return Number(state[k] || 0);
  }
  function addTodayXP(amount) {
    const k = 'xp_' + todayKey();
    state[k] = Number(state[k] || 0) + amount;
  }

  function getNextLesson() {
    const all = getAllLessons();
    return all.find(l => !isLessonDone(l.id)) || null;
  }

  // ---------- Learn Path ----------
  function renderPath() {
    const course = getCourse();
    const root = $('#lessonPath');
    const all = getAllLessons();
    const next = getNextLesson();
    let html = '';

    course.units.forEach((unit, ui) => {
      html += `<div class="path-unit-label" style="--uclr:${unit.color}">${escapeHtml(unit.title)}</div>`;
      unit.lessons.forEach((lesson, li) => {
        const globalIndex = ui * 10 + li; // just for offset pattern
        const done = isLessonDone(lesson.id);
        const current = next && next.id === lesson.id;
        const locked = !done && !current;
        const stars = lessonStars(lesson.id);
        const offsetClass = (li % 3 === 1) ? 'offset-l' : (li % 3 === 2) ? 'offset-r' : '';
        const nodeClass = ['path-node', done ? 'done' : '', current ? 'current' : '', locked ? 'locked' : ''].filter(Boolean).join(' ');
        const starStr = stars > 0 ? '⭐'.repeat(stars) + '☆'.repeat(3-stars) : '';
        const icon = locked ? '🔒' : (done ? '★' : lesson.icon);
        const showTooltip = current;

        html += `
          <div class="path-node-wrap ${offsetClass}">
            <button class="${nodeClass}" data-lesson="${lesson.id}" ${locked ? 'disabled' : ''} aria-label="${escapeHtml(lesson.title)}">
              ${showTooltip ? '<span class="node-tooltip">BAŞLA!</span>' : ''}
              <span class="node-icon">${icon}</span>
              ${done ? '<span class="node-crown">👑</span>' : ''}
              ${done ? `<span class="node-stars">${starStr}</span>` : ''}
            </button>
          </div>`;
        if (li < unit.lessons.length - 1) {
          html += `<div class="path-connector ${done ? 'done' : ''}"></div>`;
        }
      });
      // treasure chest after unit
      const unitDone = unit.lessons.every(l => isLessonDone(l.id));
      html += `
        <div class="path-connector ${unitDone ? 'done' : ''}"></div>
        <div class="path-node-wrap">
          <div class="path-node treasure ${unitDone ? 'done' : 'locked'}" aria-label="Sandık">
            <span class="node-icon">${unitDone ? '🎁' : '🧰'}</span>
          </div>
        </div>`;
    });

    root.innerHTML = html;

    $$('.path-node[data-lesson]', root).forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.lesson;
        if (!id || btn.disabled) return;
        startLesson(id);
      });
    });
  }
  // ---------- Practice Page ----------
  function renderPractice() {
    const all = getAllLessons();
    const done = all.filter(l => isLessonDone(l.id));
    const next = getNextLesson();
    const weak = all.filter(l => !isLessonDone(l.id)).slice(0, 1);
    const totalWords = getAllTeachItems().length;

    const cards = [
      {
        id: 'review', icon: '🧠', color: 'purple',
        title: 'Hızlı Tekrar',
        desc: 'Öğrendiğin kelimelerden karışık sorular çöz.',
        meta: done.length ? `${done.length} ders hazır` : 'Önce bir ders tamamla',
        action: () => startPractice('review')
      },
      {
        id: 'listen', icon: '🎧', color: 'blue',
        title: 'Dinleme Alıştırması',
        desc: 'Sesi dinle, doğru anlamı seç. Kulaklarını güçlendir!',
        meta: 'Sesli sorular',
        action: () => startPractice('listen')
      },
      {
        id: 'speak', icon: '🗣️', color: 'green',
        title: 'Sesli Tekrar',
        desc: 'Kelimeleri dinle ve tekrar et. Telaffuzunu duy.',
        meta: `${totalWords} kelime`,
        action: () => startPractice('speak')
      },
      {
        id: 'translate', icon: '🌐', color: 'orange',
        title: 'Çeviri Pratiği',
        desc: 'Türkçe ve hedef dil arasında hızlı çeviri yap.',
        meta: 'Yazmalı alıştırma',
        action: () => startPractice('translate')
      },
      {
        id: 'daily', icon: '⚡', color: 'yellow',
        title: 'Günlük Karışık',
        desc: 'Bugünün karışık alıştırması: dinle, seç, çevir.',
        meta: `${state.dailyGoal} XP hedef`,
        action: () => startPractice('mixed')
      },
      {
        id: 'next', icon: '📚', color: 'green',
        title: next ? `Sıradaki Ders: ${next.title}` : 'Tüm Dersler Bitti',
        desc: next ? 'Kaldığın yerden devam et.' : 'Harika! Tüm dersleri tamamladın.',
        meta: next ? `Bölüm ${next.unitIndex + 1}` : 'Tamamlandı',
        action: () => { if (next) startLesson(next.id); else toast('Tüm dersler tamamlandı! 🎉'); }
      }
    ];

    $('#practiceGrid').innerHTML = cards.map(c => `
      <div class="practice-card">
        <div class="practice-ico ${c.color}">${c.icon}</div>
        <div class="practice-meta">${escapeHtml(c.meta)}</div>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.desc)}</p>
        <button class="btn btn-primary btn-sm" data-practice="${c.id}">Başla</button>
      </div>
    `).join('');

    $$('#practiceGrid [data-practice]').forEach((btn, i) => {
      btn.addEventListener('click', () => cards[i].action());
    });
  }

  function getAllTeachItems() {
    const items = [];
    getAllLessons().forEach(l => {
      l.teach.forEach(t => items.push({ ...t, lessonId: l.id, lessonTitle: l.title }));
    });
    return items;
  }

  function startPractice(mode) {
    const all = getAllTeachItems();
    if (all.length === 0) { toast('Ders içeriği bulunamadı.'); return; }
    const lang = targetLang();

    // Build a temporary "practice lesson"
    let pool = all.slice();
    // prefer learned words if review
    if (mode === 'review') {
      const learned = pool.filter(it => state.learnedWords[wordKey(it.word)]);
      if (learned.length >= 4) pool = learned;
    }
    pool = shuffle(pool).slice(0, 10);

    const quiz = [];
    pool.forEach((it, idx) => {
      const target = trWord(it.word);
      const wrongPool = shuffle(all.filter(x => x.word !== it.word)).slice(0, 3).map(x => trWord(x.word));
      const options = shuffle([target, ...wrongPool]);
      const qType = mode === 'listen' ? 'listen'
        : mode === 'translate' ? 'translate'
        : mode === 'speak' ? 'listen'
        : (idx % 3 === 0 ? 'listen' : (idx % 3 === 1 ? 'choice' : 'translate'));

      if (qType === 'listen') {
        quiz.push({
          type: 'listen',
          prompt: 'Duyduğun kelimenin anlamı hangisi?',
          answer: it.tr,
          options: shuffle([it.tr, ...shuffle(all.filter(x=>x.word!==it.word)).slice(0,3).map(x=>x.tr)]),
          speak: target,
          hint: target
        });
      } else if (qType === 'translate') {
        quiz.push({
          type: 'translate',
          prompt: `"${it.tr}" nasıl söylenir?`,
          answer: target,
          options: [],
          speak: target,
          hint: `Cevabı ${lang.name} dilinde yaz.`
        });
      } else {
        quiz.push({
          type: 'choice',
          prompt: `"${it.tr}" ${lang.name} dilinde nedir?`,
          answer: target,
          options: options,
          speak: '',
          hint: ''
        });
      }
    });

    const fakeLesson = {
      id: 'practice_' + mode + '_' + Date.now(),
      title: 'Alıştırma',
      icon: '🎯',
      teach: [],
      quiz,
      isPractice: true
    };
    runLesson(fakeLesson);
  }
  // ---------- Lesson Engine ----------
  let currentLesson = null;
  let lessonQueue = [];    // array of steps
  let lessonIndex = 0;
  let lessonCorrect = 0;
  let lessonAnswered = 0;
  let lessonXP = 0;
  let lessonStartedAt = 0;
  let lessonTimer = null;
  let selectedOption = null;
  let answeredThis = false;
  let builtAnswer = [];    // for build type

  function wordKey(w) { return normalize(w); }

  function buildLessonSteps(lesson) {
    const steps = [];
    // Teach steps first
    (lesson.teach || []).forEach((t, i) => {
      steps.push({ kind: 'teach', item: t, index: i, totalTeach: lesson.teach.length });
    });
    // Quiz steps
    const lang = targetLang();
    (lesson.quiz || []).forEach((q, i) => {
      // resolve target-language answer/options at runtime
      const resolved = resolveQuestion(q, lesson);
      steps.push({ kind: 'quiz', item: resolved, index: i, totalQuiz: lesson.quiz.length });
    });
    return steps;
  }

  function resolveQuestion(q, lesson) {
    // q.answer/options may be in English base form; convert to target language for display/matching
    const lang = state.lang;
    const out = { ...q };

    // The source data uses English as the "answer" for word questions.
    // We detect: if the answer matches a TRANSLATIONS key, translate it.
    const answerIsTranslatable = !!TRANSLATIONS[q.answer] || Object.keys(TRANSLATIONS).some(k => k.toLowerCase() === q.answer.toLowerCase());
    const answerTr = trWord(q.answer);

    if (q.type === 'choice') {
      // If options look like English words that we know, translate them
      const optsAreEnglish = q.options.some(o => TRANSLATIONS[o]);
      if (optsAreEnglish) {
        out.options = q.options.map(o => trWord(o));
        out.answer = trWord(q.answer);
        out.speak = trWord(q.speak || q.answer);
        // but keep prompt as-is (it's in Turkish asking about meaning)
        // adjust prompt to include target language name
        out.prompt = q.prompt; // already Turkish
      } else {
        // options might be Turkish meanings (for "what does X mean?" questions)
        out.options = q.options.slice();
        out.answer = q.answer;
        // If the question asks for meaning of an English word, show the target word
        // detect pattern: "X" ne demek?
        const m = q.prompt.match(/"([^"]+)" ne demek/);
        if (m && TRANSLATIONS[m[1]]) {
          out.prompt = `"${trWord(m[1])}" ne demek?`;
          out.speak = trWord(m[1]);
        }
      }
    } else if (q.type === 'listen') {
      // speak the target word
      const speakBase = q.speak || q.answer;
      out.speak = trWord(speakBase);
      // options may be English words or Turkish meanings
      const optsAreEnglish = q.options.some(o => TRANSLATIONS[o]);
      if (optsAreEnglish) {
        out.options = q.options.map(o => trWord(o));
        out.answer = trWord(q.answer);
      } else {
        // options are Turkish meanings - keep them, answer is Turkish meaning
        out.options = q.options.slice();
        out.answer = q.answer;
      }
      out.prompt = q.prompt;
    } else if (q.type === 'translate') {
      // answer should be in target language
      out.answer = trWord(q.answer);
      out.speak = out.answer;
      out.options = [];
      // prompt is Turkish, keep it
      // but if prompt contains the English word in quotes as answer hint, adjust
      // e.g. "Günaydın" nasıl söylenir? -> answer is target lang
      out.prompt = q.prompt;
    } else if (q.type === 'build') {
      out.answer = trWord(q.answer);
      out.speak = out.answer;
    }
    return out;
  }

  function startLesson(lessonId) {
    const lesson = getLessonById(lessonId);
    if (!lesson) { toast('Ders bulunamadı.'); return; }
    runLesson(lesson);
  }

  function runLesson(lesson) {
    currentLesson = lesson;
    lessonQueue = buildLessonSteps(lesson);
    lessonIndex = 0;
    lessonCorrect = 0;
    lessonAnswered = 0;
    lessonXP = 0;
    lessonStartedAt = Date.now();
    selectedOption = null;
    answeredThis = false;
    builtAnswer = [];

    if (state.hearts <= 0) state.hearts = 5;

    $('#lessonHearts').textContent = `❤️ ${state.hearts}`;
    $('#lessonProgressFill').style.width = '0%';
    hideFeedback();
    openOverlay('#lessonOverlay');
    renderStep();
  }

  function closeLesson() {
    // record time
    if (lessonStartedAt) {
      const sec = Math.max(0, Math.round((Date.now() - lessonStartedAt) / 1000));
      state.totalSeconds = (state.totalSeconds || 0) + sec;
      saveState();
    }
    closeOverlay('#lessonOverlay');
    currentLesson = null;
    lessonQueue = [];
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    renderAll();
  }

  function renderStep() {
    if (!currentLesson) return;
    const step = lessonQueue[lessonIndex];
    const total = lessonQueue.length;
    const pct = total === 0 ? 0 : ((lessonIndex) / total) * 100;
    $('#lessonProgressFill').style.width = pct + '%';
    $('#lessonHearts').textContent = `❤️ ${state.hearts}`;
    hideFeedback();
    selectedOption = null;
    answeredThis = false;
    builtAnswer = [];

    if (!step) {
      showLessonResult();
      return;
    }

    const body = $('#lessonBody');
    const action = $('#btnLessonAction');

    if (step.kind === 'teach') {
      body.innerHTML = renderTeachStep(step.item, step.index, step.totalTeach);
      action.textContent = (lessonIndex < lessonQueue.length - 1) ? 'Devam Et' : 'Bitir';
      action.disabled = false;
      action.className = 'btn btn-primary btn-xl btn-block';
      wireTeachAudio(step.item);
    } else {
      body.innerHTML = renderQuizStep(step.item, step.index, step.totalQuiz);
      action.textContent = 'Kontrol Et';
      action.disabled = true;
      action.className = 'btn btn-primary btn-xl btn-block';
      wireQuizStep(step.item);
    }
  }

  function renderTeachStep(item, idx, total) {
    const lang = targetLang();
    const targetWord = trWord(item.word);
    return `
      <div class="lesson-kicker">📖 YENİ KELİME ${idx + 1} / ${total}</div>
      <div class="teach-card">
        <div class="teach-illus">${escapeHtml(item.emoji || '🦜')}</div>
        <div class="teach-word">${escapeHtml(targetWord)}</div>
        <div class="teach-tr">${escapeHtml(item.tr)}</div>
        <div class="teach-hint">${escapeHtml(item.hint || '')}</div>
        <div class="teach-audio-row">
          <button class="audio-btn" id="btnPlayTarget" data-say="${escapeHtml(targetWord)}" data-lang="${escapeHtml(ttsLang())}">
            <span class="aico">🔊</span> Dinle (${escapeHtml(lang.name)})
          </button>
          <button class="audio-btn" id="btnPlaySlow" data-say="${escapeHtml(targetWord)}" data-slow="1">
            <span class="aico">🐢</span> Yavaş
          </button>
        </div>
      </div>`;
  }

  function wireTeachAudio(item) {
    const targetWord = trWord(item.word);
    const b1 = $('#btnPlayTarget');
    const b2 = $('#btnPlaySlow');
    if (b1) b1.addEventListener('click', () => speak(targetWord, ttsLang()));
    if (b2) b2.addEventListener('click', () => {
      if (!('speechSynthesis' in window)) { toast('Ses desteklenmiyor.'); return; }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(targetWord);
      u.lang = ttsLang(); u.rate = 0.65;
      window.speechSynthesis.speak(u);
    });
    // auto speak once
    setTimeout(() => speak(targetWord, ttsLang()), 250);
  }
  function renderQuizStep(q, idx, total) {
    const lang = targetLang();
    const kicker = `🧩 SORU ${idx + 1} / ${total}`;
    if (q.type === 'listen') {
      return `
        <div class="lesson-kicker">${kicker}</div>
        <div class="lesson-prompt">Duyduğunu seç</div>
        <div class="listen-big">
          <button class="listen-btn" id="btnListenQ" aria-label="Dinle">🔊</button>
          <div class="listen-hint">
            ${escapeHtml(q.prompt || 'Duyduğun kelimenin anlamını seç.')}
            <small>İpucu için butona tekrar bas.</small>
          </div>
        </div>
        <div class="choices" id="choicesWrap">
          ${q.options.map((opt, i) => `
            <button class="choice-btn" data-opt="${escapeHtml(opt)}">${escapeHtml(opt)}</button>
          `).join('')}
        </div>`;
    }

    if (q.type === 'translate') {
      return `
        <div class="lesson-kicker">${kicker}</div>
        <div class="lesson-prompt">Bu cümleyi yaz</div>
        <div class="lesson-subprompt">${escapeHtml(q.prompt)}</div>
        <input type="text" class="answer-input" id="answerInput" placeholder="${escapeHtml(lang.name)} dilinde yaz..." autocomplete="off" autocapitalize="off" spellcheck="false" />
        <div style="margin-top:14px; display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-ghost btn-sm" id="btnHearAnswer">🔊 Cevabı dinle</button>
        </div>`;
    }

    // choice / default
    const promptHtml = q.speak
      ? `<button class="speak-inline" id="btnSpeakPrompt" aria-label="Dinle">🔊</button>${escapeHtml(q.prompt)}`
      : escapeHtml(q.prompt);
    return `
      <div class="lesson-kicker">${kicker}</div>
      <div class="lesson-prompt">${promptHtml}</div>
      ${q.hint ? `<div class="lesson-subprompt">${escapeHtml(q.hint)}</div>` : ''}
      <div class="choices" id="choicesWrap">
        ${q.options.map((opt) => `
          <button class="choice-btn" data-opt="${escapeHtml(opt)}">${escapeHtml(opt)}</button>
        `).join('')}
      </div>`;
  }

  function wireQuizStep(q) {
    const action = $('#btnLessonAction');
    action.disabled = true;
    selectedOption = null;

    // listen button
    const listenBtn = $('#btnListenQ');
    if (listenBtn) {
      listenBtn.addEventListener('click', () => speak(q.speak || q.answer, ttsLang()));
      setTimeout(() => speak(q.speak || q.answer, ttsLang()), 250);
    }
    const speakPrompt = $('#btnSpeakPrompt');
    if (speakPrompt) {
      speakPrompt.addEventListener('click', () => speak(q.speak || q.answer, ttsLang()));
    }
    const hearAns = $('#btnHearAnswer');
    if (hearAns) {
      hearAns.addEventListener('click', () => speak(q.speak || q.answer, ttsLang()));
    }

    // choice options
    const choices = $$('.choice-btn', $('#lessonBody'));
    choices.forEach(btn => {
      btn.addEventListener('click', () => {
        if (answeredThis) return;
        choices.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedOption = btn.dataset.opt || '';
        action.disabled = !selectedOption;
      });
    });

    // text input
    const inp = $('#answerInput');
    if (inp) {
      inp.addEventListener('input', () => {
        selectedOption = inp.value;
        action.disabled = !inp.value.trim();
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !action.disabled) {
          e.preventDefault();
          action.click();
        }
      });
      setTimeout(() => inp.focus(), 150);
    }
  }

  function hideFeedback() {
    const fb = $('#lessonFeedback');
    fb.classList.add('hidden');
    fb.classList.remove('ok', 'bad');
  }
  function showFeedback(ok, correctAnswer) {
    const fb = $('#lessonFeedback');
    fb.classList.remove('hidden', 'ok', 'bad');
    fb.classList.add(ok ? 'ok' : 'bad');
    $('#feedbackIcon').textContent = ok ? '✅' : '❌';
    $('#feedbackTitle').textContent = ok ? pick(['Harika!', 'Süper!', 'Doğru!', 'Aferin!']) : 'Doğru cevap:';
    $('#feedbackSub').textContent = ok
      ? pick(['Böyle devam et!', 'Çok iyisin!', 'Muhteşem gidiyorsun!'])
      : correctAnswer;
  }

  function checkAnswer() {
    const step = lessonQueue[lessonIndex];
    if (!step) return;
    if (step.kind === 'teach') {
      nextStep();
      return;
    }
    if (answeredThis) {
      nextStep();
      return;
    }

    const q = step.item;
    const userAns = (selectedOption || '').trim();
    if (!userAns) return;

    const ok = isAnswerCorrect(userAns, q);
    answeredThis = true;
    lessonAnswered++;
    state.totalAnswered = (state.totalAnswered || 0) + 1;

    if (ok) {
      lessonCorrect++;
      lessonXP += 10;
      state.totalCorrect = (state.totalCorrect || 0) + 1;
      playSfx(true);
    } else {
      state.hearts = Math.max(0, (state.hearts || 0) - 1);
      playSfx(false);
    }
    saveState();
    renderTopStats();

    // mark options
    const choices = $$('.choice-btn', $('#lessonBody'));
    choices.forEach(btn => {
      const val = btn.dataset.opt || '';
      btn.disabled = true;
      if (normalize(val) === normalize(q.answer)) btn.classList.add('correct');
      else if (btn.classList.contains('selected') && !ok) btn.classList.add('wrong');
    });
    const inp = $('#answerInput');
    if (inp) { inp.disabled = true; inp.classList.add(ok ? 'correct' : 'wrong'); }

    showFeedback(ok, q.answer);
    const action = $('#btnLessonAction');
    action.textContent = (lessonIndex < lessonQueue.length - 1) ? 'Devam Et' : 'Sonucu Gör';
    action.disabled = false;
    action.className = 'btn btn-xl btn-block ' + (ok ? 'btn-primary' : 'btn-primary');
    // style footer based on result
    const footer = $('#lessonFooter');
    footer.style.background = ok ? '#F3FBEA' : '#FFF5F5';
    footer.style.margin = '0 -24px -24px';
    footer.style.padding = '20px 24px 24px';
    footer.style.borderTopColor = ok ? '#C9EAA0' : '#FFD0D0';

    // out of hearts
    if (state.hearts <= 0) {
      $('#feedbackSub').textContent = (ok ? '' : `Doğru cevap: ${q.answer}. `) + 'Canların bitti ama dersi bitirebilirsin!';
    }
  }

  function isAnswerCorrect(userAns, q) {
    const u = normalize(userAns);
    const a = normalize(q.answer);
    if (u === a) return true;
    // accept small variations: ignore trailing punctuation, articles
    const strip = (s) => s.replace(/^(the|a|an|bir)\s+/,'').replace(/[?.!]+$/,'').trim();
    if (strip(u) === strip(a)) return true;
    // accept without ellipsis
    if (u.replace(/\.\.\./g,'').trim() === a.replace(/\.\.\./g,'').trim()) return true;
    return false;
  }

  function nextStep() {
    // reset footer style
    const footer = $('#lessonFooter');
    footer.style.background = '';
    footer.style.margin = '';
    footer.style.padding = '';
    footer.style.borderTopColor = '';

    lessonIndex++;
    if (lessonIndex >= lessonQueue.length) {
      showLessonResult();
    } else {
      renderStep();
    }
  }

  function showLessonResult() {
    const totalQ = lessonAnswered || lessonQueue.filter(s => s.kind === 'quiz').length || 1;
    const acc = totalQ > 0 ? Math.round((lessonCorrect / totalQ) * 100) : 100;
    let stars = 1;
    if (acc >= 90) stars = 3;
    else if (acc >= 60) stars = 2;

    const elapsed = Math.max(1, Math.round((Date.now() - lessonStartedAt) / 1000));
    const xpEarned = Math.max(10, lessonXP + (stars === 3 ? 10 : 0));
    const lesson = currentLesson;

    // Save progress
    if (lesson && !lesson.isPractice) {
      const prev = state.completed[lesson.id] || { stars: 0, xp: 0, best: 0 };
      state.completed[lesson.id] = {
        stars: Math.max(prev.stars || 0, stars),
        xp: (prev.xp || 0) + xpEarned,
        best: Math.max(prev.best || 0, acc)
      };
      // mark words as learned
      (lesson.teach || []).forEach(t => { state.learnedWords[wordKey(t.word)] = true; });
    } else {
      // practice: still mark learned words we saw in teach steps
      (lessonQueue || []).forEach(s => {
        if (s.kind === 'teach' && s.item && s.item.word) state.learnedWords[wordKey(s.item.word)] = true;
      });
    }

    addTodayXP(xpEarned);
    state.xp = (state.xp || 0) + xpEarned;
    ensureWeek();
    state.weekXp = (state.weekXp || 0) + xpEarned;
    touchStreak();
    // NOTE: time is added on closeLesson() to avoid double counting
    // restore a heart on good result
    if (acc >= 70 && state.hearts < 5) state.hearts = Math.min(5, state.hearts + 1);

    // prevent closeLesson() from double-adding the same session time
    lessonStartedAt = 0;

    saveState();
    renderTopStats();

    $('#lessonProgressFill').style.width = '100%';
    const body = $('#lessonBody');
    body.innerHTML = `
      <div class="result-screen">
        <div class="result-mascot">🦜</div>
        <div class="result-title ok">${acc >= 60 ? 'Ders Tamamlandı!' : 'Ders Bitti!'}</div>
        <div class="result-sub">${stars === 3 ? 'Mükemmel! Hepsini bildin.' : stars === 2 ? 'Çok iyi! Biraz daha pratik harika olur.' : 'Tamamladın! Tekrar ederek güçlendirebilirsin.'}</div>
        <div style="font-size:28px; margin-bottom:22px; letter-spacing:4px;">${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}</div>
        <div class="result-stats">
          <div class="rstat"><span class="rstat-val xp">+${xpEarned}</span><span class="rstat-lbl">XP</span></div>
          <div class="rstat"><span class="rstat-val acc">%${acc}</span><span class="rstat-lbl">Doğruluk</span></div>
          <div class="rstat"><span class="rstat-val time">${formatDuration(elapsed)}</span><span class="rstat-lbl">Süre</span></div>
        </div>
      </div>`;

    hideFeedback();
    const footer = $('#lessonFooter');
    footer.style.background = '';
    footer.style.margin = '';
    footer.style.padding = '';
    footer.style.borderTopColor = '';

    const action = $('#btnLessonAction');
    action.textContent = 'Devam Et';
    action.disabled = false;
    action.className = 'btn btn-primary btn-xl btn-block';

    // mark as finished so the generic click handler closes cleanly
    lessonQueue = [];
    lessonIndex = 0;
  }

  function playSfx(ok) {
    // simple beep using Web Audio (no external file)
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.type = 'sine';
      o.frequency.value = ok ? 740 : 220;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (ok ? 0.25 : 0.35));
      o.start();
      o.stop(ctx.currentTime + (ok ? 0.26 : 0.36));
      if (ok) {
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.connect(g2); g2.connect(ctx.destination);
        o2.type = 'sine'; o2.frequency.value = 980;
        g2.gain.setValueAtTime(0.0001, ctx.currentTime + 0.08);
        g2.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.1);
        g2.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
        o2.start(ctx.currentTime + 0.08);
        o2.stop(ctx.currentTime + 0.33);
      }
      setTimeout(() => ctx.close(), 500);
    } catch {}
  }
  // ---------- Video Page ----------
  let currentVideoIndex = 0;
  let videoPlaying = false;
  let videoTimer = null;

  function renderVideoList() {
    const list = $('#videoList');
    list.innerHTML = VIDEO_SCENES.map((v, i) => {
      const t = trWord(v.word);
      return `
        <button class="video-item ${i === currentVideoIndex ? 'active' : ''}" data-vid="${i}">
          <span class="video-item-num">${i + 1}</span>
          <div class="video-item-body">
            <span class="video-item-title">${escapeHtml(t)}</span>
            <span class="video-item-sub">${escapeHtml(v.tr)}</span>
          </div>
          <span class="video-item-ico">${v.icon}</span>
        </button>`;
    }).join('');
    $$('.video-item', list).forEach(btn => {
      btn.addEventListener('click', () => {
        currentVideoIndex = Number(btn.dataset.vid) || 0;
        renderVideoScene();
        renderVideoList();
      });
    });
  }

  function renderVideoScene(animate=true) {
    const v = VIDEO_SCENES[currentVideoIndex];
    if (!v) return;
    const t = trWord(v.word);
    const lang = targetLang();
    $('#videoStage').innerHTML = `
      <div class="scene ${animate ? 'scene-animate' : ''}">
        <div class="scene-sky">${v.sky}</div>
        <div class="scene-ground"></div>
        <div class="scene-bubble">
          <span class="scene-word">${escapeHtml(t)}</span>
          <span class="scene-translation">${escapeHtml(v.tr)}</span>
        </div>
        <div class="scene-chars">
          ${v.chars.map((c, i) => `<span class="char" style="animation-delay:${i*0.12}s">${c}</span>`).join('')}
        </div>
        <div class="scene-hint">💡 ${escapeHtml(v.hint)}</div>
      </div>`;
    $('#videoCaption').textContent = `${lang.flag} ${lang.name}: "${t}"  =  Türkçe: "${v.tr}"`;
  }

  function playVideoScene() {
    const v = VIDEO_SCENES[currentVideoIndex];
    if (!v) return;
    renderVideoScene(true);
    const t = trWord(v.word);
    speak(t, ttsLang());
    videoPlaying = true;
    $('#videoPlay').textContent = '⏸ Duraklat';
  }

  function stopVideoPlayback() {
    videoPlaying = false;
    $('#videoPlay').textContent = '▶ Oynat';
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (videoTimer) { clearTimeout(videoTimer); videoTimer = null; }
  }

  function wireVideo() {
    $('#videoPlay').addEventListener('click', () => {
      if (videoPlaying) { stopVideoPlayback(); return; }
      playVideoScene();
    });
    $('#videoPrev').addEventListener('click', () => {
      stopVideoPlayback();
      currentVideoIndex = (currentVideoIndex - 1 + VIDEO_SCENES.length) % VIDEO_SCENES.length;
      renderVideoScene(); renderVideoList();
    });
    $('#videoNext').addEventListener('click', () => {
      stopVideoPlayback();
      currentVideoIndex = (currentVideoIndex + 1) % VIDEO_SCENES.length;
      renderVideoScene(); renderVideoList();
    });
  }
  // ---------- Translate Page ----------
  let trDirection = 'tr2target'; // or 'target2tr'

  function renderTranslate() {
    const lang = targetLang();
    $('#trTargetLabel').textContent = lang.name;
    $('#trOutput').textContent = 'Çeviri burada görünecek...';
    $('#trOutput').classList.add('placeholder');
    $('#trInput').value = '';
    $('#trInput').placeholder = trDirection === 'tr2target'
      ? 'Çevirmek istediğini yaz... (örn: merhaba)'
      : `Çevirmek istediğini yaz... (örn: ${trWord('Hello')})`;

    // chips
    const chips = QUICK_PHRASES.slice();
    $('#trChips').innerHTML = chips.map(c => `<button class="chip" data-chip="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('');
    $$('#trChips .chip').forEach(btn => {
      btn.addEventListener('click', () => {
        $('#trInput').value = btn.dataset.chip;
        doTranslate();
      });
    });

    renderDictionary();
  }

  function doTranslate() {
    const lang = targetLang();
    const input = ($('#trInput').value || '').trim();
    const out = $('#trOutput');
    if (!input) {
      out.textContent = 'Çeviri burada görünecek...';
      out.classList.add('placeholder');
      return;
    }
    out.classList.remove('placeholder');

    if (trDirection === 'tr2target') {
      // Turkish -> target: find by Turkish meaning
      const result = lookupTRtoTarget(input, lang.id);
      out.textContent = result || `"${input}" için sözlükte karşılık bulunamadı. (Mini sözlükteki kelimeleri deneyebilirsin.)`;
    } else {
      // target -> Turkish
      const result = lookupTargetToTR(input, lang.id);
      out.textContent = result || `"${input}" için anlam bulunamadı.`;
    }
  }

  function lookupTRtoTarget(input, langId) {
    const n = normalize(input);
    // direct match by tr
    for (const item of getAllTeachItems()) {
      if (normalize(item.tr) === n || normalize(item.tr).includes(n) || n.includes(normalize(item.tr))) {
        // prefer exact
      }
    }
    // exact match first
    for (const item of getAllTeachItems()) {
      if (normalize(item.tr) === n) return trWord(item.word);
    }
    // partial
    const matches = [];
    for (const item of getAllTeachItems()) {
      if (normalize(item.tr).includes(n) || n.includes(normalize(item.tr))) {
        matches.push(trWord(item.word) + '  (' + item.tr + ')');
      }
    }
    if (matches.length) return matches.slice(0, 4).join('\n');
    // try common extras
    const extras = {
      'evet':'Yes','hayır':'No','merhaba':'Hello','günaydın':'Good morning','hoşça kal':'Goodbye',
      'lütfen':'Please','teşekkür ederim':'Thank you','su':'Water','kahve':'Coffee','çay':'Tea',
      'iyi geceler':'Good night','günaydın':'Good morning','nasılsın':'How are you?','iyiyim':'I am fine',
      'adın ne':'What is your name?','para':'Money','yardım et':'Help me','sol':'Left','sağ':'Right'
    };
    for (const [k,v] of Object.entries(extras)) {
      if (n === normalize(k) || n.includes(normalize(k))) return trWord(v);
    }
    return null;
  }

  function lookupTargetToTR(input, langId) {
    const n = normalize(input);
    // find which base word this corresponds to
    for (const item of getAllTeachItems()) {
      const tw = trWord(item.word);
      if (normalize(tw) === n) return item.tr;
    }
    // partial
    const matches = [];
    for (const item of getAllTeachItems()) {
      const tw = trWord(item.word);
      if (normalize(tw).includes(n) || n.includes(normalize(tw))) {
        matches.push(item.tr + '  (' + tw + ')');
      }
    }
    if (matches.length) return matches.slice(0, 4).join('\n');
    return null;
  }

  function renderDictionary() {
    const lang = targetLang();
    const items = getAllTeachItems();
    // unique by word
    const seen = new Set();
    const uniq = [];
    items.forEach(it => {
      const k = wordKey(it.word);
      if (seen.has(k)) return;
      seen.add(k);
      uniq.push(it);
    });
    $('#dictList').innerHTML = uniq.slice(0, 30).map(it => {
      const tw = trWord(it.word);
      return `
        <div class="dict-item">
          <div>
            <div class="dict-word">${escapeHtml(tw)}</div>
            <div class="dict-meaning">${escapeHtml(it.tr)}</div>
          </div>
          <button class="dict-speak" data-say="${escapeHtml(tw)}" aria-label="Dinle">🔊</button>
        </div>`;
    }).join('');
    $$('#dictList .dict-speak').forEach(btn => {
      btn.addEventListener('click', () => speak(btn.dataset.say, ttsLang()));
    });
  }

  function wireTranslate() {
    $('#trInput').addEventListener('input', doTranslate);
    $('#trClear').addEventListener('click', () => { $('#trInput').value=''; doTranslate(); });
    $('#trSwap').addEventListener('click', () => {
      trDirection = trDirection === 'tr2target' ? 'target2tr' : 'tr2target';
      const lang = targetLang();
      if (trDirection === 'tr2target') {
        $('.tr-label', $('#trInput').closest('.translate-side')).textContent = 'Türkçe';
        $('#trTargetLabel').textContent = lang.name;
      } else {
        $('.tr-label', $('#trInput').closest('.translate-side')).textContent = lang.name;
        $('#trTargetLabel').textContent = 'Türkçe';
      }
      $('#trInput').value = '';
      renderTranslate();
      // re-fix labels after renderTranslate resets
      if (trDirection === 'target2tr') {
        $('.tr-label', $('#trInput').closest('.translate-side')).textContent = lang.name;
        $('#trTargetLabel').textContent = 'Türkçe';
        $('#trInput').placeholder = `Çevirmek istediğini yaz... (örn: ${trWord('Hello')})`;
      }
    });
    $('#trSpeakOutput').addEventListener('click', () => {
      const txt = $('#trOutput').textContent;
      if (!txt || $('#trOutput').classList.contains('placeholder')) return;
      if (trDirection === 'tr2target') speak(txt.split('\n')[0], ttsLang());
      else speak(txt.split('\n')[0], 'tr-TR');
    });
    $('#trSpeakInput').addEventListener('click', () => {
      const txt = $('#trInput').value.trim();
      if (!txt) return;
      if (trDirection === 'tr2target') speak(txt, 'tr-TR');
      else speak(txt, ttsLang());
    });
    $('#trCopy').addEventListener('click', async () => {
      const txt = $('#trOutput').textContent;
      if (!txt || $('#trOutput').classList.contains('placeholder')) return;
      try { await navigator.clipboard.writeText(txt); toast('Kopyalandı!'); }
      catch { toast('Kopyalanamadı.'); }
    });
  }
  // ---------- Rank Page ----------
  function computeRank() {
    // Build a small leaderboard around the user
    const league = getLeague();
    const base = league.min;
    const userXP = state.weekXp || 0;
    // generate deterministic-ish bots based on league
    const names = ['Ayşe','Mehmet','Zeynep','Can','Elif','Ali','Deniz','Ece','Mert','Selin','Berk','Yasmin','Omar','Lina','Tom'];
    const bots = [];
    const seed = (state.name || 'user').length + base;
    for (let i = 0; i < 12; i++) {
      const n = names[(i + seed) % names.length];
      const xp = Math.max(0, Math.round((base * 0.2) + (userXP * (0.4 + ((i*37 % 60)/100))) + (i*23 % 120) - 30));
      bots.push({ name: n, xp, isMe: false, avatar: n.charAt(0) });
    }
    const me = { name: state.name || 'Sen', xp: userXP, isMe: true, avatar: (state.name||'K').charAt(0).toUpperCase() };
    const all = [...bots, me].sort((a,b) => b.xp - a.xp);
    all.forEach((r, i) => r.pos = i + 1);
    const rank = (all.find(r => r.isMe) || {pos: all.length}).pos;
    return { list: all, rank, league };
  }

  function renderRank() {
    const { list, rank, league } = computeRank();
    $('#leagueBannerIco').textContent = league.icon;
    $('#leagueBannerName').textContent = league.name;
    $('#leagueBannerSub').textContent = league.next
      ? `İlk 5'e gir, ${league.next} Ligi'ne çık!`
      : 'Zirvedesin! Elmas Ligdesin.';

    $('#rankList').innerHTML = list.slice(0, 12).map(r => `
      <div class="rank-row ${r.isMe ? 'me' : ''}">
        <div class="rank-pos ${r.pos <= 3 ? 'top' : ''}">${r.pos}</div>
        <div class="rank-avatar">${escapeHtml(r.avatar)}</div>
        <div class="rank-name">${escapeHtml(r.name)} ${r.isMe ? '<small>Bu sensin</small>' : ''}</div>
        <div class="rank-xp">${r.xp} XP</div>
      </div>
    `).join('');

    $$('.tier').forEach(t => t.classList.toggle('active', t.dataset.tier === league.id));
    $('#myRankBig').textContent = '#' + rank;
    $('#myRankXP').textContent = String(state.xp || 0);
    $('#myRankStreak').textContent = String(state.streak || 0);
  }

  // ---------- Profile ----------
  function renderProfile() {
    $('#profileAvatar').textContent = (state.name || 'K').trim().charAt(0).toUpperCase() || 'K';
    $('#profileName').textContent = state.name || 'Misafir';
    const course = getCourse();
    $('#profileMode').textContent = `${state.audience === 'kid' ? 'Çocuk' : 'Yetişkin'} modu • ${targetLang().name}`;
    $('#inpName').value = state.name || '';
    $('#inpGoal').value = String(state.dailyGoal || 50);
    $('#inpAudience').value = state.audience || 'adult';

    $('#sumXP').textContent = String(state.xp || 0);
    $('#sumLevel').textContent = String(getLevel());
    $('#sumStreak').textContent = String(state.streak || 0) + ' gün';
    $('#sumLessons').textContent = String(completedLessonsCount());
    $('#sumWords').textContent = String(learnedWordCount());
    $('#sumTime').textContent = formatDuration(totalSeconds());
    $('#sumAcc').textContent = accuracy() ? ('%' + accuracy()) : '-%';
  }

  function wireProfile() {
    $('#btnSaveProfile').addEventListener('click', () => {
      const name = ($('#inpName').value || '').trim() || 'Misafir';
      state.name = name.slice(0, 24);
      state.dailyGoal = Number($('#inpGoal').value) || 50;
      const aud = $('#inpAudience').value;
      if (aud === 'kid' || aud === 'adult') state.audience = aud;
      saveState();
      renderAll();
      toast('Profil kaydedildi!');
    });
    $('#btnReset').addEventListener('click', () => {
      if (!confirm('Tüm ilerlemeni silmek istediğine emin misin?')) return;
      state = defaultState();
      state.onboarded = true; // skip splash
      saveState();
      renderAll();
      toast('İlerleme sıfırlandı.');
    });
    $('#btnInstall').addEventListener('click', handleInstall);
  }
  // ---------- Onboarding ----------
  let obStep = 0;
  let obData = { audience: 'adult', lang: 'en', name: '' };

  function startOnboarding() {
    obStep = 0;
    obData = { audience: state.audience || 'adult', lang: state.lang || 'en', name: state.name === 'Misafir' ? '' : (state.name||'') };
    openOverlay('#onboard');
    renderOnboard();
  }

  function renderOnboard() {
    const root = $('#onboardStep');
    const dots = (n, active) => `<div class="ob-progress">${Array.from({length:n}).map((_,i)=>`<span class="ob-dot ${i===active?'active':''}"></span>`).join('')}</div>`;

    if (obStep === 0) {
      root.innerHTML = `
        ${dots(3,0)}
        <h2 class="ob-title">Kimi öğretelim? 👋</h2>
        <p class="ob-sub">Lisango hem çocuklar hem yetişkinler için uygundur. Sana uygun modu seç.</p>
        <div class="ob-choices">
          <button class="ob-choice ${obData.audience==='adult'?'selected':''}" data-ob-aud="adult">
            <span class="ob-choice-ico">🧑</span>
            <span class="ob-choice-name">Yetişkin</span>
            <span class="ob-choice-desc">Günlük hayatta işe yarayan kelime ve cümleler.</span>
          </button>
          <button class="ob-choice ${obData.audience==='kid'?'selected':''}" data-ob-aud="kid">
            <span class="ob-choice-ico">🧒</span>
            <span class="ob-choice-name">Çocuk</span>
            <span class="ob-choice-desc">Oyun gibi, eğlenceli ve kolay dersler.</span>
          </button>
        </div>
        <div class="ob-actions">
          <button class="btn btn-primary btn-xl" id="obNext">Devam Et</button>
        </div>`;
      $$('#onboardStep [data-ob-aud]').forEach(btn => {
        btn.addEventListener('click', () => {
          obData.audience = btn.dataset.obAud;
          $$('#onboardStep [data-ob-aud]').forEach(b => b.classList.toggle('selected', b.dataset.obAud === obData.audience));
        });
      });
      $('#obNext').addEventListener('click', () => { obStep = 1; renderOnboard(); });
    }
    else if (obStep === 1) {
      root.innerHTML = `
        ${dots(3,1)}
        <h2 class="ob-title">Hangi dili öğrenmek istiyorsun? 🌍</h2>
        <p class="ob-sub">İstediğin zaman değiştirebilirsin.</p>
        <div class="ob-choices">
          ${LANGUAGES.map(l => `
            <button class="ob-choice ${obData.lang===l.id?'selected':''}" data-ob-lang="${l.id}">
              <span class="ob-choice-ico">${l.flag}</span>
              <span class="ob-choice-name">${escapeHtml(l.name)}</span>
              <span class="ob-choice-desc">"${escapeHtml(l.hello)}"</span>
            </button>
          `).join('')}
        </div>
        <div class="ob-actions">
          <button class="btn btn-secondary" id="obBack">Geri</button>
          <button class="btn btn-primary btn-xl" id="obNext">Devam Et</button>
        </div>`;
      $$('#onboardStep [data-ob-lang]').forEach(btn => {
        btn.addEventListener('click', () => {
          obData.lang = btn.dataset.obLang;
          $$('#onboardStep [data-ob-lang]').forEach(b => b.classList.toggle('selected', b.dataset.obLang === obData.lang));
        });
      });
      $('#obBack').addEventListener('click', () => { obStep = 0; renderOnboard(); });
      $('#obNext').addEventListener('click', () => { obStep = 2; renderOnboard(); });
    }
    else if (obStep === 2) {
      root.innerHTML = `
        ${dots(3,2)}
        <h2 class="ob-title">Adın ne? ✨</h2>
        <p class="ob-sub">Seni böyle çağıracağız. İstersen boş bırakabilirsin.</p>
        <div class="name-input-wrap">
          <input type="text" class="name-input" id="obName" placeholder="Adın" maxlength="24" value="${escapeHtml(obData.name||'')}" />
        </div>
        <div class="ob-actions">
          <button class="btn btn-secondary" id="obBack">Geri</button>
          <button class="btn btn-primary btn-xl" id="obFinish">Başla!</button>
        </div>`;
      $('#obBack').addEventListener('click', () => { obStep = 1; renderOnboard(); });
      $('#obFinish').addEventListener('click', finishOnboarding);
      $('#obName').addEventListener('keydown', (e) => { if (e.key === 'Enter') finishOnboarding(); });
      setTimeout(() => { const i = $('#obName'); if(i) i.focus(); }, 150);
    }
  }

  function finishOnboarding() {
    const nameInput = $('#obName');
    const name = (nameInput ? nameInput.value : obData.name || '').trim() || 'Misafir';
    state.name = name.slice(0, 24);
    state.audience = obData.audience;
    state.lang = obData.lang;
    state.onboarded = true;
    if (!state.lastActiveDate) touchStreak();
    ensureWeek();
    saveState();
    closeOverlay('#onboard');
    showApp();
    renderAll();
    toast(`Hoş geldin ${state.name}! 🎉`);
    // friendly first speak
    setTimeout(() => {
      const lang = targetLang();
      speak(lang.hello, lang.speech);
    }, 400);
  }
  // ---------- Assistant ----------
  function addAssistantMsg(role, text) {
    const wrap = $('#assistantMessages');
    const div = document.createElement('div');
    div.className = 'amsg ' + (role === 'user' ? 'user' : 'bot');
    if (role === 'bot') {
      div.innerHTML = `<div class="amsg-avatar">🦜</div><div class="amsg-bubble"></div>`;
      div.querySelector('.amsg-bubble').textContent = text;
    } else {
      div.innerHTML = `<div class="amsg-bubble"></div>`;
      div.querySelector('.amsg-bubble').textContent = text;
    }
    wrap.appendChild(div);
    wrap.scrollTop = wrap.scrollHeight;
  }

  function assistantReply(input) {
    const t = normalize(input);
    const lang = targetLang();
    const next = getNextLesson();
    const todayXP = getTodayXP();
    const goal = state.dailyGoal || 50;

    if (!t) return "Bir şey yazabilirsin 🙂";
    if (t.includes('nasıl') && (t.includes('çalış') || t.includes('kullan'))) {
      return `Lisango'da önce "Öğren" sekmesinden dersi açarsın. Her derste kelimeleri dinlersin, sonra alıştırma sorularını çözersin. XP kazanır, seri yaparsın ve lig atlarsın! Şu an ${lang.name} öğreniyorsun.`;
    }
    if (t.includes('hedef')) {
      if (todayXP >= goal) return `Günlük hedefin ${goal} XP ve şu an ${todayXP} XP ile hedefini tamamladın! Harikasın 🎉`;
      return `Günlük hedefin ${goal} XP. Şu an ${todayXP} XP kazandın. Hedefe ${goal - todayXP} XP kaldı. Bir ders daha çözer misin?`;
    }
    if (t.includes('motive') || t.includes('moral') || t.includes('üzgün')) {
      return pick([
        `Harika gidiyorsun ${state.name}! Günde sadece 5 dakika bile büyük fark yaratır. 💪`,
        `${state.streak} günlük serin var! Devam edersen ${lang.name} çok hızlı gelişir.`,
        'Küçük adımlar büyük sonuçlar getirir. Hadi bir ders daha yapalım! 🚀'
      ]);
    }
    if (t.includes('hatırlatma') || t.includes('hatirlatma') || t.includes('bildirim')) {
      return `Hatırlatma kurmak için Profil veya Öğren sayfasındaki "Hatırlatma" kutusundan saat seçip "Ayarla"ya bas. Tarayıcı izni verirsen sana bildirim gönderirim. Şu an: ${state.reminderEnabled ? 'Açık ('+state.reminderTime+')' : 'Kapalı'}.`;
    }
    if (t.includes('kaç') && (t.includes('kelime') || t.includes('xp') || t.includes('puan'))) {
      return `Toplam ${state.xp} XP'n var, ${learnedWordCount()} kelime öğrendin ve ${completedLessonsCount()} ders tamamladın. Seviyen: ${getLevel()}.`;
    }
    if (t.includes('seri') || t.includes('streak')) {
      return `Serin ${state.streak} gün. Her gün en az bir ders yaparak serini koru! 🔥`;
    }
    if (t.includes('hangi dil') || t.includes('dil değiş')) {
      return `Şu an ${lang.flag} ${lang.name} öğreniyorsun. Değiştirmek için üstteki dil butonuna tıkla.`;
    }
    if (t.includes('merhaba') || t.includes('selam')) {
      return `Merhaba ${state.name}! 👋 Bugün ${lang.name} pratiği yapalım mı? ${next ? `Sıradaki dersin: "${next.title}".` : 'Tüm dersleri bitirmişsin!'}`;
    }
    if (t.includes('öner') || t.includes('ne yap')) {
      if (next) return `Sana sıradaki dersi öneririm: "${next.title}" (${next.unit.title}). "Öğren" sayfasından başlayabilirsin.`;
      return 'Tüm dersleri bitirdin! Alıştırma sayfasından "Hızlı Tekrar" yapabilirsin.';
    }
    if (t.includes('teşekkür') || t.includes('tesekkur') || t.includes('sağ ol')) {
      return 'Rica ederim! Öğrenmeye devam 💚';
    }
    // default helpful
    return `Anladım. Sana şunlarda yardım edebilirim: günlük hedefini söyleyebilirim, hatırlatma kurmanı anlatabilirim, motive edebilirim ya da sıradaki dersini önerebilirim. ${next ? `Sıradaki ders: "${next.title}".` : ''}`;
  }

  function wireAssistant() {
    const panel = $('#assistantPanel');
    const fab = $('#assistantFab');
    const open = () => { panel.classList.remove('hidden'); fab.classList.add('hidden'); $('#assistantInput').focus(); };
    const close = () => { panel.classList.add('hidden'); fab.classList.remove('hidden'); };

    fab.addEventListener('click', open);
    $('#btnAssistantSide').addEventListener('click', open);
    $('#btnCloseAssistant').addEventListener('click', close);

    $('#assistantForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('#assistantInput');
      const text = inp.value.trim();
      if (!text) return;
      addAssistantMsg('user', text);
      inp.value = '';
      setTimeout(() => addAssistantMsg('bot', assistantReply(text)), 250);
    });
    $$('#assistantQuick .quick-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const q = chip.dataset.q || chip.textContent;
        addAssistantMsg('user', q);
        setTimeout(() => addAssistantMsg('bot', assistantReply(q)), 200);
      });
    });
  }

  function initAssistantGreeting() {
    const wrap = $('#assistantMessages');
    if (wrap.children.length) return;
    const lang = targetLang();
    addAssistantMsg('bot', `Merhaba! Ben Lisango Asistan 🦜 ${lang.flag} ${lang.name} öğrenmene yardım edeceğim. Ne yapmak istersin?`);
  }
  // ---------- Reminders ----------
  function wireReminders() {
    $('#btnSetRemind').addEventListener('click', async () => {
      const t = $('#remindTime').value || '19:00';
      state.reminderTime = t;
      state.reminderEnabled = true;
      saveState();
      renderSideStats();
      const perm = await ensureNotificationPermission();
      if (perm === 'granted') {
        toast(`Hatırlatma kuruldu: ${t}`);
        // show a test notification quickly? no, just confirm
        scheduleReminderCheck();
      } else {
        toast(`Hatırlatma kaydedildi (${t}). Bildirim izni verilmediği için bildirim gösterilemeyebilir.`);
      }
    });
    $('#btnNotify').addEventListener('click', async () => {
      const perm = await ensureNotificationPermission();
      if (perm === 'granted') {
        showNotification('Lisango hatırlatma açık! 🔔', 'Bugünkü hedefini tamamlamayı unutma.');
        state.reminderEnabled = true;
        saveState();
        renderSideStats();
      } else {
        showInfo('Bildirim İzni', '<p>Bildirim izni verilmedi. Tarayıcı ayarlarından bildirimlere izin verebilir, sonra tekrar deneyebilirsin.</p><p style="margin-top:10px;color:#777;font-size:14px;">Not: Hatırlatmalar uygulama/pencere açıkken çalışır. Telefon hatırlatması gibi her durumda çalışması için uygulamayı PWA olarak yüklemen önerilir.</p>');
      }
    });
  }

  async function ensureNotificationPermission() {
    if (!('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    try {
      const p = await Notification.requestPermission();
      return p;
    } catch { return 'denied'; }
  }

  function showNotification(title, body) {
    if (!('Notification' in window)) { toast(title); return; }
    if (Notification.permission !== 'granted') { toast(title); return; }
    try {
      const n = new Notification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' });
      n.onclick = () => { window.focus(); n.close(); };
    } catch { toast(title); }
  }

  let reminderInterval = null;
  function scheduleReminderCheck() {
    if (reminderInterval) clearInterval(reminderInterval);
    // check every 30 seconds
    reminderInterval = setInterval(checkReminder, 30000);
    checkReminder();
  }

  function checkReminder() {
    if (!state.reminderEnabled) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2,'0');
    const mm = String(now.getMinutes()).padStart(2,'0');
    const cur = `${hh}:${mm}`;
    const target = state.reminderTime || '19:00';
    const today = todayKey();
    if (cur === target && state.lastReminderDay !== today) {
      state.lastReminderDay = today;
      saveState();
      const todayXP = getTodayXP();
      const goal = state.dailyGoal || 50;
      if (todayXP >= goal) {
        showNotification('Lisango 🔔', 'Bugünkü hedefini zaten tamamladın! Harikasın 🎉');
      } else {
        showNotification('Lisango hatırlatma 🔔', `Günlük hedefe ${goal - todayXP} XP kaldı. Kısa bir ders yapalım mı?`);
      }
    }
  }
  // ---------- Navigation / UI wiring ----------
  function showApp() {
    $('#splash').classList.add('hidden');
    $('#app').classList.remove('hidden');
  }
  function showSplash() {
    $('#splash').classList.remove('hidden');
    $('#app').classList.add('hidden');
  }

  function goPage(page) {
    $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === page));
    $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
    // render page-specific
    if (page === 'learn') { renderPath(); renderSideStats(); }
    if (page === 'practice') renderPractice();
    if (page === 'video') { renderVideoList(); renderVideoScene(false); }
    if (page === 'translate') renderTranslate();
    if (page === 'rank') renderRank();
    if (page === 'profile') renderProfile();
    // scroll top of content
    const content = document.querySelector('.content');
    if (content) content.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    saveState();
  }

  function wireNav() {
    $$('.nav-item[data-page]').forEach(btn => {
      btn.addEventListener('click', () => goPage(btn.dataset.page));
    });
    // also data-goto buttons
    document.body.addEventListener('click', (e) => {
      const g = e.target.closest('[data-goto]');
      if (g) { goPage(g.dataset.goto); }
    });
    $('#homeBrand').addEventListener('click', () => goPage('learn'));
    $('#homeBrand').addEventListener('keydown', (e) => { if (e.key === 'Enter') goPage('learn'); });
    $('#mobileHome').addEventListener('click', () => goPage('learn'));
  }

  // ---------- Language modal ----------
  function renderLangModal() {
    const grid = $('#langGrid');
    grid.innerHTML = LANGUAGES.map(l => `
      <button class="lang-card ${state.lang === l.id ? 'active' : ''}" data-lang="${l.id}">
        <span class="lang-card-flag">${l.flag}</span>
        <span class="lang-card-name">${escapeHtml(l.name)}</span>
        <span class="lang-card-hello">${escapeHtml(l.hello)}</span>
      </button>
    `).join('');
    $$('#langGrid [data-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        saveState();
        renderTopStats();
        renderSideStats();
        renderLangModal();
        // refresh current page
        const active = $('.nav-item.active');
        if (active) goPage(active.dataset.page);
        closeOverlay('#langModal');
        toast(`Dil değiştirildi: ${targetLang().name}`);
      });
    });
  }
  function wireLangModal() {
    $('#langPickerBtn').addEventListener('click', () => { renderLangModal(); openOverlay('#langModal'); });
    $('#btnCloseLang').addEventListener('click', () => closeOverlay('#langModal'));
    $('#langModal').addEventListener('click', (e) => { if (e.target === $('#langModal')) closeOverlay('#langModal'); });
  }

  // ---------- Info modal / generic ----------
  function wireModals() {
    $('#btnCloseInfo').addEventListener('click', () => closeOverlay('#infoModal'));
    $('#btnOkInfo').addEventListener('click', () => closeOverlay('#infoModal'));
    $('#infoModal').addEventListener('click', (e) => { if (e.target === $('#infoModal')) closeOverlay('#infoModal'); });
    $('#onboard').addEventListener('click', (e) => {
      // don't close onboarding by backdrop
    });
  }

  // ---------- Lesson action button ----------
  function wireLesson() {
    $('#btnCloseLesson').addEventListener('click', () => {
      if (confirm('Dersden çıkmak istiyor musun? İlerlemen bu ders için kaydedilmeyebilir.')) {
        closeLesson();
      }
    });
    $('#btnLessonAction').addEventListener('click', () => {
      const step = lessonQueue[lessonIndex];
      if (!step) {
        // result screen continue
        closeLesson();
        return;
      }
      if (step.kind === 'teach') {
        nextStep();
        return;
      }
      if (answeredThis) {
        nextStep();
        return;
      }
      checkAnswer();
    });
  }

  // ---------- Avatar / profile quick ----------
  function wireAvatar() {
    $('#btnAvatar').addEventListener('click', () => goPage('profile'));
  }

  // ---------- Audience toggle ----------
  function wireAudienceToggle() {
    $$('.aud-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const aud = btn.dataset.audience;
        if (aud !== 'adult' && aud !== 'kid') return;
        state.audience = aud;
        saveState();
        renderAll();
        toast(aud === 'kid' ? 'Çocuk modu açıldı' : 'Yetişkin modu açıldı');
      });
    });
  }

  // ---------- PWA install ----------
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });
  async function handleInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (res && res.outcome === 'accepted') toast('Uygulama yükleniyor!');
      return;
    }
    // iOS or unsupported
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos) {
      showInfo('Uygulamayı Yükle', '<p>iPhone/iPad için:</p><p style="margin-top:8px">1. Safari\'de <b>Paylaş</b> butonuna bas.<br>2. <b>Ana Ekrana Ekle</b> seçeneğini seç.<br>3. Lisango ana ekranına eklenecek.</p>');
      return;
    }
    showInfo('Uygulamayı Yükle (PWA / APK)', `
      <p><b>PWA olarak yüklemek (en kolay):</b></p>
      <p style="margin-top:6px">Chrome menüsünden <b>"Uygulamayı yükle"</b> veya <b>"Ana ekrana ekle"</b> seçeneğini kullan.</p>
      <hr style="border:none;border-top:2px solid #eee;margin:14px 0">
      <p><b>APK üretmek için (Windows/PC):</b></p>
      <p style="margin-top:6px">1. Bu projeyi bir web sunucusunda yayınla (GitHub Pages / Netlify).<br>
      2. <b>https://www.pwabuilder.com</b> adresine git.<br>
      3. Yayınladığın URL'yi gir.<br>
      4. <b>Package for stores → Android</b> seç.<br>
      5. Oluşan APK/AAB dosyasını indir.</p>
      <p style="margin-top:10px;color:#777;font-size:14px">Not: Bu ortamda Android SDK olmadığı için APK doğrudan üretilemedi; ama uygulama PWA olarak tam çalışır ve PWABuilder ile APK'ya dönüştürülebilir.</p>
    `);
  }

  // ---------- Service worker ----------
  function registerSW() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  // ---------- Render all ----------
  function renderAll() {
    ensureWeek();
    renderTopStats();
    renderSideStats();
    renderPath();
    renderPractice();
    renderVideoList();
    renderVideoScene(false);
    renderTranslate();
    renderRank();
    renderProfile();
  }

  // ---------- Boot ----------
  function boot() {
    wireNav();
    wireLangModal();
    wireModals();
    wireLesson();
    wireAvatar();
    wireAudienceToggle();
    wireProfile();
    wireTranslate();
    wireVideo();
    wireAssistant();
    wireReminders();
    registerSW();
    scheduleReminderCheck();

    // Start button
    $('#btnStart').addEventListener('click', () => {
      if (state.onboarded) { showApp(); renderAll(); goPage('learn'); }
      else startOnboarding();
    });

    // Restore session
    if (state.onboarded) {
      // show splash briefly? no, go straight to app
      showApp();
      renderAll();
      goPage('learn');
      initAssistantGreeting();
      // daily streak touch on open
      const before = state.lastActiveDate;
      touchStreak();
      if (state.lastActiveDate !== before) { saveState(); renderTopStats(); renderSideStats(); }
    } else {
      showSplash();
    }

    // initial assistant greeting seed
    initAssistantGreeting();

    // close modals on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeOverlay('#langModal');
        closeOverlay('#infoModal');
        // don't close lesson/onboard accidentally
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
