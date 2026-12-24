(function () {
    'use strict';

    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    const canSpeak = Boolean(synth && typeof SpeechSynthesisUtterance === 'function');

    function $(id) {
        return document.getElementById(id);
    }

    function slideText(slide) {
        if (!slide) return '';
        return (slide.innerText || '').replace(/\s+/g, ' ').trim();
    }

    function pickVoice() {
        if (!canSpeak) return null;
        const voices = synth.getVoices() || [];
        return voices.find((voice) => voice.lang === 'en-GB')
            || voices.find((voice) => String(voice.lang || '').startsWith('en'))
            || null;
    }

    function createReader(statusEl) {
        let speaking = false;
        let paused = false;

        function setStatus(text) {
            if (statusEl) statusEl.textContent = text;
        }

        function stop() {
            if (!canSpeak) return;
            synth.cancel();
            speaking = false;
            paused = false;
            setStatus('Read aloud is ready.');
        }

        function play(text) {
            if (!canSpeak) {
                setStatus('This device cannot read aloud. You can still read the cards.');
                return;
            }
            if (!text) return;
            if (paused) {
                synth.resume();
                paused = false;
                speaking = true;
                setStatus('Reading aloud…');
                return;
            }
            synth.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-GB';
            utterance.rate = 0.82;
            utterance.pitch = 1;
            const voice = pickVoice();
            if (voice) utterance.voice = voice;
            utterance.onend = () => {
                speaking = false;
                paused = false;
                setStatus('Finished reading this card.');
            };
            utterance.onerror = () => {
                speaking = false;
                paused = false;
                setStatus('Read aloud stopped. You can try again.');
            };
            speaking = true;
            paused = false;
            setStatus('Reading aloud…');
            synth.speak(utterance);
        }

        function pause() {
            if (!canSpeak || !speaking || paused) return;
            synth.pause();
            paused = true;
            setStatus('Paused. Tap Play to keep going.');
        }

        return { play, pause, stop, canSpeak };
    }

    function initShelf() {
        if (window.LearningShell) {
            window.LearningShell.init({
                title: 'Facts Portal',
                homeUrl: '../index.html',
                progress: '7 stories'
            });
        }
    }

    function initStory() {
        const slides = [...document.querySelectorAll('.slide')];
        const track = $('track');
        const counter = $('card-number');
        const previous = $('previous');
        const next = $('next');
        const quizPanel = $('quiz-panel');
        const storyPanel = $('story-panel');
        const quizDataEl = $('quiz-data');
        const starsKey = document.body.dataset.starsKey || 'facts-portal-stars';
        const homeUrl = document.body.dataset.homeUrl || '../index.html';
        const title = document.body.dataset.storyTitle || 'Story';
        let current = 0;
        let quizIndex = 0;
        let quizScore = 0;
        let answered = false;
        const questions = quizDataEl ? JSON.parse(quizDataEl.textContent) : [];

        const reader = createReader($('tts-status'));
        if (!reader.canSpeak && $('tts-status')) {
            $('tts-status').textContent = 'This device cannot read aloud. You can still read the cards.';
        }

        function savedStars() {
            try {
                return localStorage.getItem(starsKey) || '0';
            } catch (err) {
                return '0';
            }
        }

        function setStars(value) {
            try {
                localStorage.setItem(starsKey, String(value));
            } catch (err) { /* ignore quota */ }
            if (window.LearningShell) window.LearningShell.setProgress(`⭐ ${value}`);
        }

        function showStory() {
            if (storyPanel) storyPanel.hidden = false;
            if (quizPanel) quizPanel.hidden = true;
            if (window.LearningShell) {
                window.LearningShell.setPlaying(true);
                window.LearningShell.setTitle(title);
            }
        }

        function showQuiz() {
            reader.stop();
            if (storyPanel) storyPanel.hidden = true;
            if (quizPanel) quizPanel.hidden = false;
            quizIndex = 0;
            quizScore = 0;
            if (window.PetRewards) {
                window.PetRewards.awardRound('facts-portal', 'Facts story');
            }
            renderQuestion();
            if (window.LearningShell) window.LearningShell.setTitle('Story quiz');
        }

        function show(index) {
            current = Math.max(0, Math.min(index, slides.length - 1));
            slides.forEach((slide, i) => {
                slide.hidden = i !== current;
            });
            [...track.children].forEach((dot, i) => {
                dot.classList.toggle('done', i < current);
                if (i === current) dot.setAttribute('aria-current', 'step');
                else dot.removeAttribute('aria-current');
            });
            if (counter) counter.textContent = `Card ${current + 1} of ${slides.length}`;
            if (previous) previous.disabled = current === 0;
            if (next) next.textContent = current === slides.length - 1 ? 'Quiz →' : 'Next →';
            reader.stop();
            window.scrollTo(0, 0);
        }

        function renderQuestion() {
            const question = questions[quizIndex];
            answered = false;
            $('quiz-progress').textContent = `Question ${quizIndex + 1} of ${questions.length}`;
            $('quiz-kind').textContent = question.kind;
            $('quiz-prompt').textContent = question.prompt;
            $('quiz-feedback').textContent = '';
            $('quiz-next').hidden = true;
            const list = $('quiz-choices');
            list.innerHTML = '';
            question.choices.forEach((choice) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'choice-btn';
                button.textContent = choice;
                button.addEventListener('click', () => choose(choice, button));
                list.appendChild(button);
            });
        }

        function choose(choice, button) {
            if (answered) return;
            const question = questions[quizIndex];
            const correct = choice === question.answer;
            answered = true;
            [...$('quiz-choices').children].forEach((node) => {
                node.disabled = true;
                if (node.textContent === question.answer) node.dataset.state = 'correct';
            });
            if (correct) {
                quizScore += 1;
                button.dataset.state = 'correct';
                $('quiz-feedback').textContent = question.praise || 'Yes! You found it. ⭐';
            } else {
                button.dataset.state = 'wrong';
                $('quiz-feedback').textContent = question.hint || `Good try. The answer is ${question.answer}.`;
            }
            $('quiz-next').hidden = false;
            $('quiz-next').textContent = quizIndex === questions.length - 1 ? 'See stars →' : 'Next question →';
        }

        function finishQuiz() {
            const stars = quizScore === questions.length ? 3 : quizScore >= Math.ceil(questions.length / 2) ? 2 : 1;
            setStars(Math.max(Number(savedStars()), stars));
            if (window.PetRewards) {
                window.PetRewards.awardRound('facts-portal', 'Facts quiz');
            }
            $('quiz-kind').textContent = 'Quiz complete';
            $('quiz-prompt').textContent = `You got ${quizScore} out of ${questions.length}.`;
            $('quiz-choices').innerHTML = '';
            $('quiz-feedback').textContent = stars === 3
                ? 'Brilliant reading! Three stars for you. ⭐⭐⭐'
                : 'Well done for trying every question. Have another go whenever you like.';
            $('quiz-next').hidden = false;
            $('quiz-next').textContent = 'Read the story again';
            quizIndex = questions.length;
        }

        slides.forEach((_, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'dot';
            button.textContent = String(index + 1);
            button.setAttribute('aria-label', `Go to card ${index + 1}`);
            button.addEventListener('click', () => show(index));
            track.appendChild(button);
        });

        previous.addEventListener('click', () => show(current - 1));
        next.addEventListener('click', () => {
            if (current === slides.length - 1) showQuiz();
            else show(current + 1);
        });

        $('tts-play').addEventListener('click', () => {
            const quizVisible = quizPanel && !quizPanel.hidden;
            const text = quizVisible
                ? `${$('quiz-prompt').textContent} ${$('quiz-feedback').textContent}`
                : slideText(slides[current]);
            reader.play(text);
        });
        $('tts-pause').addEventListener('click', () => reader.pause());
        $('tts-stop').addEventListener('click', () => reader.stop());

        $('quiz-next').addEventListener('click', () => {
            if (quizIndex >= questions.length) {
                showStory();
                show(0);
                return;
            }
            quizIndex += 1;
            if (quizIndex >= questions.length) finishQuiz();
            else renderQuestion();
        });

        const memoryButtons = [...document.querySelectorAll('[data-memory], [data-favourite]')];
        const memoryMessage = $('memory-message');
        const memoryKey = document.body.dataset.memoryKey;
        if (memoryButtons.length && memoryKey) {
            let selected = [];
            try {
                const raw = localStorage.getItem(memoryKey);
                selected = raw ? JSON.parse(raw) : [];
                if (!Array.isArray(selected)) selected = raw ? [raw] : [];
            } catch (err) {
                selected = [];
            }
            const multi = memoryButtons[0].hasAttribute('data-memory');
            function renderMemory() {
                memoryButtons.forEach((button) => {
                    const id = button.dataset.memory || button.dataset.favourite;
                    button.setAttribute('aria-pressed', String(selected.includes(id)));
                });
                if (memoryMessage) {
                    memoryMessage.textContent = selected.length
                        ? 'Your memory is saved on this device. ⭐'
                        : 'Tap a memory to keep it on this device.';
                }
            }
            memoryButtons.forEach((button) => {
                button.addEventListener('click', () => {
                    const id = button.dataset.memory || button.dataset.favourite;
                    if (multi) {
                        selected = selected.includes(id)
                            ? selected.filter((item) => item !== id)
                            : [...selected, id];
                    } else {
                        selected = [id];
                    }
                    try {
                        localStorage.setItem(memoryKey, JSON.stringify(selected));
                    } catch (err) { /* ignore */ }
                    renderMemory();
                });
            });
            renderMemory();
        }

        if (window.LearningShell) {
            window.LearningShell.init({
                title,
                homeUrl,
                progress: `⭐ ${savedStars()}`,
                playing: true,
                onPicker: () => {
                    if (quizPanel && !quizPanel.hidden) {
                        showStory();
                        show(slides.length - 1);
                        return;
                    }
                    window.location.href = homeUrl;
                }
            });
        }

        showStory();
        show(0);
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (document.body.dataset.page === 'shelf') initShelf();
        if (document.body.dataset.page === 'story') initStory();
    });
})();
