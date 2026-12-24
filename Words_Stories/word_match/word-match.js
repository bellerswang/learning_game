(() => {
    'use strict';

    const STORAGE_KEY = 'word-match-v2';
    const LEGACY_KEY = 'word-match-v1';
    const ALL_TOPICS = 'all';
    const MIXED_PIC = 'mixed';
    const PIC_LEVELS = [1, 2, 3, 4, 5, 6];
    const RIVALS = ['pumpkin', 'enormous'];
    const WRONG_MS = 520;
    const BADGE_EVERY = 5;
    const WEEK_TARGET = 3;

    const MODES = [
        { id: 'en_zh', name: 'Word ↔ 中文', short: 'EN–中', icon: '🀄', desc: 'Match English words to Chinese meanings' },
        { id: 'opposites', name: 'Opposites', short: 'Opposites', icon: '⚖️', desc: 'Pair words with their exact opposite' },
        { id: 'clue', name: 'Word ↔ Clue', short: 'Clues', icon: '🔍', desc: 'Read a short English clue and find the word' },
        { id: 'gap', name: 'Sentence Lab', short: 'Sentences', icon: '📝', desc: 'Fill the missing word inside a real sentence' },
        { id: 'picture', name: 'Picture Warm-up', short: 'Pictures', icon: '🖼️', desc: 'Classic 60-word photo match (all unlocked)' },
        { id: 'memory', name: 'Memory Flip 翻牌配对', short: 'Flip', icon: '🃏', desc: 'Flip cards: 词↔图 or 词↔释义' }
    ];

    const FLIP_KINDS = [
        { id: 'pic', name: '词↔图', note: 'Word ↔ Picture' },
        { id: 'zh', name: '词↔释义', note: 'Word ↔ Meaning' }
    ];

    const DIFFICULTIES = {
        standard: { id: 'standard', label: 'Standard', note: 'No decoys', pairs: 8, cluePairs: 6, decoys: 0, gapCount: 8, gapChoices: 4 },
        challenge: { id: 'challenge', label: 'Challenge', note: '+3 decoys', pairs: 8, cluePairs: 6, decoys: 3, gapCount: 10, gapChoices: 4 },
        master: { id: 'master', label: 'Master', note: 'Harder mix', pairs: 10, cluePairs: 8, decoys: 4, gapCount: 12, gapChoices: 6 }
    };

    const $ = (id) => document.getElementById(id);
    const el = {
        setup: $('setup-screen'), play: $('play-screen'),
        modeList: $('mode-list'),
        flipRow: $('flip-row'), flipList: $('flip-list'),
        difficultyRow: $('difficulty-row'), difficultyList: $('difficulty-list'),
        stickerLine: $('sticker-line'),
        topicSection: $('topic-section'), topicTitle: $('topic-title'), topicList: $('topic-list'),
        start: $('start-button'),
        rewardLine: $('reward-line'), rewardNote: $('reward-note'),
        masteryLine: $('mastery-line'),
        setupMessage: $('setup-message'),
        roundLabel: $('round-label'), modeBadge: $('mode-badge'),
        hudTime: $('time'), hudPairsLabel: $('pairs-label'), hudPairs: $('pairs'),
        hudMistakes: $('mistakes'), hudStreak: $('streak'),
        matchArea: $('match-area'), colLeft: $('col-left'), colRight: $('col-right'),
        picBoard: $('pic-board'),
        flipBoard: $('flip-board'),
        gapArea: $('gap-area'), gapProgress: $('gap-progress'), gapSentence: $('gap-sentence'),
        gapChoices: $('gap-choices'), gapHint: $('gap-hint'), gapSpeak: $('gap-speak'),
        gapHintBtn: $('gap-hint-btn'),
        focus: $('focus'), message: $('game-message'),
        resultOverlay: $('result-overlay'), resultArt: $('result-art'),
        resultEyebrow: $('result-eyebrow'), resultTitle: $('result-title'),
        resultStars: $('result-stars'), resultDetails: $('result-details'),
        resultReward: $('result-reward'), reviewBtn: $('review-button'),
        nextBtn: $('next-button'), levelsBtn: $('levels-button'),
        statsOverlay: $('stats-overlay'), statsTotal: $('stats-total'),
        statsMastery: $('stats-mastery'), statsDays: $('stats-days'),
        statsWeeks: $('stats-weeks'), statsWeekGoal: $('stats-week-goal'),
        statsWeekFill: $('stats-week-fill'), statsMissed: $('stats-missed')
    };

    let topics = [];
    let bank = [];
    let bankByWord = new Map();
    let picWords = [];
    let saved = loadSaved();
    let mode = saved.lastMode || 'en_zh';
    let difficulty = saved.lastDifficulty || 'challenge';
    let topic = saved.lastTopic || ALL_TOPICS;
    let picLevel = '1';
    let flipKind = saved.lastFlipKind || 'pic';
    let state = null;
    let lastMissed = [];

    function emptySave() {
        return {
            days: {},
            stars: 0,
            wrong: {},
            wordStats: {}, // word -> { seen, wrong, ok, lastSeen }
            best: {},      // key -> ms
            lastMode: 'en_zh',
            lastDifficulty: 'challenge',
            lastTopic: ALL_TOPICS,
            lastFlipKind: 'pic',
            flipRounds: { pic: 0, zh: 0 },
            stickers: { pic: 0, zh: 0 }
        };
    }

    function loadSaved() {
        let data = null;
        try { data = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (_) { /* ignore */ }
        if (!data) {
            // Soft migrate legacy v1 stats if present
            try {
                const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
                if (legacy && typeof legacy === 'object') {
                    const fresh = emptySave();
                    fresh.days = sanitizeCounts(legacy.days);
                    fresh.wrong = sanitizeCounts(legacy.wrong);
                    fresh.stars = Object.values(fresh.days).reduce((a, b) => a + b, 0);
                    return fresh;
                }
            } catch (_) { /* ignore */ }
            return emptySave();
        }
        return {
            days: sanitizeCounts(data.days),
            stars: Number.isInteger(data.stars) && data.stars >= 0 ? data.stars : 0,
            wrong: sanitizeCounts(data.wrong),
            wordStats: data.wordStats && typeof data.wordStats === 'object' ? data.wordStats : {},
            best: data.best && typeof data.best === 'object' ? data.best : {},
            lastMode: MODES.some(m => m.id === data.lastMode) ? data.lastMode : 'en_zh',
            lastDifficulty: DIFFICULTIES[data.lastDifficulty] ? data.lastDifficulty : 'challenge',
            lastTopic: typeof data.lastTopic === 'string' ? data.lastTopic : ALL_TOPICS,
            lastFlipKind: data.lastFlipKind === 'zh' ? 'zh' : 'pic',
            flipRounds: {
                pic: Number.isInteger(data.flipRounds?.pic) ? data.flipRounds.pic : 0,
                zh: Number.isInteger(data.flipRounds?.zh) ? data.flipRounds.zh : 0
            },
            stickers: {
                pic: Number.isInteger(data.stickers?.pic) ? data.stickers.pic : 0,
                zh: Number.isInteger(data.stickers?.zh) ? data.stickers.zh : 0
            }
        };
    }

    function sanitizeCounts(obj) {
        return Object.fromEntries(
            Object.entries(obj && typeof obj === 'object' ? obj : {})
                .filter(([, v]) => Number.isInteger(v) && v > 0)
        );
    }

    function save() {
        saved.lastMode = mode;
        saved.lastDifficulty = difficulty;
        saved.lastTopic = topic;
        saved.lastFlipKind = flipKind;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch (_) { /* ignore */ }
    }

    function shuffle(items) {
        const arr = [...items];
        for (let i = arr.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function dayKey(date = new Date()) {
        const p = (v) => String(v).padStart(2, '0');
        return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
    }

    function parseDay(key) {
        const [y, m, d] = key.split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    function weekStart(date = new Date()) {
        const s = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        s.setDate(s.getDate() - ((s.getDay() + 6) % 7));
        return s;
    }

    function formatTime(ms) {
        const total = Math.max(0, Math.round(ms / 1000));
        return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
    }

    function totalRounds() {
        return Object.values(saved.days).reduce((sum, n) => sum + n, 0);
    }

    function speak(text, rate = 0.88) {
        try {
            if (!('speechSynthesis' in window) || !text) return;
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'en-GB';
            utter.rate = rate;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utter);
        } catch (_) { /* Voice is optional */ }
    }

    function recordSeen(word) {
        const cur = saved.wordStats[word] || { seen: 0, wrong: 0, ok: 0, lastSeen: 0 };
        cur.seen += 1;
        cur.lastSeen = Date.now();
        saved.wordStats[word] = cur;
    }

    function recordOutcome(word, isWrong) {
        const cur = saved.wordStats[word] || { seen: 0, wrong: 0, ok: 0, lastSeen: 0 };
        cur.lastSeen = Date.now();
        if (isWrong) {
            cur.wrong += 1;
            saved.wrong[word] = (saved.wrong[word] || 0) + 1;
        } else {
            cur.ok += 1;
        }
        saved.wordStats[word] = cur;
    }

    function isMastered(word) {
        const s = saved.wordStats[word];
        return Boolean(s && s.ok >= 2 && s.ok > s.wrong);
    }

    // Prioritise missed words, then unseen / older words, with gentle randomness.
    function smartPick(pool, count) {
        const scored = pool.map(entry => {
            const s = saved.wordStats[entry.w];
            let weight = 10;
            if (!s) weight = 30;
            else if (s.wrong > s.ok) weight = 45;
            else if (s.ok < 2) weight = 22;
            else {
                const daysAgo = (Date.now() - (s.lastSeen || 0)) / 86400000;
                weight = 6 + Math.min(20, daysAgo * 3);
            }
            return { entry, score: weight + Math.random() * 18 };
        });
        scored.sort((a, b) => b.score - a.score);
        return shuffle(scored.slice(0, count).map(x => x.entry));
    }

    function wordsInTopic(id) {
        return id === ALL_TOPICS ? bank : bank.filter(item => item.topic === id);
    }

    function buildOppositePairs(topicId) {
        const seen = new Set();
        const result = [];
        const candidates = topicId === ALL_TOPICS ? bank : bank.filter(w => w.topic === topicId);
        const addPair = (entry) => {
            if (!entry.ant) return;
            const other = bankByWord.get(entry.ant);
            const key = [entry.w, entry.ant].sort().join('|');
            if (seen.has(key)) return;
            seen.add(key);
            result.push({
                w: entry.w,
                ant: entry.ant,
                zh: entry.zh,
                antZh: other ? other.zh : '',
                clue: entry.clue,
                pos: entry.pos,
                topic: entry.topic
            });
        };
        candidates.forEach(addPair);
        // Also allow pulling from entire bank if the single topic has too few opposite pairs.
        const cfg = DIFFICULTIES[difficulty];
        if (result.length < cfg.pairs && topicId !== ALL_TOPICS) {
            shuffle(bank).forEach(addPair);
        }
        return result;
    }

    function modeMeta(id) {
        return MODES.find(m => m.id === id) || MODES[0];
    }

    function topicMeta(id) {
        if (id === ALL_TOPICS) return { id: ALL_TOPICS, name: 'All Topics', icon: '🌈', desc: `Mix across all ${bank.length} words` };
        return topics.find(t => t.id === id) || { id, name: id, icon: '📘', desc: '' };
    }

    function renderSetup() {
        const rounds = totalRounds();
        const badges = Math.floor(rounds / BADGE_EVERY);
        const untilBadge = BADGE_EVERY - (rounds % BADGE_EVERY);
        el.rewardLine.textContent = `⭐ ${saved.stars} ${saved.stars === 1 ? 'star' : 'stars'} · ${rounds} ${rounds === 1 ? 'round' : 'rounds'}${badges ? ` · 🏅 ${badges}` : ''}`;
        el.rewardNote.textContent = rounds
            ? `${untilBadge} more ${untilBadge === 1 ? 'round' : 'rounds'} to your next badge.`
            : 'Finish a round with 0 mistakes to earn 3 stars!';

        const masteredCount = bank.filter(item => isMastered(item.w)).length;
        const seenCount = bank.filter(item => saved.wordStats[item.w]).length;
        el.masteryLine.textContent = bank.length
            ? `Word bank: ${bank.length} words · Seen ${seenCount} · Mastered ${masteredCount}`
            : 'Loading word bank…';
        const stickerTotal = (saved.stickers.pic || 0) + (saved.stickers.zh || 0);
        el.stickerLine.textContent = `Memory Flip stickers: ${stickerTotal} · 词↔图 ${saved.flipRounds.pic}/3 · 词↔释义 ${saved.flipRounds.zh}/3`;
        syncShell();

        // Mode cards
        el.modeList.replaceChildren(...MODES.map(m => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'mode-card';
            btn.dataset.mode = m.id;
            btn.setAttribute('aria-pressed', String(mode === m.id));
            btn.innerHTML = `<span class="mode-icon" aria-hidden="true">${m.icon}</span><strong>${m.name}</strong><small>${m.desc}</small>`;
            return btn;
        }));

        // Difficulty pills (for text modes)
        const isPic = mode === 'picture';
        const isMemory = mode === 'memory';
        el.flipRow.hidden = !isMemory;
        el.flipList.replaceChildren(...FLIP_KINDS.map(kind => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'diff-pill';
            btn.dataset.flip = kind.id;
            btn.setAttribute('aria-pressed', String(flipKind === kind.id));
            btn.innerHTML = `<strong>${kind.name}</strong><span>${kind.note}</span>`;
            return btn;
        }));
        el.difficultyRow.hidden = isPic || (isMemory && flipKind === 'pic');
        el.difficultyList.replaceChildren(...Object.values(DIFFICULTIES).map(d => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'diff-pill';
            btn.dataset.diff = d.id;
            btn.setAttribute('aria-pressed', String(difficulty === d.id));
            btn.innerHTML = `<strong>${d.label}</strong><span>${d.note}</span>`;
            return btn;
        }));

        // Topic / Picture level cards
        if (isPic || (isMemory && flipKind === 'pic')) {
            el.topicTitle.textContent = isMemory
                ? 'Choose a picture level for 词↔图'
                : 'Choose a picture level (all unlocked)';
            const picItems = [
                ...PIC_LEVELS.map(lv => ({ id: String(lv), icon: '🖼️', name: `Level ${lv}`, note: `${picWords.filter(w => w.level === lv).length} photos` })),
                { id: MIXED_PIC, icon: '🔀', name: 'Mixed', note: 'All 60 photos' }
            ];
            el.topicList.replaceChildren(...picItems.map(item => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'choice-card';
                btn.dataset.picLevel = item.id;
                btn.setAttribute('aria-pressed', String(picLevel === item.id));
                const best = saved.best[`pic:${item.id}`];
                btn.innerHTML = `<strong>${item.icon} ${item.name}</strong><small>${item.note}</small><span class="choice-best">${best ? `Best ${formatTime(best)}` : 'Ready'}</span>`;
                return btn;
            }));
            el.start.disabled = picWords.length < 2;
            el.setupMessage.textContent = isMemory
                ? `Memory Flip · 词↔图 · ${itemLabel(picLevel)} ready.`
                : `Picture Warm-up · ${itemLabel(picLevel)} ready.`;
        } else {
            el.topicTitle.textContent = mode === 'opposites' ? 'Choose a topic (pulls extra pairs if needed)' : 'Choose a topic pack';
            const allCard = {
                id: ALL_TOPICS, icon: '🌈', name: 'All Topics',
                note: `${bank.length} words`,
                mastered: masteredCount
            };
            const cards = [
                allCard,
                ...topics.map(t => {
                    const list = wordsInTopic(t.id);
                    const m = list.filter(item => isMastered(item.w)).length;
                    return { id: t.id, icon: t.icon, name: t.name, note: `${list.length} words · ${m} ✓` };
                })
            ];
            el.topicList.replaceChildren(...cards.map(c => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'choice-card';
                btn.dataset.topic = c.id;
                btn.setAttribute('aria-pressed', String(topic === c.id));
                const best = saved.best[`${mode}:${c.id}:${difficulty}`];
                btn.innerHTML = `<strong>${c.icon} ${c.name}</strong><small>${c.note}</small><span class="choice-best">${best ? `Best ${formatTime(best)}` : 'Play'}</span>`;
                return btn;
            }));
            el.start.disabled = bank.length < 4;
            const cfg = DIFFICULTIES[difficulty];
            const modeObj = modeMeta(mode);
            const topicObj = topicMeta(topic);
            el.setupMessage.textContent = mode === 'gap'
                ? `${modeObj.name} · ${topicObj.name} · ${cfg.gapCount} sentences (${cfg.gapChoices} choices).`
                : isMemory
                    ? `Memory Flip · 词↔释义 · ${topicObj.name} · ${cfg.cluePairs} pairs.`
                    : `${modeObj.name} · ${topicObj.name} · ${mode === 'clue' ? cfg.cluePairs : cfg.pairs} pairs${cfg.decoys ? ` + ${cfg.decoys} decoys` : ''}.`;
        }
    }

    function itemLabel(id) {
        return id === MIXED_PIC ? 'Mixed' : `Level ${id}`;
    }

    function stopTimer() {
        if (state && state.timerId) {
            window.clearInterval(state.timerId);
            state.timerId = null;
        }
    }

    function startTimer() {
        stopTimer();
        state.timerId = window.setInterval(() => {
            if (!state) return;
            el.hudTime.textContent = formatTime(Date.now() - state.startedAt);
        }, 250);
    }

    function updateHud() {
        if (!state) return;
        el.hudTime.textContent = formatTime(Date.now() - state.startedAt);
        el.hudPairs.textContent = `${state.done} / ${state.total}`;
        el.hudMistakes.textContent = String(state.mistakes);
        el.hudStreak.textContent = state.streak > 1 ? `🔥 ${state.streak}` : String(state.streak);
    }

    function syncShell() {
        if (!window.LearningShell) return;
        const playing = !el.play.hidden;
        window.LearningShell.setPlaying(playing);
        window.LearningShell.setTitle(playing && state ? 'Word Match' : 'Word Match');
        window.LearningShell.setProgress(`⭐ ${saved.stars}`);
    }

    function showScreen(screen) {
        el.setup.hidden = screen !== 'setup';
        el.play.hidden = screen !== 'play';
        window.scrollTo(0, 0);
        syncShell();
    }

    function startRound(reviewList = null) {
        stopTimer();
        el.resultOverlay.hidden = true;
        const cfg = DIFFICULTIES[difficulty];
        const isReview = Array.isArray(reviewList) && reviewList.length > 0;

        if (!isReview && mode === 'picture') {
            startPictureRound();
            return;
        }
        if (!isReview && mode === 'memory') {
            startMemoryRound();
            return;
        }
        if (!isReview && mode === 'gap') {
            startGapRound(null);
            return;
        }
        if (isReview) {
            // Review missed words in crisp Word ↔ 中文 mode with no decoys
            startMatchRound('en_zh', reviewList, 0, true);
            return;
        }
        if (mode === 'opposites') {
            startOppositesRound(cfg);
            return;
        }
        if (mode === 'clue') {
            const pool = wordsInTopic(topic);
            const picked = smartPick(pool, Math.min(cfg.cluePairs, pool.length));
            startMatchRound('clue', picked, cfg.decoys, false);
            return;
        }
        // Default: en_zh
        const pool = wordsInTopic(topic);
        const picked = smartPick(pool, Math.min(cfg.pairs, pool.length));
        startMatchRound('en_zh', picked, cfg.decoys, false);
    }

    function makeBaseState(kind, total, label, isReview = false) {
        return {
            kind,
            total,
            done: 0,
            mistakes: 0,
            streak: 0,
            bestStreak: 0,
            wrongByWord: new Map(), // word -> count in this round
            selectedLeft: null,
            selectedRight: null,
            locked: false,
            finished: false,
            isReview,
            label,
            startedAt: Date.now(),
            timerId: null
        };
    }

    function setPlayChrome(label, badge, progressLabel) {
        el.roundLabel.textContent = label;
        el.modeBadge.textContent = badge;
        el.hudPairsLabel.textContent = progressLabel;
        el.matchArea.hidden = true;
        el.picBoard.hidden = true;
        el.flipBoard.hidden = true;
        el.gapArea.hidden = true;
        el.focus.dataset.kind = 'none';
        el.focus.textContent = '';
    }

    function startMatchRound(activeMode, chosen, decoyCount, isReview) {
        const pairCount = chosen.length;
        const pool = wordsInTopic(topic);
        const chosenSet = new Set(chosen.map(item => item.w));
        let decoyPool = pool.filter(item => !chosenSet.has(item.w));
        if (decoyPool.length < decoyCount) {
            decoyPool = bank.filter(item => !chosenSet.has(item.w));
        }
        const decoys = decoyCount > 0 ? shuffle(decoyPool).slice(0, decoyCount) : [];

        chosen.forEach(item => recordSeen(item.w));
        save();

        const label = isReview ? 'Review missed words' : `${topicMeta(topic).icon} ${topicMeta(topic).name}`;
        const badge = isReview ? 'Review' : `${modeMeta(activeMode).icon} ${modeMeta(activeMode).short}`;
        state = makeBaseState(activeMode, pairCount, label, isReview);
        state.leftItems = shuffle(chosen.map(item => ({
            id: `L_${item.w}`, key: item.w, text: item.w, word: item, matched: false
        })));
        state.rightItems = shuffle([
            ...chosen.map(item => ({
                id: `R_${item.w}`, key: item.w,
                text: activeMode === 'clue' ? item.clue : item.zh,
                word: item, isDecoy: false, matched: false
            })),
            ...decoys.map(item => ({
                id: `D_${item.w}`, key: `__decoy_${item.w}`,
                text: activeMode === 'clue' ? item.clue : item.zh,
                word: item, isDecoy: true, matched: false
            }))
        ]);

        setPlayChrome(label, badge, 'Pairs');
        el.matchArea.hidden = false;
        el.matchArea.classList.toggle('is-clue-mode', activeMode === 'clue');
        renderMatchColumns();
        el.message.textContent = decoys.length
            ? `Tap a word, then its match. Watch out for ${decoys.length} extra decoy${decoys.length === 1 ? '' : 's'}!`
            : 'Tap a word, then tap its matching card.';
        showScreen('play');
        updateHud();
        startTimer();
    }

    function startOppositesRound(cfg) {
        const allPairs = buildOppositePairs(topic);
        const picked = smartPick(allPairs, Math.min(cfg.pairs, allPairs.length));
        const usedKeys = new Set(picked.map(p => p.w));
        const decoys = cfg.decoys > 0
            ? shuffle(allPairs.filter(p => !usedKeys.has(p.w))).slice(0, Math.min(cfg.decoys, allPairs.length - picked.length))
            : [];

        picked.forEach(p => recordSeen(p.w));
        save();

        const label = `${topicMeta(topic).icon} ${topicMeta(topic).name}`;
        state = makeBaseState('opposites', picked.length, label, false);
        state.leftItems = shuffle(picked.map(p => ({
            id: `L_${p.w}`, key: p.w, text: p.w, word: p, matched: false
        })));
        state.rightItems = shuffle([
            ...picked.map(p => ({
                id: `R_${p.w}`, key: p.w, text: p.ant, word: p, isDecoy: false, matched: false
            })),
            ...decoys.map(p => ({
                id: `D_${p.w}`, key: `__decoy_${p.w}`, text: p.ant, word: p, isDecoy: true, matched: false
            }))
        ]);

        setPlayChrome(label, '⚖️ Opposites', 'Pairs');
        el.matchArea.hidden = false;
        el.matchArea.classList.remove('is-clue-mode');
        renderMatchColumns();
        el.message.textContent = decoys.length
            ? `Match each word to its opposite. ${decoys.length} decoy${decoys.length === 1 ? '' : 's'} hiding on the right!`
            : 'Match each word on the left to its opposite on the right.';
        showScreen('play');
        updateHud();
        startTimer();
    }

    function renderMatchColumns() {
        el.colLeft.replaceChildren(...state.leftItems.map(item => buildTile(item, 'left')));
        el.colRight.replaceChildren(...state.rightItems.map(item => buildTile(item, 'right')));
    }

    function buildTile(item, side) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isClue = side === 'right' && state.kind === 'clue';
        btn.className = `match-tile match-tile--${side}${isClue ? ' is-clue' : ''}`;
        btn.dataset.side = side;
        btn.dataset.id = item.id;
        btn.setAttribute('aria-pressed', 'false');

        const label = document.createElement('span');
        label.className = 'tile-text';
        label.textContent = item.text;
        btn.appendChild(label);

        if (side === 'left' || state.kind === 'opposites') {
            const speaker = document.createElement('span');
            speaker.className = 'tile-speak';
            speaker.setAttribute('aria-hidden', 'true');
            speaker.textContent = '🔊';
            btn.appendChild(speaker);
        }
        return btn;
    }

    function getMatchTile(side, id) {
        const container = side === 'left' ? el.colLeft : el.colRight;
        return container.querySelector(`[data-id="${CSS.escape(id)}"]`);
    }

    function handleMatchClick(side, id) {
        if (!state || state.locked || state.finished) return;
        const list = side === 'left' ? state.leftItems : state.rightItems;
        const item = list.find(x => x.id === id);
        if (!item || item.matched) return;

        // Speak English words when tapped
        if (side === 'left' || state.kind === 'opposites') {
            speak(item.text);
        }

        const keyProp = side === 'left' ? 'selectedLeft' : 'selectedRight';
        const otherSide = side === 'left' ? 'right' : 'left';
        const otherProp = side === 'left' ? 'selectedRight' : 'selectedLeft';

        // Toggle off if already selected
        if (state[keyProp] === id) {
            state[keyProp] = null;
            const t = getMatchTile(side, id);
            if (t) { t.classList.remove('is-selected'); t.setAttribute('aria-pressed', 'false'); }
            return;
        }

        // Unselect previous on same side
        if (state[keyProp]) {
            const prev = getMatchTile(side, state[keyProp]);
            if (prev) { prev.classList.remove('is-selected'); prev.setAttribute('aria-pressed', 'false'); }
        }
        state[keyProp] = id;
        const curBtn = getMatchTile(side, id);
        if (curBtn) { curBtn.classList.add('is-selected'); curBtn.setAttribute('aria-pressed', 'true'); }

        if (!state[otherProp]) {
            el.message.textContent = side === 'left' ? 'Now pick its match on the right.' : 'Now pick the word on the left.';
            return;
        }

        const leftItem = state.leftItems.find(x => x.id === state.selectedLeft);
        const rightItem = state.rightItems.find(x => x.id === state.selectedRight);
        const leftBtn = getMatchTile('left', leftItem.id);
        const rightBtn = getMatchTile('right', rightItem.id);

        if (leftItem.key === rightItem.key) {
            // Correct match!
            state.locked = true;
            leftItem.matched = true;
            rightItem.matched = true;
            state.done += 1;
            state.streak += 1;
            state.bestStreak = Math.max(state.bestStreak, state.streak);
            if (!state.wrongByWord.has(leftItem.word.w)) {
                recordOutcome(leftItem.word.w, false);
            }
            save();
            [leftBtn, rightBtn].forEach(b => {
                if (!b) return;
                b.classList.remove('is-selected');
                b.classList.add('is-matched');
                b.disabled = true;
            });
            state.selectedLeft = null;
            state.selectedRight = null;
            updateHud();

            if (state.kind === 'opposites') {
                el.message.textContent = `Nice! ${leftItem.text} ↔ ${rightItem.text}`;
            } else {
                el.message.textContent = `Matched! ${leftItem.word.w} · ${leftItem.word.zh}`;
            }

            if (state.done === state.total) {
                window.setTimeout(finishRound, 520);
                return;
            }
            const ref = state;
            window.setTimeout(() => { if (state === ref) state.locked = false; }, 220);
            return;
        }

        // Wrong match — delayed hint!
        state.locked = true;
        state.mistakes += 1;
        state.streak = 0;
        const w = leftItem.word.w;
        const attempts = (state.wrongByWord.get(w) || 0) + 1;
        state.wrongByWord.set(w, attempts);
        recordOutcome(w, true);
        save();
        updateHud();

        [leftBtn, rightBtn].forEach(b => b && b.classList.add('is-wrong'));

        if (attempts === 1) {
            el.message.textContent = `Not quite — listen and try “${w}” again!`;
            speak(w, 0.8);
        } else {
            // Give a helpful hint on 2nd+ mistake
            if (state.kind === 'opposites') {
                el.message.textContent = `Hint: “${w}” means ${leftItem.word.zh}. Look for its opposite!`;
            } else if (state.kind === 'clue') {
                el.message.textContent = `Hint: “${w}” (${leftItem.word.pos}) means ${leftItem.word.zh}.`;
            } else {
                el.message.textContent = `Hint: ${leftItem.word.clue}`;
            }
        }

        const ref = state;
        window.setTimeout(() => {
            if (state !== ref) return;
            [leftBtn, rightBtn].forEach(b => {
                if (!b) return;
                b.classList.remove('is-wrong', 'is-selected');
                b.setAttribute('aria-pressed', 'false');
            });
            state.selectedLeft = null;
            state.selectedRight = null;
            state.locked = false;
        }, WRONG_MS);
    }

    // ---- Sentence Gap-Fill Mode ----
    function startGapRound() {
        const cfg = DIFFICULTIES[difficulty];
        const pool = wordsInTopic(topic);
        const picked = smartPick(pool, Math.min(cfg.gapCount, pool.length));
        picked.forEach(item => recordSeen(item.w));
        save();

        const label = `${topicMeta(topic).icon} ${topicMeta(topic).name}`;
        state = makeBaseState('gap', picked.length, label, false);
        state.questions = picked.map(target => {
            const samePos = bank.filter(item => item.w !== target.w && item.pos === target.pos);
            const otherPos = bank.filter(item => item.w !== target.w && item.pos !== target.pos);
            const distractors = [
                ...shuffle(samePos).slice(0, cfg.gapChoices - 1),
                ...shuffle(otherPos)
            ].slice(0, cfg.gapChoices - 1);
            return {
                target,
                choices: shuffle([target, ...distractors]),
                attempts: 0
            };
        });
        state.index = 0;

        setPlayChrome(label, '📝 Sentences', 'Done');
        el.gapArea.hidden = false;
        renderGapQuestion();
        showScreen('play');
        updateHud();
        startTimer();
    }

    function renderGapQuestion() {
        const q = state.questions[state.index];
        el.gapProgress.textContent = `Sentence ${state.index + 1} of ${state.total}`;
        const parts = q.target.ex.split('___');
        el.gapSentence.replaceChildren();
        el.gapSentence.append(document.createTextNode(parts[0] || ''));
        const blank = document.createElement('span');
        blank.className = 'gap-blank';
        blank.textContent = '______';
        el.gapSentence.appendChild(blank);
        el.gapSentence.append(document.createTextNode(parts[1] || ''));

        el.gapHint.hidden = true;
        el.gapHint.textContent = '';

        el.gapChoices.replaceChildren(...q.choices.map(choice => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gap-choice';
            btn.dataset.word = choice.w;
            btn.textContent = choice.w;
            return btn;
        }));
        el.message.textContent = 'Choose the word that fits the sentence best.';
    }

    function handleGapChoice(chosenWord) {
        if (!state || state.locked || state.finished) return;
        const q = state.questions[state.index];
        const btn = el.gapChoices.querySelector(`[data-word="${CSS.escape(chosenWord)}"]`);
        if (!btn || btn.disabled) return;

        if (chosenWord === q.target.w) {
            state.locked = true;
            btn.classList.add('is-correct');
            const blank = el.gapSentence.querySelector('.gap-blank');
            if (blank) {
                blank.textContent = q.target.w;
                blank.classList.add('is-filled');
            }
            speak(q.target.ex.replace('___', q.target.w), 0.9);
            state.done += 1;
            state.streak += 1;
            state.bestStreak = Math.max(state.bestStreak, state.streak);
            if (q.attempts === 0) recordOutcome(q.target.w, false);
            save();
            updateHud();
            el.message.textContent = `Spot on! “${q.target.w}” means ${q.target.zh}.`;

            const ref = state;
            window.setTimeout(() => {
                if (state !== ref) return;
                state.index += 1;
                if (state.index >= state.total) {
                    finishRound();
                } else {
                    state.locked = false;
                    renderGapQuestion();
                }
            }, 900);
            return;
        }

        // Wrong choice
        state.mistakes += 1;
        state.streak = 0;
        q.attempts += 1;
        state.wrongByWord.set(q.target.w, (state.wrongByWord.get(q.target.w) || 0) + 1);
        recordOutcome(q.target.w, true);
        save();
        updateHud();

        btn.classList.add('is-wrong');
        btn.disabled = true;
        if (q.attempts === 1) {
            el.message.textContent = `Try another word! (${q.target.pos})`;
        } else {
            el.gapHint.hidden = false;
            el.gapHint.textContent = `Hint: ${q.target.clue} · ${q.target.zh}`;
            el.message.textContent = 'Check the hint and try again!';
        }
    }

    // ---- Picture Warm-up Mode (uses existing 60 photos) ----
    function startPictureRound() {
        const pool = picLevel === MIXED_PIC
            ? shuffle(picWords)
            : shuffle(picWords.filter(w => w.level === Number(picLevel)));
        let chosen = pool.slice(0, 10);
        if (picLevel === MIXED_PIC && RIVALS.every(r => chosen.some(e => e.word === r))) {
            const spare = pool.slice(10).find(e => !RIVALS.includes(e.word));
            const dropAt = chosen.findIndex(e => e.word === RIVALS[0]);
            if (spare) chosen[dropAt] = spare;
            else chosen.splice(dropAt, 1);
        }

        state = makeBaseState('picture', chosen.length, `Picture ${itemLabel(picLevel)}`, false);
        state.cards = shuffle(chosen.flatMap((pair, idx) => [
            { cardId: `w${idx}`, pairKey: pair.word, kind: 'word', word: pair },
            { cardId: `p${idx}`, pairKey: pair.word, kind: 'picture', word: pair }
        ]));
        state.byId = new Map(state.cards.map(c => [c.cardId, c]));
        state.selectedId = null;

        setPlayChrome(`Picture ${itemLabel(picLevel)}`, '🖼️ Warm-up', 'Pairs');
        el.picBoard.hidden = false;
        el.picBoard.replaceChildren(...state.cards.map(picCardEl));
        el.message.textContent = 'Tap a word, then tap its picture.';
        showScreen('play');
        fitPicWords();
        updateHud();
        startTimer();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPicWords);
    }

    function picCardEl(card) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `card card--${card.kind}`;
        btn.dataset.cardId = card.cardId;
        btn.setAttribute('aria-pressed', 'false');
        if (card.kind === 'word') {
            btn.setAttribute('aria-label', `Word: ${card.word.word}`);
            const text = document.createElement('span');
            text.className = 'card-text';
            text.textContent = card.word.word;
            btn.appendChild(text);
        } else {
            btn.setAttribute('aria-label', 'Picture card');
            const img = document.createElement('img');
            img.src = `img/${card.word.word}.jpg`;
            img.alt = '';
            img.draggable = false;
            btn.appendChild(img);
        }
        return btn;
    }

    function fitPicWords() {
        if (el.picBoard.hidden) return;
        for (const text of el.picBoard.querySelectorAll('.card-text')) {
            const rect = text.parentElement.getBoundingClientRect();
            if (!rect.width) continue;
            const style = window.getComputedStyle(text.parentElement);
            const available = rect.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 4;
            let size = Math.floor(rect.width * 0.42);
            text.style.fontSize = `${size}px`;
            while (size > 12 && text.scrollWidth > available) {
                size -= 1;
                text.style.fontSize = `${size}px`;
            }
        }
    }

    function handlePicCard(cardId) {
        if (!state || state.locked || state.finished) return;
        const card = state.byId.get(cardId);
        if (!card || card.matched) return;
        const btnFor = (c) => el.picBoard.querySelector(`[data-card-id="${c.cardId}"]`);

        if (!state.selectedId) {
            state.selectedId = cardId;
            btnFor(card)?.classList.add('is-selected');
            btnFor(card)?.setAttribute('aria-pressed', 'true');
            if (card.kind === 'word') {
                speak(card.word.word);
                el.focus.textContent = card.word.word;
                el.focus.dataset.kind = 'word';
            } else {
                el.focus.textContent = 'Which word fits this picture?';
                el.focus.dataset.kind = 'picture';
            }
            return;
        }

        const first = state.byId.get(state.selectedId);
        if (first.cardId === card.cardId) {
            state.selectedId = null;
            btnFor(card)?.classList.remove('is-selected');
            btnFor(card)?.setAttribute('aria-pressed', 'false');
            el.focus.dataset.kind = 'none';
            el.focus.textContent = '';
            return;
        }

        if (first.kind === card.kind) {
            btnFor(first)?.classList.remove('is-selected');
            btnFor(first)?.setAttribute('aria-pressed', 'false');
            state.selectedId = card.cardId;
            btnFor(card)?.classList.add('is-selected');
            btnFor(card)?.setAttribute('aria-pressed', 'true');
            if (card.kind === 'word') {
                speak(card.word.word);
                el.focus.textContent = card.word.word;
                el.focus.dataset.kind = 'word';
            }
            el.message.textContent = 'Pick one word and one picture.';
            return;
        }

        if (first.pairKey === card.pairKey) {
            state.locked = true;
            first.matched = true;
            card.matched = true;
            [first, card].forEach(c => {
                const b = btnFor(c);
                if (!b) return;
                b.classList.remove('is-selected');
                b.classList.add('is-matched');
                b.disabled = true;
            });
            speak(first.word.word);
            state.done += 1;
            state.streak += 1;
            state.bestStreak = Math.max(state.bestStreak, state.streak);
            state.selectedId = null;
            el.focus.dataset.kind = 'none';
            el.focus.textContent = '';
            updateHud();
            if (state.done === state.total) {
                el.message.textContent = 'Every pair found!';
                window.setTimeout(finishRound, 560);
                return;
            }
            const ref = state;
            window.setTimeout(() => { if (state === ref) state.locked = false; }, 220);
            return;
        }

        // Wrong picture match (delayed hint!)
        state.locked = true;
        state.mistakes += 1;
        state.streak = 0;
        const wordCard = first.kind === 'word' ? first : card;
        const w = wordCard.word.word;
        const attempts = (state.wrongByWord.get(w) || 0) + 1;
        state.wrongByWord.set(w, attempts);
        saved.wrong[w] = (saved.wrong[w] || 0) + 1;
        save();
        updateHud();

        [first, card].forEach(c => btnFor(c)?.classList.add('is-wrong'));
        if (attempts === 1) {
            el.message.textContent = `Not quite — try “${w}” again!`;
            speak(w, 0.8);
        } else {
            el.message.textContent = `Hint: “${w}” means ${wordCard.word.chinese}.`;
        }
        el.focus.dataset.kind = 'none';
        el.focus.textContent = '';
        const ref = state;
        window.setTimeout(() => {
            if (state !== ref) return;
            [first, card].forEach(c => {
                const b = btnFor(c);
                if (!b) return;
                b.classList.remove('is-wrong', 'is-selected');
                b.setAttribute('aria-pressed', 'false');
            });
            state.selectedId = null;
            state.locked = false;
        }, WRONG_MS);
    }

    function startMemoryRound() {
        const cfg = DIFFICULTIES[difficulty];
        let chosen;
        if (flipKind === 'pic') {
            const pool = picLevel === MIXED_PIC
                ? shuffle(picWords)
                : shuffle(picWords.filter(w => w.level === Number(picLevel)));
            chosen = pool.slice(0, 6).map(item => ({
                w: item.word, zh: item.chinese, pic: true
            }));
        } else {
            const pool = wordsInTopic(topic);
            chosen = smartPick(pool, Math.min(cfg.cluePairs, pool.length)).map(item => ({
                w: item.w, zh: item.zh, pic: false, word: item
            }));
            chosen.forEach(item => recordSeen(item.w));
            save();
        }

        const label = flipKind === 'pic'
            ? `Memory · 词↔图 · ${itemLabel(picLevel)}`
            : `Memory · 词↔释义 · ${topicMeta(topic).name}`;
        state = makeBaseState('memory', chosen.length, label, false);
        state.cards = shuffle(chosen.flatMap((pair, idx) => [
            { cardId: `w${idx}`, pairKey: pair.w, kind: 'word', pair },
            { cardId: `m${idx}`, pairKey: pair.w, kind: flipKind === 'pic' ? 'picture' : 'meaning', pair }
        ]));
        state.byId = new Map(state.cards.map(c => [c.cardId, c]));
        state.firstId = null;

        setPlayChrome(label, flipKind === 'pic' ? '🃏 词↔图' : '🃏 词↔释义', 'Pairs');
        el.flipBoard.hidden = false;
        el.flipBoard.replaceChildren(...state.cards.map(flipCardEl));
        el.message.textContent = 'Flip two cards to find a matching pair.';
        showScreen('play');
        updateHud();
        startTimer();
    }

    function flipCardEl(card) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flip-card';
        btn.dataset.cardId = card.cardId;
        btn.setAttribute('aria-label', 'Hidden card');
        const inner = document.createElement('span');
        inner.className = 'flip-inner';
        const back = document.createElement('span');
        back.className = 'flip-face flip-back';
        back.textContent = '✦';
        const front = document.createElement('span');
        front.className = 'flip-face flip-front';
        if (card.kind === 'picture') {
            const img = document.createElement('img');
            img.src = `img/${card.pair.w}.jpg`;
            img.alt = '';
            img.draggable = false;
            front.appendChild(img);
        } else {
            const text = document.createElement('span');
            text.className = 'flip-word';
            text.textContent = card.kind === 'word' ? card.pair.w : card.pair.zh;
            front.appendChild(text);
        }
        inner.append(back, front);
        btn.appendChild(inner);
        return btn;
    }

    function updateFlipCard(card) {
        const btn = el.flipBoard.querySelector(`[data-card-id="${card.cardId}"]`);
        if (!btn) return;
        btn.classList.toggle('is-face-up', Boolean(card.faceUp || card.matched));
        btn.classList.toggle('is-matched', Boolean(card.matched));
        btn.disabled = Boolean(card.matched);
        btn.setAttribute('aria-label', card.matched || card.faceUp
            ? (card.kind === 'picture' ? 'Picture card' : card.kind === 'word' ? card.pair.w : card.pair.zh)
            : 'Hidden card');
    }

    function handleFlipCard(cardId) {
        if (!state || state.kind !== 'memory' || state.locked || state.finished) return;
        const card = state.byId.get(cardId);
        if (!card || card.faceUp || card.matched) return;
        card.faceUp = true;
        updateFlipCard(card);
        if (card.kind === 'word') speak(card.pair.w);

        if (!state.firstId) {
            state.firstId = cardId;
            el.message.textContent = 'Now flip its match.';
            return;
        }

        const first = state.byId.get(state.firstId);
        state.firstId = null;
        state.locked = true;
        if (first.pairKey === card.pairKey && first.cardId !== card.cardId) {
            first.matched = true;
            card.matched = true;
            state.done += 1;
            state.streak += 1;
            state.bestStreak = Math.max(state.bestStreak, state.streak);
            if (first.pair.word) recordOutcome(first.pair.w, false);
            save();
            updateFlipCard(first);
            updateFlipCard(card);
            updateHud();
            el.message.textContent = `Matched! ${first.pair.w}`;
            speak(first.pair.w);
            if (state.done === state.total) {
                window.setTimeout(finishRound, 480);
                return;
            }
            const ref = state;
            window.setTimeout(() => { if (state === ref) state.locked = false; }, 220);
            return;
        }

        state.mistakes += 1;
        state.streak = 0;
        const w = first.kind === 'word' ? first.pair.w : card.pair.w;
        state.wrongByWord.set(w, (state.wrongByWord.get(w) || 0) + 1);
        if (bankByWord.has(w)) recordOutcome(w, true);
        else saved.wrong[w] = (saved.wrong[w] || 0) + 1;
        save();
        updateHud();
        el.message.textContent = 'Not a pair yet. Remember these cards!';
        const ref = state;
        window.setTimeout(() => {
            if (state !== ref) return;
            first.faceUp = false;
            card.faceUp = false;
            updateFlipCard(first);
            updateFlipCard(card);
            state.locked = false;
        }, 850);
    }

    function finishRound() {
        state.finished = true;
        stopTimer();
        const elapsed = Date.now() - state.startedAt;
        const starsEarned = state.mistakes === 0 ? 3 : state.mistakes <= 2 ? 2 : 1;
        let stickerNote = '';
        if (state.kind === 'memory') {
            const kind = flipKind;
            saved.flipRounds[kind] = (saved.flipRounds[kind] || 0) + 1;
            if (saved.flipRounds[kind] >= 3) {
                saved.flipRounds[kind] = 0;
                saved.stickers[kind] = (saved.stickers[kind] || 0) + 1;
                stickerNote = ` · New ${kind === 'pic' ? '词↔图' : '词↔释义'} sticker!`;
            }
        }

        const key = dayKey();
        saved.days[key] = (saved.days[key] || 0) + 1;
        saved.stars += starsEarned;
        syncShell();

        const bestKey = state.kind === 'picture' ? `pic:${picLevel}`
            : state.kind === 'memory' ? `memory:${flipKind}:${flipKind === 'pic' ? picLevel : topic}`
            : `${state.kind}:${topic}:${difficulty}`;
        const previous = !state.isReview ? saved.best[bestKey] : null;
        const isRecord = !state.isReview && (!previous || elapsed < previous);
        if (isRecord) saved.best[bestKey] = elapsed;
        save();

        // Collect missed words for optional instant review (text bank words only)
        lastMissed = [...state.wrongByWord.keys()]
            .map(w => bankByWord.get(w))
            .filter(Boolean);

        const rounds = totalRounds();
        const badges = Math.floor(rounds / BADGE_EVERY);

        el.resultArt.textContent = starsEarned === 3 ? '🏆' : starsEarned === 2 ? '🌟' : '👍';
        el.resultEyebrow.textContent = `${state.label} · round complete`;
        el.resultTitle.textContent = starsEarned === 3
            ? 'Flawless round!'
            : isRecord ? 'New best time!' : 'Great work!';
        el.resultStars.textContent = '⭐'.repeat(starsEarned) + '☆'.repeat(3 - starsEarned);
        el.resultDetails.textContent =
            `${state.total} completed in ${formatTime(elapsed)} · ${state.mistakes} ${state.mistakes === 1 ? 'mistake' : 'mistakes'} · Best streak ${state.bestStreak}.` +
            (previous && isRecord ? ` Beat ${formatTime(previous)}!` : '');
        el.resultReward.textContent =
            `+${starsEarned} ${starsEarned === 1 ? 'star' : 'stars'} · Total ⭐ ${saved.stars}` +
            (badges ? ` · 🏅 ${badges}` : '') + stickerNote;

        el.reviewBtn.hidden = lastMissed.length === 0;
        if (lastMissed.length > 0) {
            el.reviewBtn.textContent = `Review ${lastMissed.length} missed ${lastMissed.length === 1 ? 'word' : 'words'} →`;
        }
        el.nextBtn.textContent = state.isReview ? 'New normal round →' : 'Play again →';
        el.resultOverlay.hidden = false;
        el.nextBtn.focus();
        if (window.PetRewards) {
            window.PetRewards.awardRound('word-match', 'Word Match round');
        }
    }

    function backToSetup() {
        stopTimer();
        state = null;
        el.resultOverlay.hidden = true;
        renderSetup();
        showScreen('setup');
    }

    function statRow(label, value, className) {
        const li = document.createElement('li');
        li.className = className || 'stat-row';
        const span = document.createElement('span');
        span.textContent = label;
        const b = document.createElement('b');
        b.textContent = value;
        li.append(span, b);
        return li;
    }

    function renderStats() {
        const rounds = totalRounds();
        const seen = bank.filter(w => saved.wordStats[w.w]).length;
        const mastered = bank.filter(w => isMastered(w.w)).length;
        el.statsTotal.textContent = `${rounds} ${rounds === 1 ? 'round' : 'rounds'} finished · ⭐ ${saved.stars} stars`;
        el.statsMastery.textContent = `New word bank: ${seen} / ${bank.length} seen · ${mastered} mastered`;

        const days = [];
        for (let back = 6; back >= 0; back -= 1) {
            const d = new Date();
            d.setDate(d.getDate() - back);
            days.push({ key: dayKey(d), date: d });
        }
        el.statsDays.replaceChildren(...days.map(({ key, date }, i) => {
            const count = saved.days[key] || 0;
            const name = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
            return statRow(i === days.length - 1 ? `Today · ${name}` : name,
                `${count} ${count === 1 ? 'round' : 'rounds'}`, count ? 'stat-row' : 'stat-row is-empty');
        }));

        const thisWeek = weekStart();
        const weeks = [];
        for (let back = 3; back >= 0; back -= 1) {
            const start = new Date(thisWeek);
            start.setDate(start.getDate() - back * 7);
            const end = new Date(start);
            end.setDate(end.getDate() + 6);
            const count = Object.entries(saved.days).reduce((sum, [key, val]) => {
                const dt = parseDay(key);
                return dt >= start && dt <= end ? sum + val : sum;
            }, 0);
            weeks.push({ start, count, current: back === 0 });
        }
        const cur = weeks[weeks.length - 1];
        el.statsWeekGoal.textContent = cur.count >= WEEK_TARGET
            ? `This week: ${cur.count} rounds — target of ${WEEK_TARGET} reached 🎉`
            : `This week: ${cur.count} of ${WEEK_TARGET} rounds — ${WEEK_TARGET - cur.count} to go`;
        el.statsWeekFill.style.width = `${Math.min(100, (cur.count / WEEK_TARGET) * 100)}%`;
        el.statsWeeks.replaceChildren(...weeks.slice().reverse().map(({ start, count, current }) => {
            const label = current ? 'This week' : `Week of ${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
            return statRow(label, `${count} / ${WEEK_TARGET}`);
        }));

        const missed = Object.entries(saved.wrong).sort((a, b) => b[1] - a[1]).slice(0, 10);
        el.statsMissed.replaceChildren(...(missed.length
            ? missed.map(([w, count]) => {
                const entry = bankByWord.get(w);
                const pic = picWords.find(p => p.word === w);
                const zh = entry ? entry.zh : (pic ? pic.chinese : '');
                return statRow(zh ? `${w} · ${zh}` : w, `${count}×`);
            })
            : [Object.assign(document.createElement('li'), { className: 'stat-row is-empty', textContent: 'No misses recorded yet.' })]
        ));
    }

    // Event bindings
    el.modeList.addEventListener('click', e => {
        const btn = e.target.closest('[data-mode]');
        if (!btn) return;
        mode = btn.dataset.mode;
        save();
        renderSetup();
    });
    el.difficultyList.addEventListener('click', e => {
        const btn = e.target.closest('[data-diff]');
        if (!btn) return;
        difficulty = btn.dataset.diff;
        save();
        renderSetup();
    });
    el.flipList.addEventListener('click', e => {
        const btn = e.target.closest('[data-flip]');
        if (!btn) return;
        flipKind = btn.dataset.flip;
        save();
        renderSetup();
    });
    el.topicList.addEventListener('click', e => {
        const tBtn = e.target.closest('[data-topic]');
        if (tBtn) {
            topic = tBtn.dataset.topic;
            save();
            renderSetup();
            return;
        }
        const pBtn = e.target.closest('[data-pic-level]');
        if (pBtn) {
            picLevel = pBtn.dataset.picLevel;
            renderSetup();
        }
    });
    el.colLeft.addEventListener('click', e => {
        const btn = e.target.closest('[data-id]');
        if (btn) handleMatchClick('left', btn.dataset.id);
    });
    el.colRight.addEventListener('click', e => {
        const btn = e.target.closest('[data-id]');
        if (btn) handleMatchClick('right', btn.dataset.id);
    });
    el.picBoard.addEventListener('click', e => {
        const btn = e.target.closest('[data-card-id]');
        if (btn) handlePicCard(btn.dataset.cardId);
    });
    el.flipBoard.addEventListener('click', e => {
        const btn = e.target.closest('[data-card-id]');
        if (btn) handleFlipCard(btn.dataset.cardId);
    });
    el.gapChoices.addEventListener('click', e => {
        const btn = e.target.closest('[data-word]');
        if (btn) handleGapChoice(btn.dataset.word);
    });
    el.gapSpeak.addEventListener('click', () => {
        if (!state || state.kind !== 'gap') return;
        const q = state.questions[state.index];
        speak(q.target.ex.replace('___', 'blank'), 0.85);
    });
    el.gapHintBtn.addEventListener('click', () => {
        if (!state || state.kind !== 'gap') return;
        const q = state.questions[state.index];
        el.gapHint.hidden = false;
        el.gapHint.textContent = `Hint: ${q.target.clue} · ${q.target.zh}`;
    });

    el.start.addEventListener('click', () => startRound(null));
    $('restart-button').addEventListener('click', () => startRound(null));
    el.levelsBtn.addEventListener('click', backToSetup);
    el.nextBtn.addEventListener('click', () => startRound(null));
    el.reviewBtn.addEventListener('click', () => startRound(lastMissed));
    $('stats-open').addEventListener('click', () => { renderStats(); el.statsOverlay.hidden = false; });
    $('stats-close').addEventListener('click', () => { el.statsOverlay.hidden = true; });
    el.statsOverlay.addEventListener('click', e => {
        if (e.target === el.statsOverlay) el.statsOverlay.hidden = true;
    });
    $('stats-reset').addEventListener('click', () => {
        if (!window.confirm('Reset all Word Match progress on this device?')) return;
        saved = emptySave();
        save();
        renderStats();
        renderSetup();
    });

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(fitPicWords, 120);
    });

    async function boot() {
        try {
            const [bankRes, picRes] = await Promise.all([
                fetch('word_bank.json'),
                fetch('words_levels.json')
            ]);
            if (bankRes.ok) {
                const data = await bankRes.json();
                topics = Array.isArray(data.topics) ? data.topics : [];
                bank = Array.isArray(data.words) ? data.words : [];
                bankByWord = new Map(bank.map(item => [item.w, item]));
            }
            if (picRes.ok) {
                const raw = await picRes.json();
                picWords = raw.map(([word, chinese, , level]) => ({ word, chinese, level: Number(level) }))
                    .filter(entry => entry.word && entry.chinese && PIC_LEVELS.includes(entry.level));
            }
        } catch (_) {
            el.setupMessage.textContent = 'Could not load word lists. Please open from the website.';
            return;
        }
        if (topic !== ALL_TOPICS && !topics.some(t => t.id === topic)) {
            topic = ALL_TOPICS;
        }
        if (!saved.flipRounds) saved.flipRounds = { pic: 0, zh: 0 };
        if (!saved.stickers) saved.stickers = { pic: 0, zh: 0 };
        renderSetup();
        if (window.LearningShell) {
            window.LearningShell.init({
                title: 'Word Match',
                homeUrl: '../../index.html',
                progress: `⭐ ${saved.stars}`,
                onPicker: backToSetup
            });
        }
        syncShell();
    }

    boot();
})();
