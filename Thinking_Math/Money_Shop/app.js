const state = {
  mode: 'convert',
  stars: 0,
  solved: false,
  answerPence: 0,
  expect: 'pounds',
  hint: '',
};

const els = {
  modeButtons: [...document.querySelectorAll('.mode-btn')],
  modeLabel: document.getElementById('mode-label'),
  taskTitle: document.getElementById('task-title'),
  instruction: document.getElementById('task-instruction'),
  visual: document.getElementById('visual'),
  form: document.getElementById('answer-form'),
  input: document.getElementById('answer-input'),
  feedback: document.getElementById('feedback'),
  hintBtn: document.getElementById('hint-btn'),
  nextBtn: document.getElementById('next-btn'),
};

const pick = (items) => items[Math.floor(Math.random() * items.length)];
const R = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function formatPounds(pence) {
  const pounds = Math.floor(pence / 100);
  const rest = pence % 100;
  return `£${pounds}.${String(rest).padStart(2, '0')}`;
}

function formatPence(pence) {
  return `${pence}p`;
}

function parseMoney(raw, expect) {
  const text = String(raw).trim().toLowerCase().replace(/\s+/g, '');
  if (!text) return null;
  if (text.includes('£') || (text.includes('.') && !text.endsWith('p'))) {
    const pounds = Number(text.replace('£', '').replace('p', ''));
    return Number.isFinite(pounds) ? Math.round(pounds * 100) : null;
  }
  if (text.endsWith('p')) {
    const pence = Number(text.slice(0, -1));
    return Number.isFinite(pence) ? Math.round(pence) : null;
  }
  const value = Number(text);
  if (!Number.isFinite(value)) return null;
  if (expect === 'pounds' && text.includes('.')) return Math.round(value * 100);
  if (expect === 'pounds' && value < 20 && !text.includes('.')) return Math.round(value * 100);
  return Math.round(value);
}

function setFeedback(kind, text) {
  els.feedback.className = `feedback ${kind}`;
  els.feedback.textContent = text;
}

function showVisual(rows) {
  els.visual.innerHTML = rows.map((row) => `<div class="item-row"><span>${row[0]}</span><strong>${row[1]}</strong></div>`).join('');
}

function convertQuestion() {
  const pence = pick([235, 140, 308, 75, 460, 199, 520, 85]);
  const toPounds = Math.random() < 0.5;
  state.answerPence = pence;
  state.expect = toPounds ? 'pounds' : 'pence';
  state.hint = '100p = £1. The first digits after £ are pounds, then two digits for pence.';
  els.modeLabel.textContent = '£ and p conversion';
  els.taskTitle.textContent = toPounds ? `Write ${formatPence(pence)} in pounds` : `Write ${formatPounds(pence)} in pence`;
  els.taskTitle.dataset.answer = toPounds ? formatPounds(pence) : formatPence(pence);
  els.instruction.textContent = toPounds ? 'Example: 235p = £2.35' : 'Example: £2.35 = 235p';
  showVisual([['Amount', toPounds ? formatPence(pence) : formatPounds(pence)]]);
}

function addSubQuestion() {
  const add = Math.random() < 0.5;
  const a = pick([145, 230, 175, 320, 85, 460]);
  const b = pick([80, 55, 125, 40, 210]);
  if (!add && b >= a) return addSubQuestion();
  state.answerPence = add ? a + b : a - b;
  state.expect = 'pounds';
  state.hint = add ? 'Add the pence, then the pounds. 100p makes another £1.' : 'Count up from the smaller price, or subtract pence then pounds.';
  els.modeLabel.textContent = add ? 'Adding money' : 'Subtracting money';
  els.taskTitle.textContent = add ? `${formatPounds(a)} + ${formatPence(b)} =` : `${formatPounds(a)} − ${formatPounds(b)} =`;
  els.taskTitle.dataset.answer = formatPounds(state.answerPence);
  els.instruction.textContent = 'You can answer in pounds, like £2.25.';
  showVisual([[add ? 'First amount' : 'Start', formatPounds(a)], [add ? 'Add' : 'Take away', add ? formatPence(b) : formatPounds(b)]]);
}

