(() => {
    'use strict';

    const STORAGE_KEY = 'word-match-v1';
    const PAIRS_PER_ROUND = 10;
    const LEVELS = [1, 2, 3, 4, 5, 6];
    const MIXED = 'mixed';
    // Both pictures show a pumpkin, so they never share a mixed round.
    const RIVALS = ['pumpkin', 'enormous'];
    const WRONG_FEEDBACK_MS = 520;
    const BADGE_EVERY = 5;
    const WEEK_TARGET = 3;

    const $ = (id) => document.getElementById(id);
    const elements = {
        setup: $('setup-screen'), play: $('play-screen'), levelList: $('level-list'), start: $('start-button'),
        rewardLine: $('reward-line'), rewardNote: $('reward-note'), setupMessage: $('setup-message'),
        board: $('board'), message: $('game-message'), focus: $('focus'), roundLabel: $('round-label'),
        time: $('time'), pairs: $('pairs'), best: $('best'),
        resultOverlay: $('result-overlay'), resultEyebrow: $('result-eyebrow'), resultTitle: $('result-title'),
        resultDetails: $('result-details'), resultReward: $('result-reward'),
        statsOverlay: $('stats-overlay'), statsTotal: $('stats-total'), statsDays: $('stats-days'),
        statsWeeks: $('stats-weeks'), statsWeekGoal: $('stats-week-goal'), statsWeekFill: $('stats-week-fill'),
        statsMissed: $('stats-missed'), statsLevels: $('stats-levels'), statsUnlockAll: $('stats-unlock-all')
    };

    let words = [];
    let selection = null;
    let state = null;
    let saved = loadSaved();

    function loadSaved() {
        let data = {};
        try { data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (_) { /* Storage can be unavailable. */ }
        const counts = (object) => Object.fromEntries(Object.entries(object && typeof object === 'object' ? object : {})
            .filter(([, value]) => Number.isInteger(value) && value > 0));
        const unlocked = Number.isInteger(data.unlocked) ? Math.min(Math.max(data.unlocked, 1), LEVELS.length) : 1;
        return {
            days: counts(data.days),
            wrong: counts(data.wrong),
            // Older saves keep their group bests under "A" and "B"; they stay readable in the parent view.
            best: data.best && typeof data.best === 'object' ? data.best : {},
            unlocked
        };
    }

    function save() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch (_) { /* Playing still works. */ }
    }

    function shuffle(items) {
        const result = [...items];
        for (let i = result.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }

    function dayKey(date = new Date()) {
        const pad = (value) => String(value).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    }

    function parseDay(key) {
        const [year, month, day] = key.split('-').map(Number);
        return new Date(year, month - 1, day);
    }

    function weekStart(date = new Date()) {
        const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
        return start;
    }

    function formatTime(ms) {
        const total = Math.round(ms / 1000);
        return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
    }

    function totalRounds() {
        return Object.values(saved.days).reduce((sum, count) => sum + count, 0);
    }

    function levelWords(level) { return words.filter(entry => entry.level === level); }

    function selectionLabel(id) {
        return id === MIXED ? 'Mixed' : `Level ${id}`;
    }

    function selectionLocked(id) {
        return id !== MIXED && Number(id) > saved.unlocked;
    }

    function mixedWords() {
        const pool = shuffle(words.filter(entry => entry.level <= saved.unlocked));
        const chosen = pool.slice(0, PAIRS_PER_ROUND);
        if (RIVALS.every(rival => chosen.some(entry => entry.word === rival))) {
            const spare = pool.slice(PAIRS_PER_ROUND).find(entry => !RIVALS.includes(entry.word));
            const dropAt = chosen.findIndex(entry => entry.word === RIVALS[0]);
            if (spare) chosen[dropAt] = spare;
            else chosen.splice(dropAt, 1);
        }
        return chosen;
    }

    function pairsFor(id) {
        return id === MIXED ? mixedWords() : shuffle(levelWords(Number(id)));
    }

    function speak(word) {
        try {
            if (!('speechSynthesis' in window)) return;
            const voice = new SpeechSynthesisUtterance(word);
            voice.lang = 'en-GB';
            voice.rate = 0.85;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(voice);
        } catch (_) { /* Voice is a bonus, not a requirement. */ }
    }

    function levelCard(id, label) {
        const locked = selectionLocked(id);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = locked ? 'choice-card is-locked' : 'choice-card';
        button.dataset.level = id;
        button.disabled = locked;
        button.setAttribute('aria-pressed', String(selection === id));
        if (locked) button.setAttribute('aria-label', `${label}, locked. Finish the earlier levels to open it.`);
        const title = document.createElement('strong');
        title.textContent = label;
        const note = document.createElement('small');
        note.textContent = locked ? 'Locked' :
            id === MIXED ? (saved.unlocked === 1 ? 'From Level 1' : `From Levels 1–${saved.unlocked}`) :
            `${levelWords(Number(id)).length} words`;
        const best = document.createElement('span');
        best.className = 'choice-best';
        const record = saved.best[id];
        best.textContent = locked ? '🔒' : record ? `Best ${formatTime(record)}` : 'No time yet';
        button.append(title, note, best);
        return button;
    }

    function renderSetup() {
        const rounds = totalRounds();
        elements.levelList.replaceChildren(
            ...LEVELS.map(level => levelCard(String(level), `Level ${level}`)),
            levelCard(MIXED, 'Mixed')
        );
        elements.start.disabled = !selection;
        const badges = Math.floor(rounds / BADGE_EVERY);
        elements.rewardLine.textContent = `⭐ ${rounds} ${rounds === 1 ? 'star' : 'stars'}${badges ? ` · 🏅 ${badges}` : ''}`;
        const untilBadge = BADGE_EVERY - (rounds % BADGE_EVERY);
        elements.rewardNote.textContent = rounds ?
            `${untilBadge} more ${untilBadge === 1 ? 'round' : 'rounds'} to your next badge.` :
            'Finish a round to earn your first star.';
    }

    function chooseLevel(id) {
        if (selectionLocked(id)) return;
        selection = id;
        elements.setupMessage.textContent = id === MIXED ?
            `Mixed ready: ${PAIRS_PER_ROUND} words from ${saved.unlocked === 1 ? 'level 1' : `levels 1–${saved.unlocked}`}.` :
            `${selectionLabel(id)} ready: ${PAIRS_PER_ROUND} pairs.`;
        renderSetup();
    }

    function updateHud() {
        if (!state) return;
        elements.pairs.textContent = `${state.matched} / ${state.pairs}`;
        elements.time.textContent = formatTime(Date.now() - state.startedAt);
        const record = saved.best[selection];
        elements.best.textContent = record ? formatTime(record) : '–';
    }

    function startTimer() {
        stopTimer();
        state.timerId = window.setInterval(updateHud, 200);
    }

    function stopTimer() {
        if (!state) return;
        if (state.timerId) window.clearInterval(state.timerId);
        state.timerId = null;
    }

    function buildCards(pairs) {
        return shuffle(pairs.flatMap((pair, index) => [
            { cardId: `w${index}`, pairKey: pair.word, kind: 'word', word: pair },
            { cardId: `p${index}`, pairKey: pair.word, kind: 'picture', word: pair }
        ]));
    }

    function cardElement(card) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `card card--${card.kind}`;
        button.dataset.cardId = card.cardId;
        button.setAttribute('aria-pressed', 'false');
        if (card.kind === 'word') {
            button.setAttribute('aria-label', `Word: ${card.word.word}`);
            button.dataset.word = card.word.word;
            const text = document.createElement('span');
            text.className = 'card-text';
            text.textContent = card.word.word;
            button.appendChild(text);
        } else {
            button.setAttribute('aria-label', 'Picture card');
            const image = document.createElement('img');
            image.src = `img/${card.word.word}.jpg`;
            image.alt = '';
            image.draggable = false;
            button.appendChild(image);
        }
        return button;
    }

    // Words stay whole; each is shrunk only as far as its own card needs.
    function fitWords() {
        for (const text of elements.board.querySelectorAll('.card-text')) {
            const card = text.parentElement.getBoundingClientRect();
            if (!card.width) continue;
            const style = window.getComputedStyle(text.parentElement);
            const available = card.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 4;
            let size = Math.floor(card.width * 0.42);
            text.style.fontSize = `${size}px`;
            while (size > 12 && text.scrollWidth > available) {
                size -= 1;
                text.style.fontSize = `${size}px`;
            }
        }
    }

    function setCardState(card, className, on) {
        const button = elements.board.querySelector(`[data-card-id="${card.cardId}"]`);
        if (!button) return;
        button.classList.toggle(className, on);
        if (className === 'is-selected') button.setAttribute('aria-pressed', String(on));
    }

    function showFocus(card) {
        if (card && card.kind === 'word') {
            elements.focus.textContent = card.word.word;
            elements.focus.dataset.kind = 'word';
        } else if (card) {
            elements.focus.textContent = 'Which word fits this picture?';
            elements.focus.dataset.kind = 'picture';
        } else {
            elements.focus.textContent = '';
            elements.focus.dataset.kind = 'none';
        }
    }

    function startRound() {
        if (!selection) return;
        const pairs = pairsFor(selection);
        if (pairs.length < 2) {
            elements.setupMessage.textContent = 'This level has no words yet.';
            return;
        }
        state = {
            cards: buildCards(pairs), byId: new Map(), pairs: pairs.length, matched: 0,
            selectedId: null, locked: false, finished: false, startedAt: Date.now(), timerId: null
        };
        state.cards.forEach(card => state.byId.set(card.cardId, card));
        elements.board.replaceChildren(...state.cards.map(cardElement));
        elements.resultOverlay.hidden = true;
        elements.roundLabel.textContent = selectionLabel(selection);
        elements.message.textContent = 'Tap a word, then tap its picture.';
        showFocus(null);
        elements.setup.hidden = true;
        elements.play.hidden = false;
        window.scrollTo(0, 0);
        fitWords();
        startTimer();
        updateHud();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
    }

    function backToLevels() {
        stopTimer();
        state = null;
        elements.play.hidden = true;
        elements.setup.hidden = false;
        elements.resultOverlay.hidden = true;
        renderSetup();
        window.scrollTo(0, 0);
    }

    function wrongFeedback(cardA, cardB, message) {
        state.locked = true;
        for (const card of [cardA, cardB]) setCardState(card, 'is-wrong', true);
        elements.message.textContent = message;
        showFocus(null);
        const activeState = state;
        window.setTimeout(() => {
            if (state !== activeState) return;
            for (const card of [cardA, cardB]) {
                setCardState(card, 'is-wrong', false);
                setCardState(card, 'is-selected', false);
            }
            state.selectedId = null;
            state.locked = false;
        }, WRONG_FEEDBACK_MS);
    }

    function matchPair(cardA, cardB) {
        state.locked = true;
        for (const card of [cardA, cardB]) {
            const button = elements.board.querySelector(`[data-card-id="${card.cardId}"]`);
            setCardState(card, 'is-selected', false);
            setCardState(card, 'is-matched', true);
            if (!button) continue;
            button.disabled = true;
            const sparkle = document.createElement('span');
            sparkle.className = 'sparkle';
            sparkle.setAttribute('aria-hidden', 'true');
            button.appendChild(sparkle);
        }
        speak(cardA.word.word);
        state.matched += 1;
        state.selectedId = null;
        showFocus(null);
        updateHud();
        if (state.matched === state.pairs) {
            elements.message.textContent = 'Every pair found!';
            window.setTimeout(finishRound, 620);
            return;
        }
        elements.message.textContent = 'A pair! Keep going.';
        const activeState = state;
        window.setTimeout(() => {
            if (state !== activeState) return;
            state.locked = false;
        }, 260);
    }

    function chooseCard(cardId) {
        if (!state || state.locked || state.finished) return;
        const card = state.byId.get(cardId);
        if (!card || card.matched) return;

        if (!state.selectedId) {
            state.selectedId = cardId;
            setCardState(card, 'is-selected', true);
            showFocus(card);
            elements.message.textContent = card.kind === 'word' ? 'Now tap its picture.' : 'Now tap the word for this picture.';
            return;
        }

        const first = state.byId.get(state.selectedId);
        if (first.cardId === card.cardId) {
            state.selectedId = null;
            setCardState(card, 'is-selected', false);
            showFocus(null);
            elements.message.textContent = 'Tap a word or a picture.';
            return;
        }

        if (first.kind === card.kind) {
            state.locked = true;
            setCardState(first, 'is-selected', false);
            setCardState(card, 'is-selected', true);
            setCardState(card, 'is-wrong', true);
            state.selectedId = card.cardId;
            showFocus(card);
            elements.message.textContent = 'Pick one word and one picture.';
            const activeState = state;
            window.setTimeout(() => {
                if (state !== activeState) return;
                setCardState(card, 'is-wrong', false);
                state.locked = false;
            }, 320);
            return;
        }

        if (first.pairKey === card.pairKey) {
            first.matched = true;
            card.matched = true;
            matchPair(first, card);
            return;
        }

        const wordCard = first.kind === 'word' ? first : card;
        saved.wrong[wordCard.word.word] = (saved.wrong[wordCard.word.word] || 0) + 1;
        save();
        wrongFeedback(first, card, `Look again: “${wordCard.word.word}” means ${wordCard.word.chinese}.`);
    }

    function finishRound() {
        state.finished = true;
        stopTimer();
        const elapsed = Date.now() - state.startedAt;
        const key = dayKey();
        saved.days[key] = (saved.days[key] || 0) + 1;
        const previous = saved.best[selection];
        const isRecord = !previous || elapsed < previous;
        if (isRecord) saved.best[selection] = elapsed;

        const level = Number(selection);
        const opened = level === saved.unlocked && level < LEVELS.length ? level + 1 : 0;
        if (opened) saved.unlocked = opened;
        save();

        const rounds = totalRounds();
        const badges = Math.floor(rounds / BADGE_EVERY);
        elements.resultEyebrow.textContent = `${selectionLabel(selection)} · round complete`;
        elements.resultTitle.textContent = previous ? (isRecord ? 'New best time!' : 'Ten pairs matched!') : 'Your first best time!';
        elements.resultDetails.textContent = `All ${state.pairs} pairs in ${formatTime(elapsed)}.` +
            (previous && !isRecord ? ` Your best is still ${formatTime(previous)}.` : '') +
            (previous && isRecord ? ` You beat ${formatTime(previous)}.` : '');
        elements.resultReward.textContent = `⭐ +1 star for finishing · ${rounds} ${rounds === 1 ? 'star' : 'stars'}${badges ? ` · 🏅 ${badges}` : ''}` +
            (opened ? ` · 🔓 Level ${opened} unlocked` : '') +
            (level === LEVELS.length && !opened ? ' · 🏆 Every level done' : '');
        elements.resultOverlay.hidden = false;
        $('next-button').focus();
    }

    function statRow(label, value, className) {
        const item = document.createElement('li');
        item.className = className || 'stat-row';
        const name = document.createElement('span');
        name.textContent = label;
        const bold = document.createElement('b');
        bold.textContent = value;
        item.append(name, bold);
        return item;
    }

    function renderStats() {
        const rounds = totalRounds();
        elements.statsTotal.textContent = `${rounds} ${rounds === 1 ? 'round' : 'rounds'} finished`;

        const days = [];
        for (let back = 6; back >= 0; back -= 1) {
            const date = new Date();
            date.setDate(date.getDate() - back);
            days.push({ key: dayKey(date), date });
        }
        elements.statsDays.replaceChildren(...days.map(({ key, date }, index) => {
            const count = saved.days[key] || 0;
            const name = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
            return statRow(index === days.length - 1 ? `Today · ${name}` : name,
                `${count} ${count === 1 ? 'round' : 'rounds'}`, count ? 'stat-row' : 'stat-row is-empty');
        }));

        const thisWeek = weekStart();
        const weeks = [];
        for (let back = 3; back >= 0; back -= 1) {
            const start = new Date(thisWeek);
            start.setDate(start.getDate() - back * 7);
            const end = new Date(start);
            end.setDate(end.getDate() + 6);
            const count = Object.entries(saved.days).reduce((sum, [key, value]) => {
                const date = parseDay(key);
                return date >= start && date <= end ? sum + value : sum;
            }, 0);
            weeks.push({ start, count, current: back === 0 });
        }
        const current = weeks[weeks.length - 1];
        elements.statsWeekGoal.textContent = current.count >= WEEK_TARGET ?
            `This week: ${current.count} rounds — target of ${WEEK_TARGET} reached 🎉` :
            `This week: ${current.count} of ${WEEK_TARGET} rounds — ${WEEK_TARGET - current.count} to go`;
        elements.statsWeekFill.style.width = `${Math.min(100, current.count / WEEK_TARGET * 100)}%`;
        elements.statsWeeks.replaceChildren(...weeks.slice().reverse().map(({ start, count, current: isCurrent }) => {
            const label = isCurrent ? 'This week' : `Week of ${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
            return statRow(label, `${count} / ${WEEK_TARGET}`);
        }));

        const levelRows = LEVELS.map(level => {
            const best = saved.best[String(level)];
            return statRow(`Level ${level}${best ? ` · best ${formatTime(best)}` : ''}`,
                level <= saved.unlocked ? 'Open' : 'Locked',
                level <= saved.unlocked ? 'stat-row' : 'stat-row is-empty');
        });
        const mixedBest = saved.best[MIXED];
        levelRows.push(statRow(`Mixed${mixedBest ? ` · best ${formatTime(mixedBest)}` : ''}`,
            saved.unlocked === 1 ? 'Level 1 only' : `Levels 1–${saved.unlocked}`));
        const legacy = ['A', 'B'].filter(id => saved.best[id]);
        if (legacy.length) {
            levelRows.push(statRow('Earlier group bests (kept for reference)',
                legacy.map(id => `${id} ${formatTime(saved.best[id])}`).join(' · '),
                'stat-row is-empty'));
        }
        elements.statsLevels.replaceChildren(...levelRows);
        elements.statsUnlockAll.disabled = saved.unlocked >= LEVELS.length;
        elements.statsUnlockAll.textContent = saved.unlocked >= LEVELS.length ? 'All levels unlocked' : 'Unlock all levels';

        const missed = Object.entries(saved.wrong).sort((a, b) => b[1] - a[1]).slice(0, 6);
        elements.statsMissed.replaceChildren(...(missed.length ? missed.map(([word, count]) => {
            const entry = words.find(item => item.word === word);
            return statRow(entry ? `${word} · ${entry.chinese}` : word, `${count}×`);
        }) : [Object.assign(document.createElement('li'), { className: 'stat-row is-empty', textContent: 'No misses recorded yet.' })]));
    }

    elements.levelList.addEventListener('click', event => {
        const button = event.target.closest('[data-level]');
        if (button) chooseLevel(button.dataset.level);
    });
    elements.board.addEventListener('click', event => {
        const button = event.target.closest('.card');
        if (button && elements.board.contains(button)) chooseCard(button.dataset.cardId);
    });
    elements.start.addEventListener('click', startRound);
    $('restart-button').addEventListener('click', startRound);
    $('quit-button').addEventListener('click', backToLevels);
    $('levels-button').addEventListener('click', backToLevels);
    $('next-button').addEventListener('click', startRound);
    $('stats-open').addEventListener('click', () => { renderStats(); elements.statsOverlay.hidden = false; });
    $('stats-close').addEventListener('click', () => { elements.statsOverlay.hidden = true; });
    elements.statsOverlay.addEventListener('click', event => {
        if (event.target === elements.statsOverlay) elements.statsOverlay.hidden = true;
    });
    elements.statsUnlockAll.addEventListener('click', () => {
        saved.unlocked = LEVELS.length;
        save();
        renderStats();
        renderSetup();
    });
    $('stats-reset').addEventListener('click', () => {
        if (!window.confirm('Reset all Word Match progress on this device?')) return;
        saved = { days: {}, wrong: {}, best: {}, unlocked: 1 };
        if (selection && selectionLocked(selection)) selection = null;
        save();
        renderStats();
        renderSetup();
    });

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(fitWords, 120);
    });

    async function boot() {
        try {
            const response = await fetch('words_levels.json');
            if (!response.ok) throw new Error(String(response.status));
            const raw = await response.json();
            words = raw.map(([word, chinese, , level]) => ({ word, chinese, level: Number(level) }))
                .filter(entry => entry.word && entry.chinese && LEVELS.includes(entry.level));
        } catch (_) {
            elements.setupMessage.textContent = 'The word list could not be loaded. Please open the page from the website.';
            return;
        }
        elements.setupMessage.textContent = 'Choose a level to begin.';
        renderSetup();
    }

    boot();
})();
