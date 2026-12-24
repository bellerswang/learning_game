(() => {
    'use strict';

    const PLANETS = [
        { name: 'Mercury', color: '#A5A5A5', dist: 22, description: 'Mercury is the smallest planet and the closest to the Sun. It is very hot during the day and freezing at night.', fact: 'A year on Mercury is only 88 days long.' },
        { name: 'Venus', color: '#E3BB76', dist: 25, description: 'Venus is the hottest planet. Thick yellow clouds trap heat like a blanket.', fact: 'Venus spins in the opposite direction to most other planets.' },
        { name: 'Earth', color: '#2271B3', dist: 28, description: 'Earth is our home. It is the only planet we know that has life and lots of blue water.', fact: 'Earth is the only planet not named after a god.' },
        { name: 'Mars', color: '#E27B58', dist: 31, description: 'Mars is called the Red Planet because of its rusty soil. It has the biggest volcano we know.', fact: 'Mars has two tiny moons called Phobos and Deimos.' },
        { name: 'Jupiter', color: '#D39C7E', dist: 34, description: 'Jupiter is the biggest planet. It is a gas giant with a famous Great Red Spot storm.', fact: 'You could fit more than 1,300 Earths inside Jupiter.' },
        { name: 'Saturn', color: '#C5AB6E', dist: 37, description: 'Saturn is famous for its beautiful rings made of ice and rock.', fact: 'Saturn is so light for its size that it would float in a giant bath.' },
        { name: 'Uranus', color: '#7ec8c8', dist: 40, description: 'Uranus is an ice giant. It is a light blue colour and spins on its side.', fact: 'Uranus was the first planet discovered using a telescope.' },
        { name: 'Neptune', color: '#3E54E8', dist: 42, description: 'Neptune is the farthest planet from the Sun. It is dark, cold, and has the strongest winds.', fact: 'A year on Neptune lasts about 165 Earth years.' }
    ];

    const QUIZ = [
        { q: 'Which planet is closest to the Sun?', a: 'Mercury', choices: ['Mercury', 'Venus', 'Earth'] },
        { q: 'Which planet is known as the Red Planet?', a: 'Mars', choices: ['Mars', 'Jupiter', 'Saturn'] },
        { q: 'Which planet has the most famous rings?', a: 'Saturn', choices: ['Saturn', 'Uranus', 'Neptune'] },
        { q: 'Which planet is our home?', a: 'Earth', choices: ['Earth', 'Mars', 'Venus'] },
        { q: 'Which is the biggest planet?', a: 'Jupiter', choices: ['Jupiter', 'Saturn', 'Neptune'] },
        { q: 'Which planet is farthest from the Sun?', a: 'Neptune', choices: ['Neptune', 'Uranus', 'Saturn'] }
    ];

    const $ = (id) => document.getElementById(id);
    const visited = new Set();
    let spinning = true;
    let quizIndex = 0;
    let quizScore = 0;
    let quizLocked = false;
    let current = null;
    let screen = 'hub';

    function speak(text) {
        if (!('speechSynthesis' in window) || !text) return;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-GB';
        utter.rate = 0.85;
        window.speechSynthesis.speak(utter);
    }

    function setScreen(next) {
        screen = next;
        for (const id of ['hub', 'explore', 'detail', 'quiz']) $(id).hidden = id !== next;
        if (window.LearningShell) {
            window.LearningShell.setPlaying(next !== 'hub');
            window.LearningShell.setTitle(next === 'quiz' ? 'Planet Quiz' : 'Solar System');
            window.LearningShell.setProgress(`${visited.size} / 8`);
        }
        window.scrollTo(0, 0);
    }

    function renderSky() {
        const box = $('orbits');
        box.replaceChildren();
        PLANETS.forEach((planet, index) => {
            const orbit = document.createElement('div');
            orbit.className = 'orbit';
            const size = Math.min(planet.dist * 2, 92);
            orbit.style.width = `${size}%`;
            orbit.style.height = `${size}%`;
            orbit.style.animationDuration = `${16 + index * 3}s`;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'planet';
            btn.style.background = planet.color;
            btn.setAttribute('aria-label', planet.name);
            btn.dataset.planet = planet.name;
            const angle = (index / PLANETS.length) * Math.PI * 2 - Math.PI / 2;
            btn.style.left = `${50 + Math.cos(angle) * 50}%`;
            btn.style.top = `${50 + Math.sin(angle) * 50}%`;
            btn.style.margin = '0';
            btn.style.transform = 'translate(-50%, -50%)';
            btn.addEventListener('click', () => openPlanet(planet));
            orbit.appendChild(btn);
            box.appendChild(orbit);
        });
        renderPassport();
    }

    function renderPassport() {
        $('passport').replaceChildren(...PLANETS.map((planet) => {
            const mark = document.createElement('button');
            mark.type = 'button';
            mark.className = 'passport-btn';
            mark.style.background = planet.color;
            mark.textContent = planet.name;
            mark.dataset.planet = planet.name;
            if (visited.has(planet.name)) mark.classList.add('seen');
            mark.addEventListener('click', () => openPlanet(planet));
            return mark;
        }));
        if (window.LearningShell) window.LearningShell.setProgress(`${visited.size} / 8`);
    }

    function openPlanet(planet) {
        current = planet;
        visited.add(planet.name);
        $('detail-orb').style.background = planet.color;
        $('detail-name').textContent = planet.name;
        $('detail-desc').textContent = planet.description;
        $('detail-fact').textContent = planet.fact;
        setScreen('detail');
        speak(`${planet.name}. ${planet.description}`);
        renderPassport();
    }

    function startQuiz() {
        quizIndex = 0;
        quizScore = 0;
        setScreen('quiz');
        renderQuiz();
    }

    function renderQuiz() {
        quizLocked = false;
        const item = QUIZ[quizIndex];
        $('quiz-progress').textContent = `Question ${quizIndex + 1} of ${QUIZ.length}`;
        $('quiz-question').textContent = item.q;
        $('quiz-feedback').textContent = '';
        $('quiz-next').hidden = true;
        $('quiz-choices').replaceChildren(...item.choices.map((choice) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-choice';
            btn.textContent = choice;
            btn.addEventListener('click', () => answerQuiz(choice, btn, item));
            return btn;
        }));
        if (window.LearningShell) window.LearningShell.setProgress(`${quizIndex + 1}/${QUIZ.length}`);
    }

    function answerQuiz(choice, btn, item) {
        if (quizLocked) return;
        quizLocked = true;
        const ok = choice === item.a;
        btn.classList.add(ok ? 'correct' : 'wrong');
        if (ok) quizScore += 1;
        $('quiz-feedback').textContent = ok ? 'Yes! Well done.' : `The answer is ${item.a}.`;
        $('quiz-next').hidden = false;
        $('quiz-next').textContent = quizIndex === QUIZ.length - 1 ? 'See score →' : 'Next →';
    }

    function nextQuiz() {
        if (quizIndex >= QUIZ.length - 1) {
            $('quiz-question').textContent = `You scored ${quizScore} / ${QUIZ.length}`;
            $('quiz-choices').replaceChildren();
            $('quiz-feedback').textContent = 'Great exploring!';
            $('quiz-next').hidden = true;
            return;
        }
        quizIndex += 1;
        renderQuiz();
    }

    function goPicker() {
        if (screen === 'detail') {
            setScreen('explore');
            return;
        }
        setScreen('hub');
    }

    $('open-explore').addEventListener('click', () => setScreen('explore'));
    $('open-quiz').addEventListener('click', startQuiz);
    $('toggle-spin').addEventListener('click', () => {
        spinning = !spinning;
        $('sky').classList.toggle('is-still', !spinning);
        $('toggle-spin').textContent = spinning ? 'Pause planets' : 'Start planets';
    });
    $('sun').addEventListener('click', () => speak('The Sun is a giant star that keeps us warm.'));
    $('detail-speak').addEventListener('click', () => current && speak(`${current.name}. ${current.description}. ${current.fact}`));
    $('detail-back').addEventListener('click', () => setScreen('explore'));
    $('quiz-next').addEventListener('click', nextQuiz);

    renderSky();
    if (window.LearningShell) {
        window.LearningShell.init({
            title: 'Solar System',
            homeUrl: '../../index.html',
            progress: '0 / 8',
            onPicker: goPicker
        });
    }
    setScreen('hub');
})();
