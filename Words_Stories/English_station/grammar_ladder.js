(function () {
    'use strict';

    const LEVELS = [
        {
            id: 'conjunctions',
            title: 'Conjunctions',
            blurb: 'because, when, if, so',
            questions: [
                { kind: 'Conjunctions', prompt: 'I took an umbrella ___ it was raining.', choices: ['because', 'so', 'if'], answer: 'because', hint: 'because tells why something happened.' },
                { kind: 'Conjunctions', prompt: 'We cheered ___ our team scored a goal.', choices: ['when', 'because', 'if'], answer: 'when', hint: 'when tells the time something happened.' },
                { kind: 'Conjunctions', prompt: '___ you are tired, you can rest.', choices: ['If', 'So', 'When'], answer: 'If', hint: 'If starts a possible situation.' },
                { kind: 'Conjunctions', prompt: 'The path was muddy, ___ we wore boots.', choices: ['so', 'if', 'when'], answer: 'so', hint: 'so tells what happened next.' },
                { kind: 'Conjunctions', prompt: 'I stayed inside ___ it was cold.', choices: ['because', 'so', 'if'], answer: 'because', hint: 'The cold is the reason for staying inside.' }
            ]
        },
        {
            id: 'past',
            title: 'Past tense',
            blurb: 'we were, would have, went, saw',
            questions: [
                { kind: 'Past tense', prompt: 'Yesterday we ___ at the park.', choices: ['were', 'was', 'are'], answer: 'were', hint: 'With we, use were, not was.' },
                { kind: 'Past tense', prompt: 'I ___ packed a coat.', choices: ['would have', 'would of', 'would has'], answer: 'would have', hint: 'Write would have, never would of.' },
                { kind: 'Past tense', prompt: 'Last week we ___ to the museum.', choices: ['went', 'goed', 'go'], answer: 'went', hint: 'The past of go is went.' },
                { kind: 'Past tense', prompt: 'She ___ a tiny smile.', choices: ['saw', 'seed', 'see'], answer: 'saw', hint: 'The past of see is saw.' },
                { kind: 'Past tense', prompt: 'They ___ the apples.', choices: ['ate', 'eated', 'eat'], answer: 'ate', hint: 'The past of eat is ate.' }
            ]
        },
        {
            id: 'punctuation',
            title: 'Questions & punctuation',
            blurb: 'Capitals, . ? ! and commas',
            questions: [
                { kind: 'Punctuation', prompt: 'Which sentence is a question?', choices: ['Where is the Louvre?', 'Where is the Louvre.', 'Where is the Louvre!'], answer: 'Where is the Louvre?', hint: 'A question ends with a question mark.' },
                { kind: 'Punctuation', prompt: 'Choose the sentence with capital letters.', choices: ['Paris is in France.', 'paris is in france.', 'Paris is in france.'], answer: 'Paris is in France.', hint: 'Sentences and names start with a capital letter.' },
                { kind: 'Punctuation', prompt: 'Which list uses commas correctly?', choices: ['I packed apples, bananas and juice.', 'I packed apples bananas and juice.', 'I packed, apples bananas, and juice'], answer: 'I packed apples, bananas and juice.', hint: 'Use commas between items in a list.' },
                { kind: 'Punctuation', prompt: 'Watch out___', choices: ['!', '?', '.'], answer: '!', hint: 'A shout or warning often ends with !' },
                { kind: 'Punctuation', prompt: 'The cat sat on the mat___', choices: ['.', '?', '!'], answer: '.', hint: 'A calm telling sentence ends with a full stop.' }
            ]
        },
        {
            id: 'fix',
            title: 'Fix the Sentence',
            blurb: '改错句 · tap the mistake',
            questions: [
                { kind: 'Fix the Sentence · 改错句', prompt: 'Tap the mistake, then choose the fix.', words: ['We', 'was', 'happy', 'yesterday.'], mistake: 'was', choices: ['were', 'are', 'be'], answer: 'were', hint: 'We needs were.' },
                { kind: 'Fix the Sentence · 改错句', prompt: 'Tap the mistake, then choose the fix.', words: ['I', 'would', 'of', 'gone.'], mistake: 'of', choices: ['have', 'has', 'off'], answer: 'have', hint: 'Write would have.' },
                { kind: 'Fix the Sentence · 改错句', prompt: 'Tap the mistake, then choose the fix.', words: ['Where', 'is', 'my', 'bag.'], mistake: 'bag.', choices: ['bag?', 'bag!', 'bag'], answer: 'bag?', hint: 'This is a question, so it needs ?' },
                { kind: 'Fix the Sentence · 改错句', prompt: 'Tap the mistake, then choose the fix.', words: ['we', 'went', 'to', 'Paris.'], mistake: 'we', choices: ['We', 'wee', 'Were'], answer: 'We', hint: 'A sentence starts with a capital letter.' },
                { kind: 'Fix the Sentence · 改错句', prompt: 'Tap the mistake, then choose the fix.', words: ['She', 'goed', 'home.'], mistake: 'goed', choices: ['went', 'goes', 'going'], answer: 'went', hint: 'The past of go is went.' }
            ]
        }
    ];

    const starsKey = 'sentence-lab-year3-stars';
    let view = 'hub';
    let currentLevel = null;
    let qIndex = 0;
    let score = 0;
    let locked = false;
    let pickedMistake = false;

    const hubView = document.getElementById('hub-view');
    const boardView = document.getElementById('board-view');
    const gameModal = document.getElementById('game-modal');
    const ladderView = document.getElementById('ladder-view');
    const grammarPlay = document.getElementById('grammar-play');

    function stars() {
        try { return localStorage.getItem(starsKey) || '0'; } catch (err) { return '0'; }
    }

    function saveStars(value) {
        try { localStorage.setItem(starsKey, String(value)); } catch (err) { /* ignore */ }
        syncShell();
    }

    function hideAll() {
        hubView.hidden = true;
        boardView.hidden = true;
        gameModal.classList.add('hidden');
        ladderView.hidden = true;
        grammarPlay.hidden = true;
        document.getElementById('success-modal').classList.add('hidden');
    }

    function showHub() {
        view = 'hub';
        hideAll();
        hubView.hidden = false;
        syncShell();
    }

    function showWarmup() {
        view = 'warmup';
        hideAll();
        boardView.hidden = false;
        if (window.SentenceLab && typeof window.SentenceLab.ensureBoard === 'function') {
            window.SentenceLab.ensureBoard();
        }
        syncShell();
    }

    function showGame() {
        view = 'game';
        boardView.hidden = true;
        gameModal.classList.remove('hidden');
        syncShell();
    }

    function showLadder() {
        view = 'ladder';
        hideAll();
        ladderView.hidden = false;
        renderLadder();
        syncShell();
    }

    function renderLadder() {
        const grid = document.getElementById('ladder-grid');
        grid.innerHTML = '';
        LEVELS.forEach((level, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'level-card';
            button.innerHTML = `<strong>${index + 1}. ${level.title}</strong><span>${level.blurb}</span>`;
            button.addEventListener('click', () => startLevel(level));
            grid.appendChild(button);
        });
    }

    function startLevel(level) {
        currentLevel = level;
        qIndex = 0;
        score = 0;
        view = 'grammar';
        hideAll();
        grammarPlay.hidden = false;
        renderQuestion();
        syncShell();
    }

    function renderQuestion() {
        const question = currentLevel.questions[qIndex];
        locked = false;
        pickedMistake = false;
        document.getElementById('grammar-kind').textContent = question.kind;
        document.getElementById('grammar-progress').textContent = `Question ${qIndex + 1} of ${currentLevel.questions.length}`;
        document.getElementById('grammar-prompt').textContent = question.prompt;
        document.getElementById('grammar-feedback').textContent = '';
        document.getElementById('grammar-next').hidden = true;
        const sentence = document.getElementById('grammar-sentence');
        const choices = document.getElementById('grammar-choices');
        sentence.innerHTML = '';
        choices.innerHTML = '';

        if (question.words) {
            sentence.hidden = false;
            question.words.forEach((word) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'fix-word';
                button.textContent = word;
                button.addEventListener('click', () => tapMistake(word, button, question));
                sentence.appendChild(button);
            });
        } else {
            sentence.hidden = true;
            fillChoices(question);
        }
    }

    function fillChoices(question) {
        const choices = document.getElementById('grammar-choices');
        choices.innerHTML = '';
        question.choices.forEach((choice) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'choice-btn';
            button.textContent = choice;
            button.addEventListener('click', () => choose(choice, button, question));
            choices.appendChild(button);
        });
    }

    function tapMistake(word, button, question) {
        if (locked) return;
        if (word !== question.mistake) {
            button.dataset.state = 'wrong';
            document.getElementById('grammar-feedback').textContent = 'Almost. Look for the word that does not fit.';
            return;
        }
        pickedMistake = true;
        button.dataset.state = 'correct';
        document.getElementById('grammar-feedback').textContent = 'You found the mistake. Now tap the fix.';
        fillChoices(question);
    }

    function choose(choice, button, question) {
        if (locked) return;
        if (question.words && !pickedMistake) {
            document.getElementById('grammar-feedback').textContent = 'First tap the mistake in the sentence.';
            return;
        }
        locked = true;
        const correct = choice === question.answer;
        [...document.getElementById('grammar-choices').children].forEach((node) => {
            node.disabled = true;
            if (node.textContent === question.answer) node.dataset.state = 'correct';
        });
        if (correct) {
            score += 1;
            button.dataset.state = 'correct';
            document.getElementById('grammar-feedback').textContent = 'Yes! That sounds right. ⭐';
        } else {
            button.dataset.state = 'wrong';
            document.getElementById('grammar-feedback').textContent = `Good try. ${question.hint}`;
        }
        document.getElementById('grammar-next').hidden = false;
        document.getElementById('grammar-next').textContent = qIndex === currentLevel.questions.length - 1 ? 'See stars →' : 'Next →';
    }

    function nextQuestion() {
        if (qIndex >= currentLevel.questions.length - 1 && locked) {
            const earned = score === currentLevel.questions.length ? 3 : score >= 3 ? 2 : 1;
            saveStars(Math.max(Number(stars()), earned));
            if (window.PetRewards) {
                window.PetRewards.awardRound('sentence-lab', 'Grammar Ladder level');
            }
            document.getElementById('grammar-kind').textContent = currentLevel.title;
            document.getElementById('grammar-prompt').textContent = `You got ${score} out of ${currentLevel.questions.length}.`;
            document.getElementById('grammar-sentence').hidden = true;
            document.getElementById('grammar-choices').innerHTML = '';
            document.getElementById('grammar-feedback').textContent = earned === 3 ? 'Ladder star! Brilliant work. ⭐⭐⭐' : 'Well done for climbing this rung.';
            document.getElementById('grammar-next').textContent = 'Back to ladder';
            qIndex = currentLevel.questions.length;
            locked = false;
            return;
        }
        if (qIndex >= currentLevel.questions.length) {
            showLadder();
            return;
        }
        qIndex += 1;
        renderQuestion();
    }

    function syncShell() {
        if (!window.LearningShell) return;
        const playing = view !== 'hub';
        window.LearningShell.setPlaying(playing);
        window.LearningShell.setProgress(`⭐ ${stars()}`);
        const titles = {
            hub: 'Sentence Lab',
            warmup: 'Warm-up',
            game: 'Mission',
            ladder: 'Year 3 Ladder',
            grammar: currentLevel ? currentLevel.title : 'Grammar'
        };
        window.LearningShell.setTitle(titles[view] || 'Sentence Lab');
    }

    function goBackInside() {
        if (view === 'game') {
            if (window.SentenceLab) window.SentenceLab.closeGame();
            showWarmup();
            return;
        }
        if (view === 'grammar') {
            showLadder();
            return;
        }
        if (view === 'warmup' || view === 'ladder') {
            showHub();
        }
    }

    document.getElementById('open-warmup').addEventListener('click', showWarmup);
    document.getElementById('open-ladder').addEventListener('click', showLadder);
    document.getElementById('grammar-next').addEventListener('click', nextQuestion);
    document.getElementById('grammar-hint').addEventListener('click', () => {
        if (!currentLevel) return;
        const question = currentLevel.questions[Math.min(qIndex, currentLevel.questions.length - 1)];
        document.getElementById('grammar-feedback').textContent = question.hint;
    });

    window.SentenceLabUI = { showHub, showWarmup, showGame, showLadder, syncShell };

    document.addEventListener('DOMContentLoaded', () => {
        if (window.LearningShell) {
            window.LearningShell.init({
                title: 'Sentence Lab',
                homeUrl: '../../index.html',
                progress: `⭐ ${stars()}`,
                onPicker: goBackInside
            });
        }
        showHub();
    });
})();