function basketQuestion() {
  const items = [
    ['Apple', pick([35, 45, 55])],
    ['Juice', pick([95, 120, 135])],
    ['Biscuit', pick([60, 75, 85])],
  ];
  state.answerPence = items.reduce((sum, item) => sum + item[1], 0);
  state.expect = 'pounds';
  state.hint = 'Add the prices two at a time. Change pounds to pence if that feels easier.';
  els.modeLabel.textContent = 'Basket total';
  els.taskTitle.textContent = 'How much for the whole basket?';
  els.taskTitle.dataset.answer = formatPounds(state.answerPence);
  els.instruction.textContent = 'Add every item, then write the total.';
  showVisual(items.map(([name, price]) => [name, price >= 100 ? formatPounds(price) : formatPence(price)]));
}

function changeQuestion() {
  const price = pick([235, 175, 340, 128, 460]);
  const pay = price < 200 ? 200 : price < 500 ? 500 : 1000;
  state.answerPence = pay - price;
  state.expect = 'pounds';
  state.hint = 'Change = money paid − price. Count up from the price to the amount paid.';
  els.modeLabel.textContent = 'Making change';
  els.taskTitle.textContent = `Pay ${formatPounds(pay)} for a ${formatPounds(price)} toy. How much change?`;
  els.taskTitle.dataset.answer = formatPounds(state.answerPence);
  els.instruction.textContent = 'Write the change in pounds and pence.';
  showVisual([['Price', formatPounds(price)], ['Paid', formatPounds(pay)]]);
}

function storyQuestion() {
  const start = pick([500, 1000, 800]);
  const book = pick([245, 365, 199]);
  const snack = pick([85, 120, 75]);
  state.answerPence = start - book - snack;
  state.expect = 'pounds';
  state.hint = 'Add the two spends first, then take that total away from the money at the start.';
  els.modeLabel.textContent = 'Shopping word problem';
  els.taskTitle.textContent = `Sam has ${formatPounds(start)}. He buys a book for ${formatPounds(book)} and a snack for ${formatPence(snack)}. How much is left?`;
  els.taskTitle.dataset.answer = formatPounds(state.answerPence);
  els.instruction.textContent = 'This is a shopping story. Find the money left.';
  showVisual([['Start', formatPounds(start)], ['Book', formatPounds(book)], ['Snack', formatPence(snack)]]);
}

function newRound() {
  state.solved = false;
  els.input.value = '';
  els.input.disabled = false;
  els.nextBtn.classList.add('hidden');
  if (state.mode === 'convert') convertQuestion();
  else if (state.mode === 'addsub') addSubQuestion();
  else if (state.mode === 'basket') basketQuestion();
  else if (state.mode === 'change') changeQuestion();
  else storyQuestion();
  setFeedback('neutral', 'Type pounds like £2.35 or pence like 235p.');
  if (window.LearningShell) window.LearningShell.setProgress(`⭐ ${state.stars}`);
}

function checkAnswer(event) {
  event.preventDefault();
  if (state.solved) return;
  const got = parseMoney(els.input.value, state.expect);
  if (got === null) {
    setFeedback('try', 'Try a money answer, such as £2.35 or 235p.');
    return;
  }
  if (got !== state.answerPence) {
    setFeedback('bad', `Not yet. ${state.hint}`);
    return;
  }
  state.solved = true;
  state.stars += 1;
  els.input.disabled = true;
  els.nextBtn.classList.remove('hidden');
  setFeedback('good', `Yes! The answer is ${state.expect === 'pence' ? formatPence(state.answerPence) : formatPounds(state.answerPence)}.`);
  if (window.LearningShell) window.LearningShell.setProgress(`⭐ ${state.stars}`);
  if (window.PetRewards) window.PetRewards.awardRound('money-shop', 'Money Shop round');
}

els.modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    els.modeButtons.forEach((btn) => btn.classList.remove('active'));
    button.classList.add('active');
    state.mode = button.dataset.mode;
    newRound();
  });
});

els.form.addEventListener('submit', checkAnswer);
els.hintBtn.addEventListener('click', () => setFeedback('try', state.hint));
els.nextBtn.addEventListener('click', newRound);

if (window.LearningShell) {
  window.LearningShell.init({
    title: 'Money Shop',
    homeUrl: '../../index.html',
    progress: '⭐ 0',
  });
}

newRound();
