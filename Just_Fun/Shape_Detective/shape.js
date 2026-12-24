(() => {
    'use strict';

    const SHAPES = [
        { id: 'circle', name: 'Circle', feature: 'A circle is round. It has no straight sides or corners.', color: '#f2a45e' },
        { id: 'square', name: 'Square', feature: 'A square has 4 equal sides and 4 right angles.', color: '#69bda6' },
        { id: 'triangle', name: 'Triangle', feature: 'A triangle has 3 straight sides and 3 corners.', color: '#a792e9' },
        { id: 'rectangle', name: 'Rectangle', feature: 'A rectangle has 2 long sides, 2 short sides and 4 right angles.', color: '#77a9e9' },
        { id: 'oval', name: 'Oval', feature: 'An oval is curved and longer in one direction.', color: '#e8a0c1' },
        { id: 'pentagon', name: 'Pentagon', feature: 'A pentagon has 5 straight sides and 5 corners.', color: '#f2b86d' },
        { id: 'hexagon', name: 'Hexagon', feature: 'A hexagon has 6 straight sides and 6 corners.', color: '#82c6b4' },
        { id: 'octagon', name: 'Octagon', feature: 'An octagon has 8 straight sides and 8 corners.', color: '#a69ae0' },
        { id: 'sphere', name: 'Sphere', feature: 'A sphere is a round 3D solid with no flat faces.', color: '#ed9b7d' },
        { id: 'cube', name: 'Cube', feature: 'A cube has 6 square faces and right-angled corners.', color: '#6dbdb2' },
        { id: 'cuboid', name: 'Cuboid', feature: 'A cuboid has rectangular faces. A cube is a special cuboid.', color: '#83a9e4' },
        { id: 'cone', name: 'Cone', feature: 'A cone has a circular face, a curved surface and one point.', color: '#edae75' },
        { id: 'cylinder', name: 'Cylinder', feature: 'A cylinder has 2 circular faces and a curved surface.', color: '#9baddd' },
        { id: 'pyramid', name: 'Pyramid', feature: 'A square-based pyramid has 1 square face and 4 triangular faces.', color: '#cea06e' }
    ];
    const ASSETS = {
        circle: [{ name: 'plate', src: 'assets/circle-plate.webp' }, { name: 'coin', src: 'assets/circle-coin.webp' }],
        square: [{ name: 'window', src: 'assets/square-window.webp' }, { name: 'sticky note', src: 'assets/square-sticky-note.webp' }],
        triangle: [{ name: 'warning sign', src: 'assets/triangle-warning-sign.webp' }, { name: 'sandwich', src: 'assets/triangle-sandwich.webp' }],
        rectangle: [{ name: 'door', src: 'assets/rectangle-door.webp' }, { name: 'book', src: 'assets/rectangle-book.webp' }],
        oval: [{ name: 'egg', src: 'assets/oval-egg.webp' }, { name: 'hand mirror', src: 'assets/oval-hand-mirror.webp' }],
        pentagon: [{ name: 'badge', src: 'assets/pentagon-badge.webp' }],
        hexagon: [{ name: 'honeycomb cell', src: 'assets/hexagon-honeycomb-cell.webp' }],
        octagon: [{ name: 'stop sign', src: 'assets/octagon-stop-sign.webp' }],
        sphere: [{ name: 'football', src: 'assets/sphere-football.webp' }, { name: 'orange', src: 'assets/sphere-orange.webp' }],
        cube: [{ name: 'gift box', src: 'assets/cube-gift-box.webp' }],
        cuboid: [{ name: 'cereal box', src: 'assets/cuboid-cereal-box.webp' }],
        cone: [{ name: 'traffic cone', src: 'assets/cone-traffic-cone.webp' }],
        cylinder: [{ name: 'tin can', src: 'assets/cylinder-tin-can.webp' }],
        pyramid: [{ name: 'stone pyramid', src: 'assets/pyramid-stone-pyramid.webp' }]
    };

    const GEO = {
        angles: [
            { id: 'right', name: 'Right angle 直角', feature: 'A right angle is exactly 90°, like the corner of a book.', svg: angleSVG(90) },
            { id: 'acute', name: 'Acute angle 锐角', feature: 'An acute angle is smaller than a right angle.', svg: angleSVG(40) },
            { id: 'obtuse', name: 'Obtuse angle 钝角', feature: 'An obtuse angle is larger than a right angle but smaller than a straight line.', svg: angleSVG(130) }
        ],
        lines: [
            { id: 'horizontal', name: 'Horizontal 水平', feature: 'A horizontal line goes left to right, like the horizon.', svg: lineSVG('h') },
            { id: 'vertical', name: 'Vertical 垂直', feature: 'A vertical line goes up and down, like a flagpole.', svg: lineSVG('v') }
        ],
        pairs: [
            { id: 'parallel', name: 'Parallel 平行', feature: 'Parallel lines never meet. They stay the same distance apart.', svg: pairSVG('parallel') },
            { id: 'perp', name: 'Perpendicular 垂直', feature: 'Perpendicular lines meet at a right angle.', svg: pairSVG('perp') }
        ]
    };

    const $ = (id) => document.getElementById(id);
    const byId = Object.fromEntries(SHAPES.map((shape) => [shape.id, shape]));
    let mode = 'angles';
    let deck = [];
    let step = 0;
    let firstTry = {};
    let attempts = 0;
    let locked = false;

    function shuffle(items) {
        const a = [...items];
        for (let i = a.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function angleSVG(deg) {
        const rad = (deg * Math.PI) / 180;
        const x = 60 + Math.cos(-rad) * 42;
        const y = 78 + Math.sin(-rad) * 42;
        const mark = deg === 90
            ? '<path d="M60 66 H72 V78" fill="none" stroke="#d75c47" stroke-width="3"/>'
            : `<path d="M78 78 A18 18 0 0 0 ${60 + Math.cos(-rad) * 18} ${78 + Math.sin(-rad) * 18}" fill="none" stroke="#d75c47" stroke-width="3"/>`;
        return `<svg viewBox="0 0 120 120" aria-hidden="true"><line x1="18" y1="78" x2="104" y2="78" stroke="#253443" stroke-width="5" stroke-linecap="round"/><line x1="60" y1="78" x2="${x}" y2="${y}" stroke="#3f7fd6" stroke-width="5" stroke-linecap="round"/>${mark}</svg>`;
    }

    function lineSVG(kind) {
        return kind === 'h'
            ? '<svg viewBox="0 0 120 120" aria-hidden="true"><line x1="16" y1="60" x2="104" y2="60" stroke="#3f7fd6" stroke-width="6" stroke-linecap="round"/></svg>'
            : '<svg viewBox="0 0 120 120" aria-hidden="true"><line x1="60" y1="16" x2="60" y2="104" stroke="#2e8b6e" stroke-width="6" stroke-linecap="round"/></svg>';
    }

    function pairSVG(kind) {
        return kind === 'parallel'
            ? '<svg viewBox="0 0 120 120" aria-hidden="true"><line x1="18" y1="42" x2="102" y2="42" stroke="#3f7fd6" stroke-width="6" stroke-linecap="round"/><line x1="18" y1="78" x2="102" y2="78" stroke="#3f7fd6" stroke-width="6" stroke-linecap="round"/></svg>'
            : '<svg viewBox="0 0 120 120" aria-hidden="true"><line x1="20" y1="60" x2="100" y2="60" stroke="#3f7fd6" stroke-width="6" stroke-linecap="round"/><line x1="60" y1="20" x2="60" y2="100" stroke="#d75c47" stroke-width="6" stroke-linecap="round"/><path d="M60 48 H72 V60" fill="none" stroke="#253443" stroke-width="3"/></svg>';
    }

    function shapeSVG(id) {
        const shape = byId[id];
        const common = `fill="${shape.color}" stroke="#263e56" stroke-width="4" stroke-linejoin="round"`;
        const path = {
            circle: `<circle cx="60" cy="60" r="40" ${common}/>`,
            square: `<rect x="22" y="22" width="76" height="76" rx="3" ${common}/>`,
            triangle: `<path d="M60 17 L104 96 H16 Z" ${common}/>`,
            rectangle: `<rect x="15" y="31" width="90" height="58" rx="3" ${common}/>`,
            oval: `<ellipse cx="60" cy="60" rx="44" ry="29" ${common}/>`,
            pentagon: `<path d="M60 15 L105 48 L88 101 H32 L15 48 Z" ${common}/>`,
            hexagon: `<path d="M38 17 H82 L106 60 L82 103 H38 L14 60 Z" ${common}/>`,
            octagon: `<path d="M39 14 H81 L106 39 V81 L81 106 H39 L14 81 V39 Z" ${common}/>`,
            sphere: `<circle cx="60" cy="60" r="42" ${common}/>`,
            cube: `<path d="M60 13 L101 36 V83 L60 106 L19 83 V36 Z" ${common}/><path d="M19 36 L60 59 L101 36 M60 59 V106" fill="none" stroke="#263e56" stroke-width="4"/>`,
            cuboid: `<path d="M12 39 L39 19 H105 V82 L78 103 H12 Z" ${common}/><path d="M12 39 H78 L105 19 M78 39 V103" fill="none" stroke="#263e56" stroke-width="4"/>`,
            cone: `<path d="M60 13 L101 92 Q60 113 19 92 Z" ${common}/>`,
            cylinder: `<path d="M21 33 V87 Q60 109 99 87 V33" ${common}/><ellipse cx="60" cy="33" rx="39" ry="15" fill="#c4d4fa" stroke="#263e56" stroke-width="4"/>`,
            pyramid: `<path d="M60 12 L110 88 L60 107 L10 88 Z" ${common}/>`
        }[id];
        return `<svg viewBox="0 0 120 120" aria-hidden="true">${path}</svg>`;
    }

    function speak(text) {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-GB';
        utterance.rate = 0.82;
        window.speechSynthesis.speak(utterance);
    }

    function show(screen) {
        for (const id of ['menu', 'game', 'summary']) $(id).hidden = id !== screen;
        if (window.LearningShell) {
            window.LearningShell.setPlaying(screen !== 'menu');
            window.LearningShell.setTitle(screen === 'menu' ? 'Shape Detective' : 'Shape Detective');
        }
        window.scrollTo(0, 0);
    }

    function geoPool() {
        return GEO[mode] || [];
    }

    function start(nextMode) {
        mode = nextMode;
        const geo = geoPool();
        deck = geo.length
            ? shuffle([...geo, ...geo, ...geo]).slice(0, 6)
            : shuffle([...shuffle(SHAPES.slice(0, 8)).slice(0, 4), ...shuffle(SHAPES.slice(8)).slice(0, 4)]);
        step = 0;
        firstTry = {};
        show('game');
        renderQuestion();
    }

    function optionsFor(target) {
        const geo = geoPool();
        if (geo.length) return shuffle(geo);
        const isSolid = SHAPES.indexOf(target) >= 8;
        const others = shuffle(SHAPES.filter((s) => s.id !== target.id && (SHAPES.indexOf(s) >= 8) === isSolid && !(target.id === 'rectangle' && s.id === 'square') && !(target.id === 'cuboid' && s.id === 'cube')));
        return shuffle([target, ...others.slice(0, mode === 'find' ? 1 : 2)]);
    }

    function renderQuestion() {
        locked = false;
        attempts = 0;
        const target = deck[step];
        $('step-label').textContent = `Question ${step + 1} of ${deck.length}`;
        $('progress-fill').style.width = `${(step / deck.length) * 100}%`;
        const labels = { angles: 'Angles', lines: 'Lines', pairs: 'Parallel and perpendicular', find: 'Find the shape', name: 'Match the word', world: 'Shapes around us' };
        $('mode-label').textContent = labels[mode];
        const geo = Boolean(geoPool().length);
        $('question').textContent = geo
            ? `What is this?`
            : mode === 'find' ? `Find the ${target.name.toLowerCase()}` : mode === 'name' ? 'What is this shape?' : `Which picture shows a ${target.name.toLowerCase()}?`;
        $('example').hidden = !(geo || mode === 'name');
        $('example').innerHTML = geo ? target.svg : mode === 'name' ? shapeSVG(target.id) : '';
        $('answers').className = `answers ${geo || mode !== 'find' ? 'three' : 'two'}`;
        $('answers').replaceChildren();
        for (const item of optionsFor(target)) {
            const button = document.createElement('button');
            button.className = 'answer';
            button.type = 'button';
            button.dataset.id = item.id;
            if (geo) button.textContent = item.name;
            else if (mode === 'find') {
                button.innerHTML = shapeSVG(item.id);
                button.setAttribute('aria-label', item.name);
            } else if (mode === 'world') {
                const asset = shuffle(ASSETS[item.id])[0];
                button.dataset.objectName = asset.name;
                const img = document.createElement('img');
                img.src = asset.src;
                img.alt = '';
                button.append(img);
                button.setAttribute('aria-label', `Picture of ${asset.name}`);
            } else button.textContent = item.name;
            button.addEventListener('click', () => answer(item.id, button));
            $('answers').append(button);
        }
        $('feedback').textContent = '';
        $('feedback').className = 'feedback';
        $('next').hidden = true;
        if (window.LearningShell) window.LearningShell.setProgress(`${step + 1}/${deck.length}`);
    }

    function answer(id, button) {
        if (locked) return;
        const target = deck[step];
        attempts += 1;
        if (!(step in firstTry)) firstTry[step] = id === target.id;
        if (id !== target.id) {
            button.classList.add('wrong');
            button.disabled = true;
            $('feedback').className = 'feedback try';
            $('feedback').textContent = attempts === 1 ? 'Have another look. You can do it!' : `${target.name}: ${target.feature}`;
            if (attempts >= 2) $('answers').querySelector(`[data-id="${target.id}"]`)?.classList.add('hint');
            return;
        }
        locked = true;
        button.classList.add('correct');
        for (const item of $('answers').children) item.disabled = true;
        $('feedback').className = 'feedback success';
        $('feedback').textContent = target.feature;
        $('next').textContent = step === deck.length - 1 ? 'See my results →' : 'Next →';
        $('next').hidden = false;
        speak(target.name);
    }

    function next() {
        if (!locked) return;
        step += 1;
        if (step === deck.length) finish();
        else renderQuestion();
    }

    function finish() {
        show('summary');
        $('result').textContent = `You knew ${Object.values(firstTry).filter(Boolean).length} of ${deck.length} on the first try.`;
        $('summary-list').replaceChildren(...deck.map((item, index) => {
            const el = document.createElement('div');
            el.className = 'summary-item';
            el.textContent = `${item.name} ${firstTry[index] ? '✓' : '↗'}`;
            const small = document.createElement('small');
            small.textContent = firstTry[index] ? 'Great first try' : 'Let’s practise again';
            el.append(small);
            return el;
        }));
        if (window.LearningShell) window.LearningShell.setProgress('Done');
    }

    document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => start(button.dataset.mode)));
    $('speak').addEventListener('click', () => speak($('question').textContent));
    $('next').addEventListener('click', next);
    $('change-mode').addEventListener('click', () => show('menu'));
    $('again').addEventListener('click', () => start(mode));
    $('choose').addEventListener('click', () => show('menu'));

    if (window.LearningShell) {
        window.LearningShell.init({
            title: 'Shape Detective',
            homeUrl: '../../index.html',
            progress: 'Year 3',
            onPicker: () => show('menu')
        });
    }
})();
