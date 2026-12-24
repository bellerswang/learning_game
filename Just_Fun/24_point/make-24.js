(() => {
    'use strict';

    let targetValue = 24;
    let numbers = [];
    let selectedIdx = null;
    let selectedOp = null;
    let hintsLeft = 3;
    let isSplitMode = false;
    let splitTarget = 24;
    let splitRoundStartNums = [];
    const p1State = { numbers: [], selectedIdx: null, selectedOp: null, score: 0 };
    const p2State = { numbers: [], selectedIdx: null, selectedOp: null, score: 0 };

    const $ = (id) => document.getElementById(id);

    function speak(text) {
        try {
            if (!window.speechSynthesis) return;
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(String(text));
            u.lang = 'en-GB';
            u.rate = 0.95;
            window.speechSynthesis.speak(u);
        } catch (_) { /* optional */ }
    }

    function setPlaying(playing, title, progress) {
        if (!window.LearningShell) return;
        window.LearningShell.setPlaying(playing);
        window.LearningShell.setTitle(title || 'Maths Magic 24');
        window.LearningShell.setProgress(progress || '');
    }

    function showMenu() {
        isSplitMode = false;
        $('menu-view').hidden = false;
        $('game-view').hidden = true;
        $('app-container').hidden = false;
        $('split-game-view').hidden = true;
        $('victory-modal').hidden = true;
        setPlaying(false, 'Maths Magic 24', 'Make 24');
    }

    function toggleOps(target, prefix) {
        const show = target === 24;
        const ids = prefix
            ? [`${prefix}-op-mult`, `${prefix}-op-div`]
            : ['op-mult', 'op-div'];
        ids.forEach((id) => { if ($(id)) $(id).hidden = !show; });
    }

    function startMathGame(target) {
        targetValue = target;
        $('menu-view').hidden = true;
        $('game-view').hidden = false;
        $('mode-badge').textContent = `Make ${target}`;
        $('math-target-display').textContent = String(target);
        toggleOps(target);
        hintsLeft = 3;
        updateHintUI();
        generateNewPuzzle();
        setPlaying(true, `Make ${target}`, `Target ${target}`);
    }

    function generateNewPuzzle() {
        const count = targetValue === 10 ? 3 : 4;
        numbers = generateSolvableNumbers(targetValue, count, targetValue === 24);
        selectedIdx = null;
        selectedOp = null;
        updateUI();
    }

    function updateUI() {
        const desk = $('math-desk');
        desk.replaceChildren(...numbers.map((num, idx) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'num-card' + (idx === selectedIdx ? ' selected' : '');
            card.textContent = String(num);
            card.addEventListener('click', () => handleCardClick(idx));
            return card;
        }));
        document.querySelectorAll('#game-view .op-btn').forEach((btn) => {
            btn.classList.toggle('selected-op', btn.dataset.op === selectedOp);
        });
    }

    function applyOp(a, b, op) {
        if (op === '+') return { result: a + b, phrase: `${a} plus ${b} is ${a + b}` };
        if (op === '-') {
            const hi = Math.max(a, b);
            const lo = Math.min(a, b);
            return { result: hi - lo, phrase: `${hi} minus ${lo} is ${hi - lo}` };
        }
        if (op === '*') return { result: a * b, phrase: `${a} times ${b} is ${a * b}` };
        if (op === '/') {
            if (b !== 0 && a % b === 0) return { result: a / b, phrase: `${a} divided by ${b} is ${a / b}` };
            if (a !== 0 && b % a === 0) return { result: b / a, phrase: `${b} divided by ${a} is ${b / a}` };
            return null;
        }
        return null;
    }

    function selectOp(op) {
        if (selectedIdx === null) {
            speak('Pick a number first');
            return;
        }
        selectedOp = op;
        updateUI();
    }

    function handleCardClick(idx) {
        if (selectedIdx === null) {
            selectedIdx = idx;
            speak(numbers[idx]);
            updateUI();
            return;
        }
        if (selectedOp === null) {
            selectedIdx = selectedIdx === idx ? null : idx;
            if (selectedIdx !== null) speak(numbers[idx]);
            updateUI();
            return;
        }
        if (selectedIdx === idx) {
            selectedIdx = null;
            selectedOp = null;
            updateUI();
            return;
        }
        const calc = applyOp(numbers[selectedIdx], numbers[idx], selectedOp);
        if (!calc) {
            speak('That divide does not make a whole number');
            return;
        }
        speak(calc.phrase);
        const idxA = Math.max(selectedIdx, idx);
        const idxB = Math.min(selectedIdx, idx);
        numbers.splice(idxA, 1);
        numbers.splice(idxB, 1);
        numbers.push(calc.result);
        selectedIdx = null;
        selectedOp = null;
        updateUI();
        checkWin();
    }

    function checkWin() {
        if (numbers.length !== 1) return;
        if (numbers[0] === targetValue) {
            $('victory-msg').textContent = `You made ${targetValue}!`;
            $('victory-modal').hidden = false;
        } else {
            speak(`That is ${numbers[0]}. Try again!`);
            window.setTimeout(generateNewPuzzle, 1800);
        }
    }

    function startSplitGame(target) {
        splitTarget = target;
        isSplitMode = true;
        $('app-container').hidden = true;
        $('split-game-view').hidden = false;
        p1State.score = 0;
        p2State.score = 0;
        toggleOps(target, 'p1');
        toggleOps(target, 'p2');
        startNewSplitRound();
        setPlaying(true, `Duel Make ${target}`, `Target ${target}`);
    }

    function startNewSplitRound() {
        const count = splitTarget === 10 ? 3 : 4;
        splitRoundStartNums = generateSolvableNumbers(splitTarget, count, splitTarget === 24);
        p1State.numbers = [...splitRoundStartNums];
        p2State.numbers = [...splitRoundStartNums];
        p1State.selectedIdx = p2State.selectedIdx = null;
        p1State.selectedOp = p2State.selectedOp = null;
        ['p1-win-cover', 'p2-win-cover', 'p1-match-over', 'p2-match-over'].forEach((id) => { $(id).hidden = true; });
        updateSplitUI();
    }

    function paintDesk(player, state) {
        $(`p${player}-desk`).replaceChildren(...state.numbers.map((num, idx) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'num-card' + (idx === state.selectedIdx ? ' selected' : '');
            card.textContent = String(num);
            card.addEventListener('click', () => handleCardClickSplit(player, idx));
            return card;
        }));
        document.querySelectorAll(`#p${player}-area .op-btn`).forEach((btn) => {
            btn.classList.toggle('selected-op', btn.dataset.op === state.selectedOp);
        });
    }

    function updateSplitUI() {
        paintDesk(1, p1State);
        paintDesk(2, p2State);
        $('p1-score-display').textContent = `P1: ${'⭐'.repeat(p1State.score)}${'☆'.repeat(3 - p1State.score)}`;
        $('p2-score-display').textContent = `P2: ${'⭐'.repeat(p2State.score)}${'☆'.repeat(3 - p2State.score)}`;
        $('p1-target-badge').textContent = `Target: ${splitTarget}`;
        $('p2-target-badge').textContent = `Target: ${splitTarget}`;
    }

    function selectOpSplit(playerNum, op) {
        const state = playerNum === 1 ? p1State : p2State;
        if (state.selectedIdx === null) {
            speak('Pick a number first');
            return;
        }
        state.selectedOp = op;
        updateSplitUI();
    }

    function handleCardClickSplit(playerNum, idx) {
        const state = playerNum === 1 ? p1State : p2State;
        if (state.selectedIdx === null) {
            state.selectedIdx = idx;
            updateSplitUI();
            return;
        }
        if (state.selectedOp === null) {
            state.selectedIdx = state.selectedIdx === idx ? null : idx;
            updateSplitUI();
            return;
        }
        if (state.selectedIdx === idx) {
            state.selectedIdx = null;
            state.selectedOp = null;
            updateSplitUI();
            return;
        }
        const calc = applyOp(state.numbers[state.selectedIdx], state.numbers[idx], state.selectedOp);
        if (!calc) {
            speak('That divide does not make a whole number');
            return;
        }
        const idxA = Math.max(state.selectedIdx, idx);
        const idxB = Math.min(state.selectedIdx, idx);
        state.numbers.splice(idxA, 1);
        state.numbers.splice(idxB, 1);
        state.numbers.push(calc.result);
        state.selectedIdx = null;
        state.selectedOp = null;
        updateSplitUI();
        if (state.numbers.length === 1) {
            if (state.numbers[0] === splitTarget) winSplitRound(playerNum);
            else {
                speak('Try again');
                window.setTimeout(() => resetPlayerRound(playerNum), 900);
            }
        }
    }

    function winSplitRound(playerNum) {
        const winner = playerNum === 1 ? p1State : p2State;
        winner.score += 1;
        $(`p${playerNum}-win-cover`).hidden = false;
        $(`p${playerNum === 1 ? 2 : 1}-win-cover`).hidden = false;
        $(`p${playerNum}-win-title`).textContent = 'Round won!';
        $(`p${playerNum === 1 ? 2 : 1}-win-title`).textContent = 'Round lost';
        updateSplitUI();
        window.setTimeout(() => {
            if (winner.score >= 3) {
                $('p1-match-over').hidden = false;
                $('p2-match-over').hidden = false;
                $('p1-match-title').textContent = playerNum === 1 ? 'Victory!' : 'Nice try!';
                $('p2-match-title').textContent = playerNum === 2 ? 'Victory!' : 'Nice try!';
            } else {
                startNewSplitRound();
            }
        }, 1400);
    }

    function resetPlayerRound(playerNum) {
        const state = playerNum === 1 ? p1State : p2State;
        state.numbers = [...splitRoundStartNums];
        state.selectedIdx = null;
        state.selectedOp = null;
        updateSplitUI();
    }

    function generateSolvableNumbers(target, count, allowMult) {
        let nums = [target];
        for (let i = 0; i < count - 1; i += 1) {
            const idx = Math.floor(Math.random() * nums.length);
            const val = nums[idx];
            nums.splice(idx, 1);
            const methods = ['+'];
            if (val < 20) methods.push('-');
            if (allowMult && val > 1 && !isPrime(val)) methods.push('*');
            const method = methods[Math.floor(Math.random() * methods.length)];
            if (method === '+') {
                if (val <= 1) { nums.push(val); i -= 1; continue; }
                const part1 = Math.floor(Math.random() * (val - 1)) + 1;
                nums.push(part1, val - part1);
            } else if (method === '-') {
                const subtractor = Math.floor(Math.random() * 9) + 1;
                nums.push(val + subtractor, subtractor);
            } else {
                const factors = getFactors(val);
                if (!factors.length) { nums.push(val); i -= 1; continue; }
                const f = factors[Math.floor(Math.random() * factors.length)];
                nums.push(f, val / f);
            }
        }
        return nums;
    }

    function isPrime(num) {
        for (let i = 2; i < num; i += 1) if (num % i === 0) return false;
        return num > 1;
    }

    function getFactors(num) {
        const factors = [];
        for (let i = 2; i <= Math.sqrt(num); i += 1) {
            if (num % i === 0) {
                factors.push(i);
                if (i * i !== num) factors.push(num / i);
            }
        }
        return factors;
    }

    function updateHintUI() {
        $('hint-count').textContent = String(hintsLeft);
        $('hint-btn').disabled = hintsLeft <= 0;
    }

    function useHint() {
        if (hintsLeft <= 0) return;
        const pair = solveMath(numbers, targetValue);
        if (!pair) return;
        hintsLeft -= 1;
        updateHintUI();
        const cards = document.querySelectorAll('#math-desk .num-card');
        pair.forEach((i) => cards[i] && cards[i].classList.add('card-hint'));
        speak('Try these two');
    }

    function solveMath(currentNums, target) {
        const ops = target === 24 ? ['+', '-', '*', '/'] : ['+', '-'];
        for (let i = 0; i < currentNums.length; i += 1) {
            for (let j = i + 1; j < currentNums.length; j += 1) {
                const a = currentNums[i];
                const b = currentNums[j];
                const others = currentNums.filter((_, idx) => idx !== i && idx !== j);
                const results = [a + b, a - b, b - a];
                if (ops.includes('*')) results.push(a * b);
                if (ops.includes('/')) {
                    if (b !== 0 && a % b === 0) results.push(a / b);
                    if (a !== 0 && b % a === 0) results.push(b / a);
                }
                for (const res of results) {
                    if (canSolve([res, ...others], target)) return [i, j];
                }
            }
        }
        return null;
    }

    function canSolve(nums, target) {
        if (nums.length === 1) return Math.abs(nums[0] - target) < 0.001;
        const ops = targetValue === 24 ? ['+', '-', '*', '/'] : ['+', '-'];
        for (let i = 0; i < nums.length; i += 1) {
            for (let j = i + 1; j < nums.length; j += 1) {
                const a = nums[i];
                const b = nums[j];
                const others = nums.filter((_, idx) => idx !== i && idx !== j);
                const results = [a + b, a - b, b - a];
                if (ops.includes('*')) results.push(a * b);
                if (ops.includes('/')) {
                    if (b !== 0 && a % b === 0) results.push(a / b);
                    if (a !== 0 && b % a === 0) results.push(b / a);
                }
                for (const res of results) {
                    if (canSolve([res, ...others], target)) return true;
                }
            }
        }
        return false;
    }

    document.querySelectorAll('[data-start]').forEach((btn) => {
        btn.addEventListener('click', () => startMathGame(Number(btn.dataset.start)));
    });
    document.querySelectorAll('[data-duel]').forEach((btn) => {
        btn.addEventListener('click', () => startSplitGame(Number(btn.dataset.duel)));
    });
    document.querySelectorAll('#game-view .op-btn').forEach((btn) => {
        btn.addEventListener('click', () => selectOp(btn.dataset.op));
    });
    document.querySelectorAll('[data-split]').forEach((btn) => {
        btn.addEventListener('click', () => selectOpSplit(Number(btn.dataset.split), btn.dataset.op));
    });
    document.querySelectorAll('[data-reset-player]').forEach((btn) => {
        btn.addEventListener('click', () => resetPlayerRound(Number(btn.dataset.resetPlayer)));
    });
    document.querySelectorAll('[data-restart-split]').forEach((btn) => {
        btn.addEventListener('click', () => {
            p1State.score = 0;
            p2State.score = 0;
            startNewSplitRound();
        });
    });
    $('hint-btn').addEventListener('click', useHint);
    $('reset-game').addEventListener('click', generateNewPuzzle);
    $('play-again').addEventListener('click', () => {
        $('victory-modal').hidden = true;
        generateNewPuzzle();
    });

    if (window.LearningShell) {
        window.LearningShell.init({
            title: 'Maths Magic 24',
            homeUrl: '../../index.html',
            progress: 'Make 24',
            onPicker: showMenu
        });
    }
    showMenu();
})();
