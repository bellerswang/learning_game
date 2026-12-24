document.addEventListener('DOMContentLoaded', () => {
  const el = {
    body: document.body,
    picker: document.getElementById('picker-screen'),
    practice: document.getElementById('practice-screen'),
    summary: document.getElementById('summary-panel'),
    domainPill: document.getElementById('domain-pill'),
    skillPill: document.getElementById('skill-pill'),
    prompt: document.getElementById('question-prompt'),
    visual: document.getElementById('visual-stage'),
    form: document.getElementById('answer-form'),
    answerInput: document.getElementById('answer-input'),
    submitBtn: document.getElementById('submit-answer'),
    choiceRow: document.getElementById('choice-row'),
    feedback: document.getElementById('feedback'),
    nextBtn: document.getElementById('next-question'),
    restartBtn: document.getElementById('restart-session'),
    playAgainBtn: document.getElementById('play-again'),
    summaryScore: document.getElementById('summary-score'),
    summaryNote: document.getElementById('summary-note'),
    drawerToggle: document.getElementById('drawer-toggle'),
    drawerToggleText: document.querySelector('#drawer-toggle span:first-child'),
    clearWorking: document.getElementById('clear-working'),
    toolTabs: document.querySelectorAll('.tool-tab'),
    scratchTools: document.querySelectorAll('.scratch-tool'),
    workspace: document.getElementById('workspace'),
    spawnBtns: document.querySelectorAll('.spawn-btn'),
    resultBoxBtn: document.getElementById('btn-result-box'),
    subtractHint: document.getElementById('subtract-hint'),
    numberLineCanvas: document.getElementById('numberLineCanvas'),
    lineControls: document.querySelector('.line-controls'),
    lineReset: document.getElementById('line-reset'),
    barWhole: document.getElementById('bar-whole'),
    barPartA: document.getElementById('bar-part-a'),
    barPartB: document.getElementById('bar-part-b'),
    barHint: document.getElementById('bar-hint'),
    fractionScratch: document.getElementById('fraction-scratch'),
  };

  const session = { topic: 'add', questions: [], index: 0, results: [], submitted: false, stars: 0 };
  const scratch = { z: 10, spawn: { hundred: 0, rod: 0, dot: 0 }, dragged: null, ox: 0, oy: 0, dx: 0, dy: 0, hold: null, line: 0 };
  const R = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = (items) => items[Math.floor(Math.random() * items.length)];
  const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  function q(partial) {
    return { interaction: 'text', support: ['blocks'], data: {}, ...partial };
  }

  function threeDigit(regroup, subtract) {
    let a = R(215, 786);
    let b = R(124, 398);
    if (subtract) {
      if (b >= a) [a, b] = [b + 120, a];
      if (regroup) {
        a = R(4, 8) * 100 + R(0, 4) * 10 + R(0, 4);
        b = R(1, 3) * 100 + R(5, 9) * 10 + R(5, 9);
        if (b >= a) a += 200;
      } else {
        a = R(4, 8) * 100 + R(5, 9) * 10 + R(5, 9);
        b = R(1, 3) * 100 + R(1, 4) * 10 + R(1, 4);
      }
      return q({
        domain: 'Subtraction',
        skill: regroup ? 'Borrowing' : '3-digit subtract',
        prompt: `${a} − ${b} =`,
        answer: String(a - b),
        support: ['blocks', 'number-line'],
        data: { whole: a, partA: b, partB: a - b, hint: 'Take away the hundreds, then tens, then ones. Borrow if a digit is too small.' },
      });
    }
    if (regroup) {
      a = R(2, 5) * 100 + R(5, 9) * 10 + R(5, 9);
      b = R(1, 3) * 100 + R(5, 9) * 10 + R(5, 9);
    } else {
      a = R(2, 5) * 100 + R(1, 4) * 10 + R(1, 4);
      b = R(1, 3) * 100 + R(1, 4) * 10 + R(1, 4);
    }
    return q({
      domain: 'Addition',
      skill: regroup ? 'Carrying' : '3-digit add',
      prompt: `${a} + ${b} =`,
      answer: String(a + b),
      support: ['blocks', 'number-line'],
      data: { whole: a + b, partA: a, partB: b, hint: 'Add ones, then tens, then hundreds. Carry 1 when a column makes 10 or more.' },
    });
  }

  function storyQuestion() {
    const kind = pick(['add', 'sub', 'compare']);
    if (kind === 'add') {
      const a = R(126, 348);
      const b = R(115, 276);
      return q({
        domain: 'Word problem 应用题',
        skill: 'Bar model add',
        prompt: `Mia has ${a} stickers. She gets ${b} more. How many stickers now?`,
        answer: String(a + b),
        support: ['bar-model', 'blocks'],
        data: { whole: '?', partA: a, partB: b, hint: 'The whole bar is the total. Add the two parts.' },
      });
    }
    if (kind === 'sub') {
      const whole = R(320, 680);
      const gone = R(115, 248);
      return q({
        domain: 'Word problem 应用题',
        skill: 'Bar model subtract',
        prompt: `There are ${whole} children in the hall. ${gone} go outside. How many stay inside?`,
        answer: String(whole - gone),
        support: ['bar-model', 'blocks'],
        data: { whole, partA: gone, partB: '?', hint: 'The whole is known. One part is gone. Find the missing part.' },
      });
    }
    const a = R(240, 410);
    const extra = R(35, 96);
    return q({
      domain: 'Word problem 应用题',
      skill: 'Bar model compare',
      prompt: `Leo has ${a} cards. Ava has ${extra} more than Leo. How many cards does Ava have?`,
      answer: String(a + extra),
      support: ['bar-model'],
      data: { whole: a + extra, partA: a, partB: extra, hint: 'Draw Leo first, then add the extra piece for Ava.' },
    });
  }

  function fractionVisual(num, den, shape) {
    if (shape === 'circle') {
      const fill = `${(num / den) * 100}%`;
      return `<div class="frac-card"><div class="frac-circle" style="--fill:${fill}" aria-hidden="true"></div><strong>${num}/${den}</strong></div>`;
    }
    const bits = Array.from({ length: den }, (_, i) => `<span class="${i < num ? 'on' : ''}"></span>`).join('');
    return `<div class="frac-card"><div class="frac-bar">${bits}</div><strong>${num}/${den}</strong></div>`;
  }

  function fractionQuestion() {
    const kind = pick(['read', 'unit', 'compare']);
    const den = pick([2, 3, 4, 5, 8]);
    if (kind === 'read') {
      const num = pick([1, den === 2 ? 1 : R(1, den - 1)]);
      const answer = `${num}/${den}`;
      const choices = shuffle([answer, `1/${den === 8 ? 4 : den + 1}`, `${Math.min(num + 1, den)}/${den}`, `${num}/${den === 2 ? 4 : den - 1 || 3}`]).filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 4);
      if (!choices.includes(answer)) choices[0] = answer;
      return q({
        domain: 'Fractions 分数',
        skill: 'Read a fraction',
        interaction: 'choice',
        prompt: 'What fraction is shaded?',
        answer,
        choices: shuffle(choices),
        support: ['fractions'],
        data: { visuals: [fractionVisual(num, den, pick(['bar', 'circle']))], hint: 'The bottom number is how many equal parts. The top number is how many are shaded.' },
      });
    }
    if (kind === 'unit') {
      const answer = `1/${den}`;
      const choices = shuffle([answer, `1/${den === 2 ? 4 : 2}`, `${den}/1`, `1/${den === 8 ? 5 : 8}`]);
      return q({
        domain: 'Fractions 分数',
        skill: 'Unit fraction',
        interaction: 'choice',
        prompt: `A cake is cut into ${den} equal slices. What fraction is one slice?`,
        answer,
        choices,
        support: ['fractions'],
        data: { visuals: [fractionVisual(1, den, 'bar')], hint: 'One equal part is a unit fraction: 1 over the number of parts.' },
      });
    }
    const leftDen = pick([2, 3, 4]);
    const rightDen = leftDen === 2 ? 4 : leftDen + 2;
    const answer = `1/${leftDen}`;
    return q({
      domain: 'Fractions 分数',
      skill: 'Compare fractions',
      interaction: 'choice',
      prompt: `Which unit fraction is larger: 1/${leftDen} or 1/${rightDen}?`,
      answer,
      choices: shuffle([`1/${leftDen}`, `1/${rightDen}`, 'They are equal']),
      support: ['fractions'],
      data: {
        visuals: [fractionVisual(1, leftDen, 'bar'), fractionVisual(1, rightDen, 'bar')],
        hint: 'When the whole is the same, fewer equal parts means each part is bigger.',
      },
    });
  }

  function makeSession(topic) {
    if (topic === 'add') return [threeDigit(false, false), threeDigit(true, false), threeDigit(true, false), threeDigit(false, false), threeDigit(true, false), threeDigit(true, false)];
    if (topic === 'subtract') return [threeDigit(false, true), threeDigit(true, true), threeDigit(true, true), threeDigit(false, true), threeDigit(true, true), threeDigit(true, true)];
    if (topic === 'stories') return [storyQuestion(), storyQuestion(), storyQuestion(), storyQuestion(), storyQuestion(), storyQuestion()];
    return [fractionQuestion(), fractionQuestion(), fractionQuestion(), fractionQuestion(), fractionQuestion(), fractionQuestion()];
  }

  function show(screen) {
    el.picker.hidden = screen !== 'picker';
    el.practice.hidden = screen !== 'practice';
    el.summary.hidden = screen !== 'summary';
    if (window.LearningShell) {
      window.LearningShell.setPlaying(screen === 'practice');
      window.LearningShell.setProgress(`⭐ ${session.stars}`);
    }
  }

  function current() {
    return session.questions[session.index];
  }

  function renderQuestion() {
    const item = current();
    session.submitted = false;
    el.domainPill.textContent = item.domain;
    el.skillPill.textContent = item.skill;
    el.prompt.textContent = item.prompt;
    el.prompt.dataset.answer = item.answer;
    el.feedback.textContent = item.data.hint || 'Use the scratchpad if you want to build it out.';
    el.feedback.className = 'feedback';
    el.nextBtn.disabled = true;
    el.choiceRow.hidden = item.interaction !== 'choice';
    el.form.hidden = item.interaction === 'choice';
    el.answerInput.value = '';
    el.answerInput.disabled = false;
    el.submitBtn.disabled = false;
    el.choiceRow.replaceChildren();
    if (item.interaction === 'choice') {
      item.choices.forEach((choice) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.textContent = choice;
        btn.addEventListener('click', () => mark(choice));
        el.choiceRow.append(btn);
      });
    }
    if (item.data.visuals) {
      el.visual.hidden = false;
      el.visual.innerHTML = `<div class="frac-pair">${item.data.visuals.join('')}</div>`;
    } else {
      el.visual.hidden = true;
      el.visual.replaceChildren();
    }
    scratchpad.updateForQuestion(item);
    el.subtractHint.classList.toggle('hidden', !/subtract|−|borrowing/i.test(`${item.skill} ${item.prompt}`));
  }

  function startSession(topic) {
    session.topic = topic || session.topic;
    session.questions = makeSession(session.topic);
    session.index = 0;
    session.results = [];
    show('practice');
    renderQuestion();
    scratchpad.clearAll();
  }

  function normalise(value) {
    return String(value).trim().replace(/\s+/g, '').replace('−', '-');
  }

  function mark(raw) {
    if (session.submitted) return;
    const item = current();
    const given = normalise(raw);
    if (!given) {
      el.feedback.textContent = 'Pop an answer in when you are ready.';
      el.feedback.className = 'feedback incorrect';
      return;
    }
    const isCorrect = given === normalise(item.answer);
    session.submitted = true;
    session.results.push(isCorrect);
    if (isCorrect) session.stars += 1;
    el.answerInput.disabled = true;
    el.submitBtn.disabled = true;
    el.nextBtn.disabled = false;
    [...el.choiceRow.querySelectorAll('button')].forEach((btn) => { btn.disabled = true; });
    el.feedback.textContent = isCorrect ? 'Good thinking. That answer is correct.' : `The answer is ${item.answer}. ${item.data.hint || ''}`;
    el.feedback.className = `feedback ${isCorrect ? 'correct' : 'incorrect'}`;
    if (window.LearningShell) window.LearningShell.setProgress(`⭐ ${session.stars}`);
  }

  function goNext() {
    if (!session.submitted) return;
    if (session.index + 1 >= session.questions.length) {
      const correct = session.results.filter(Boolean).length;
      el.summaryScore.textContent = `${correct} out of ${session.questions.length} correct`;
      el.summaryNote.textContent = correct === session.questions.length ? 'Brilliant Year 3 work!' : 'Try the scratchpad on the tricky ones next time.';
      if (window.PetRewards) window.PetRewards.awardRound('smart-blocks', 'Smart Blocks round');
      show('summary');
      return;
    }
    session.index += 1;
    renderQuestion();
    scratchpad.clearAll();
  }

  const scratchpad = {
    init() {
      el.drawerToggle.addEventListener('click', () => {
        const open = !el.body.classList.contains('drawer-open');
        el.body.classList.toggle('drawer-open', open);
        el.drawerToggle.setAttribute('aria-expanded', String(open));
        el.drawerToggleText.textContent = open ? 'Close Smart Blocks Scratchpad' : 'Open Smart Blocks Scratchpad';
        if (open) requestAnimationFrame(() => { this.resizeNumberLine(); this.drawNumberLine(); this.updateForQuestion(current()); });
      });
      el.toolTabs.forEach((tab) => tab.addEventListener('click', () => this.setTool(tab.dataset.tool)));
      el.spawnBtns.forEach((btn) => btn.addEventListener('click', () => {
        const count = Number(btn.dataset.count) || 1;
        for (let i = 0; i < count; i++) setTimeout(() => this.spawn(btn.dataset.type), i * 40);
      }));
      el.resultBoxBtn.addEventListener('click', () => this.generateResultBox());
      el.clearWorking.addEventListener('click', () => this.clearAll());
      el.lineControls.addEventListener('click', (event) => {
        const btn = event.target.closest('button[data-jump]');
        if (!btn) return;
        scratch.line = Math.max(0, Math.min(1000, scratch.line + Number(btn.dataset.jump)));
        this.drawNumberLine();
      });
      el.lineReset.addEventListener('click', () => { scratch.line = 0; this.drawNumberLine(); });
      window.addEventListener('resize', () => { this.resizeNumberLine(); this.drawNumberLine(); });
      this.generateResultBox();
      this.resizeNumberLine();
      this.drawNumberLine();
    },
    setTool(tool) {
      el.toolTabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.tool === tool));
      el.scratchTools.forEach((pane) => pane.classList.toggle('active', pane.id === `${tool}-tool`));
      if (tool === 'number-line') requestAnimationFrame(() => { this.resizeNumberLine(); this.drawNumberLine(); });
    },
    clearAll() {
      el.workspace.innerHTML = '';
      scratch.spawn = { hundred: 0, rod: 0, dot: 0 };
      scratch.line = 0;
      this.generateResultBox();
      this.drawNumberLine();
      this.updateForQuestion(current());
    },
    updateForQuestion(item) {
      if (!item) return;
      const map = { blocks: 'blocks', number_line: 'number-line', 'number-line': 'number-line', bar_model: 'bar-model', 'bar-model': 'bar-model', fractions: 'fractions' };
      this.setTool(map[item.support[0]] || 'blocks');
      el.barWhole.textContent = item.data.whole ?? 'whole';
      el.barPartA.textContent = item.data.partA ?? 'part';
      el.barPartB.textContent = item.data.partB ?? 'part';
      el.barHint.textContent = item.data.hint || 'Use the bars to see the whole and the missing part.';
      el.fractionScratch.innerHTML = item.data.visuals ? item.data.visuals.join('') : fractionVisual(1, 4, 'bar') + fractionVisual(1, 2, 'circle');
    },
    spawn(type, x = null, y = null) {
      const node = document.createElement('div');
      node.className = `manipulative ${type}`;
      if (type === 'hundred') node.textContent = '100';
      if (x === null || y === null) {
        const pad = 12;
        if (type === 'hundred') {
          x = pad + (scratch.spawn.hundred % 4) * 80;
          y = pad + Math.floor(scratch.spawn.hundred / 4) * 80;
          scratch.spawn.hundred += 1;
        } else if (type === 'rod') {
          x = pad + (scratch.spawn.rod % 6) * 42;
          y = pad + 90 + Math.floor(scratch.spawn.rod / 6) * 156;
          scratch.spawn.rod += 1;
        } else {
          x = pad + (scratch.spawn.dot % 8) * 40;
          y = pad + 90 + Math.floor(scratch.spawn.dot / 8) * 40;
          scratch.spawn.dot += 1;
        }
      }
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      this.bind(node);
      el.workspace.append(node);
      this.updateZoneCounters();
    },
    bind(node) {
      node.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 && event.pointerType === 'mouse') return;
        event.preventDefault();
        scratch.dx = event.clientX;
        scratch.dy = event.clientY;
        scratch.hold = setTimeout(() => {
          node.classList.toggle('removed');
          this.updateZoneCounters();
          scratch.hold = null;
        }, 450);
        scratch.dragged = node;
        scratch.z += 1;
        node.style.zIndex = String(scratch.z);
        node.classList.add('dragging');
        node.setPointerCapture(event.pointerId);
        const rect = node.getBoundingClientRect();
        scratch.ox = event.clientX - rect.left;
        scratch.oy = event.clientY - rect.top;
      });
      node.addEventListener('pointermove', (event) => {
        if (scratch.hold && Math.hypot(event.clientX - scratch.dx, event.clientY - scratch.dy) > 8) {
          clearTimeout(scratch.hold);
          scratch.hold = null;
        }
        if (scratch.dragged !== node) return;
        const box = el.workspace.getBoundingClientRect();
        const nx = Math.max(0, Math.min(event.clientX - box.left - scratch.ox, box.width - node.offsetWidth));
        const ny = Math.max(0, Math.min(event.clientY - box.top - scratch.oy, box.height - node.offsetHeight - 72));
        node.style.left = `${nx}px`;
        node.style.top = `${ny}px`;
        this.updateZoneCounters();
      });
      const release = (event) => {
        if (scratch.hold) { clearTimeout(scratch.hold); scratch.hold = null; }
        if (scratch.dragged !== node) return;
        scratch.dragged = null;
        node.classList.remove('dragging');
        node.releasePointerCapture(event.pointerId);
        this.updateZoneCounters();
      };
      node.addEventListener('pointerup', release);
      node.addEventListener('pointercancel', release);
    },
    generateResultBox() {
      el.workspace.querySelectorAll('.zone').forEach((zone) => zone.remove());
      const box = document.createElement('div');
      box.className = 'zone result-box';
      box.innerHTML = '<div><div>Result</div><div class="zone-count">0</div></div>';
      el.workspace.append(box);
      this.updateZoneCounters();
    },
    updateZoneCounters() {
      const box = el.workspace.querySelector('.result-box');
      if (!box) return;
      const boxRect = box.getBoundingClientRect();
      let total = 0;
      el.workspace.querySelectorAll('.manipulative:not(.removed)').forEach((item) => {
        const rect = item.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        if (cx >= boxRect.left && cx <= boxRect.right && cy >= boxRect.top && cy <= boxRect.bottom) {
          total += item.classList.contains('hundred') ? 100 : item.classList.contains('rod') ? 10 : 1;
        }
      });
      box.querySelector('.zone-count').textContent = String(total);
    },
    resizeNumberLine() {
      const canvas = el.numberLineCanvas;
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * ratio));
      canvas.height = Math.max(1, Math.floor(rect.height * ratio));
      canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    drawNumberLine() {
      const canvas = el.numberLineCanvas;
      const ctx = canvas.getContext('2d');
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      ctx.clearRect(0, 0, rect.width, rect.height);
      const y = rect.height * 0.42;
      const startX = 24;
      const endX = rect.width - 24;
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#3f7fd6';
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
      ctx.stroke();
      ctx.fillStyle = '#253443';
      ctx.font = '700 16px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      for (let i = 0; i <= 10; i++) {
        const x = startX + ((endX - startX) / 10) * i;
        ctx.beginPath();
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x, y + 10);
        ctx.strokeStyle = '#253443';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillText(String(i * 100), x, y + 28);
      }
      const markerX = startX + (scratch.line / 1000) * (endX - startX);
      ctx.fillStyle = '#ee785f';
      ctx.beginPath();
      ctx.arc(markerX, y - 32, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 15px Fredoka, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(scratch.line), markerX, y - 32);
      ctx.textBaseline = 'alphabetic';
    },
  };

  document.querySelectorAll('.topic-btn').forEach((btn) => {
    btn.addEventListener('click', () => startSession(btn.dataset.topic));
  });
  el.form.addEventListener('submit', (event) => {
    event.preventDefault();
    mark(el.answerInput.value);
  });
  el.nextBtn.addEventListener('click', goNext);
  el.restartBtn.addEventListener('click', () => startSession(session.topic));
  el.playAgainBtn.addEventListener('click', () => show('picker'));

  if (window.LearningShell) {
    window.LearningShell.init({
      title: 'Smart Blocks',
      homeUrl: '../../index.html',
      progress: '⭐ 0',
      onPicker: () => show('picker'),
    });
  }

  scratchpad.init();
  show('picker');
});
