(() => {
    'use strict';

    const PIC = new Set([
        'rabbit','banana','umbrella','butterfly','castle','carrot','penguin','bicycle','pumpkin','jump',
        'elephant','giraffe','kite','rainbow','squirrel','lighthouse','nest','tractor','swim','climb',
        'island','mountain','ladder','feather','calendar','bridge','rocket','crown','frog','tent',
        'tunnel','volcano','telescope','anchor','cactus','waterfall','pour','yawn','float','kneel',
        'tiptoe','gallop','shiver','sprinkle','whisper','enormous','tiny','muddy','dizzy','fierce',
        'exhausted','clumsy','furious','terrified','peek','drench','gobble','shrug','wriggle','pounce'
    ]);

    const $ = (id) => document.getElementById(id);
    const searchInput = $('searchInput');
    const resultContainer = $('resultContainer');
    const noResult = $('noResult');
    const stickerGrid = $('stickerGrid');
    const micBtn = $('micBtn');
    let bank = [];
    let byWord = new Map();
    let synonyms = {};
    let current = null;
    let magicWords = [];
    try { magicWords = JSON.parse(localStorage.getItem('magicStickers') || '[]') || []; } catch (_) { magicWords = []; }

    function speak(text, lang) {
        try {
            if (!('speechSynthesis' in window) || !text) return;
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = lang;
            utter.rate = 0.88;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utter);
        } catch (_) { /* optional */ }
    }

    function similarWords(entry) {
        return (synonyms[entry.w] || []).slice(0, 3);
    }

    function renderStickers() {
        stickerGrid.replaceChildren(...magicWords.map((item) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sticker';
            btn.textContent = item.word;
            btn.addEventListener('click', () => {
                searchInput.value = item.word;
                performSearch();
            });
            return btn;
        }));
    }

    function addSticker(word) {
        if (magicWords.some((w) => w.word.toLowerCase() === word.toLowerCase())) return;
        magicWords.unshift({ word });
        if (magicWords.length > 50) magicWords.pop();
        try { localStorage.setItem('magicStickers', JSON.stringify(magicWords)); } catch (_) { /* ignore */ }
        renderStickers();
    }

    function showSuggestions(query) {
        const row = $('suggest-row');
        const hits = bank.filter((item) => item.w.startsWith(query)).slice(0, 6);
        row.hidden = hits.length === 0;
        row.replaceChildren(...hits.map((item) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'suggest-chip';
            btn.textContent = item.w;
            btn.addEventListener('click', () => {
                searchInput.value = item.w;
                performSearch();
            });
            return btn;
        }));
    }

    function displayResult(entry) {
        current = entry;
        $('displayWord').textContent = entry.w;
        $('posLine').textContent = `${entry.pos} · ${entry.topic}`;
        $('englishMeaning').textContent = entry.clue;
        $('chineseMeaning').textContent = entry.zh;
        $('exampleLine').textContent = entry.ex.replace('___', entry.w);
        const syns = similarWords(entry);
        $('synLine').textContent = syns.length ? syns.join(', ') : 'No synonym listed.';
        $('antLine').textContent = entry.ant || 'No opposite listed.';
        $('largeCharDisplay').textContent = entry.zh;
        const img = $('wordImage');
        if (PIC.has(entry.w)) {
            img.hidden = false;
            img.src = `../word_match/img/${entry.w}.jpg`;
            img.alt = entry.w;
        } else {
            img.hidden = true;
            img.removeAttribute('src');
        }
        resultContainer.hidden = false;
        noResult.hidden = true;
        if (window.LearningShell) window.LearningShell.setProgress(entry.w);
    }

    function performSearch() {
        const query = searchInput.value.trim().toLowerCase();
        if (!query) return;
        const entry = byWord.get(query);
        showSuggestions(query);
        if (!entry) {
            resultContainer.hidden = true;
            noResult.hidden = false;
            return;
        }
        displayResult(entry);
        addSticker(entry.w);
        speak(entry.w, 'en-GB');
    }

    $('search-form').addEventListener('submit', (event) => {
        event.preventDefault();
        performSearch();
    });
    searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim().toLowerCase();
        if (query.length >= 1) showSuggestions(query);
        else $('suggest-row').hidden = true;
    });
    $('speakEnglish').addEventListener('click', () => current && speak(current.w, 'en-GB'));
    $('speakChinese').addEventListener('click', () => current && speak(current.zh, 'zh-CN'));
    $('showCharBtn').addEventListener('click', () => { $('charModal').hidden = false; });
    $('char-close').addEventListener('click', () => { $('charModal').hidden = true; });
    $('charModal').addEventListener('click', (event) => {
        if (event.target === $('charModal')) $('charModal').hidden = true;
    });
    $('clearStickers').addEventListener('click', () => {
        if (!window.confirm('Clear your word collection on this device?')) return;
        magicWords = [];
        try { localStorage.setItem('magicStickers', '[]'); } catch (_) { /* ignore */ }
        renderStickers();
    });

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-GB';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.onresult = (event) => {
            searchInput.value = event.results[0][0].transcript.replace(/\.$/, '');
            performSearch();
        };
        micBtn.addEventListener('click', () => recognition.start());
    } else {
        micBtn.hidden = true;
    }

    async function boot() {
        const [bankRes, synRes] = await Promise.all([
            fetch('../word_match/word_bank.json'),
            fetch('synonyms.json')
        ]);
        const data = await bankRes.json();
        synonyms = await synRes.json();
        bank = Array.isArray(data.words) ? data.words : [];
        byWord = new Map(bank.map((item) => [item.w.toLowerCase(), item]));
        if (window.LearningShell) {
            window.LearningShell.init({
                title: 'Magic Dictionary',
                homeUrl: '../../index.html',
                progress: `${bank.length} words`
            });
        }
        renderStickers();
        const params = new URLSearchParams(location.search);
        const q = (params.get('q') || '').trim();
        if (q) {
            searchInput.value = q;
            performSearch();
        }
    }

    boot();
})();
