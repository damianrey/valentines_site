// Livro em páginas: divide os capítulos do index.html em folhas que viram em 3D.
// Roda por último (depois do app.js e do brincadeiras.js). Se algo falhar aqui,
// o site continua funcionando como uma página comum, de rolar.
(() => {
    'use strict';

    // Divide "total" itens em páginas de até "max", equilibradas: 29 de 4 em 4 vira
    // 4,4,4,4,4,3,3,3 em vez de terminar com uma foto sozinha
    function distribuir(total, max) {
        const pages = Math.ceil(total / max);
        return Array.from({ length: pages }, (_, i) => Math.floor(total / pages) + (i < total % pages ? 1 : 0));
    }

    // Exposto só para os testes em node
    if (typeof module !== 'undefined') {
        module.exports = { distribuir };
        return;
    }

    if (!window.LIVRO) return;
    const { safeRun, reduceMotion } = window.LIVRO;

    const PHOTOS_PER_PAGE = 4;
    const TURN_MS = 950;
    const FADE_MS = 250;

    const $ = (selector) => document.querySelector(selector);
    const book = $('#livro');
    const root = document.documentElement;
    const pages = [];
    let current = 0;
    let turn = null; // virada em andamento

    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    // ---------- Montagem das páginas ----------

    // Cada página: { nodes, title, locked?, hint?, keep? }
    function planPages() {
        const plan = [];
        const letter = $('#cap-carta');

        plan.push({
            nodes: [$('#banner'), $('#nossa-musica'), $('#t-comeco').closest('section')],
            title: $('#t-comeco').textContent,
            keep: !$('#nossa-musica').hidden // o player não pode ser desmontado, senão a música para
        });
        plan.push({ nodes: [$('#cap-tempo')], title: $('#t-tempo').textContent });

        const terms = $('#termos');
        if (!terms.hidden) {
            plan.push({
                nodes: [terms],
                title: terms.querySelector('h2').textContent,
                locked: () => Boolean(terms.querySelector('.termos-aceito')),
                hint: 'Primeiro, o contrato 👀'
            });
        }

        plan.push(...splitChapter($('#cap-marcos'), $('#marcos'), 1));
        plan.push(...splitChapter($('#cap-album'), $('#mosaico'), PHOTOS_PER_PAGE));

        if (!$('#cap-motivos').hidden) plan.push({ nodes: [$('#cap-motivos')], title: $('#t-motivos').textContent });

        const question = $('#pergunta');
        if (!question.hidden) {
            plan.push({
                nodes: [question],
                title: question.querySelector('h2').textContent,
                locked: () => letter.hidden,
                hint: 'Primeiro, responde a pergunta 👀'
            });
        }
        plan.push({ nodes: [letter], title: $('#t-carta').textContent });
        plan.push({ nodes: [$('#surpresa-btn'), $('#surpresa'), $('.fim')], title: 'Fim' });
        return plan;
    }

    // Reparte os itens de um capítulo comprido: a 1ª página fica com o título, as outras são continuação
    function splitChapter(section, list, max) {
        if (section.hidden) return [];
        const title = section.querySelector('h2').textContent;
        const items = [...list.children];
        let start = 0;
        return distribuir(items.length, max).map((size, i) => {
            const group = items.slice(start, start + size);
            start += size;
            if (i === 0) return { nodes: [section], title };

            const more = el('section', 'continuacao');
            more.setAttribute('aria-label', title);
            const container = el(list.tagName, list.className);
            container.append(...group);
            more.append(el('p', 'capitulo-num', title), container);
            return { nodes: [more], title };
        });
    }

    function buildPage({ nodes, title, locked, hint, keep }) {
        const leaf = el('div', 'pagina');
        leaf.setAttribute('role', 'group');
        const front = el('div', 'pagina-frente');
        const content = el('div', 'pagina-conteudo');
        content.tabIndex = -1; // recebe o foco após a virada, para o teclado poder rolar
        const inner = el('div', 'pagina-miolo');
        const shade = el('div', 'pagina-sombra');
        content.appendChild(inner);
        front.append(content, shade);
        const back = el('div', 'pagina-verso');
        leaf.append(front, back);
        inner.append(...nodes);
        return { leaf, content, shade, back, title, locked, hint, keep };
    }

    // ---------- Rodapé: setas e número da página ----------

    const nav = el('nav', 'virar');
    nav.setAttribute('aria-label', 'Páginas do livro');
    const prevBtn = el('button', 'virar-seta', '‹');
    prevBtn.type = 'button';
    prevBtn.setAttribute('aria-label', 'Página anterior');
    const counter = el('p', 'virar-numero');
    counter.setAttribute('role', 'status');
    const nextBtn = el('button', 'virar-seta', '›');
    nextBtn.type = 'button';
    nextBtn.setAttribute('aria-label', 'Próxima página');
    const hintBox = el('p', 'virar-aviso manuscrito');
    hintBox.setAttribute('role', 'status');
    nav.append(hintBox, prevBtn, counter, nextBtn);

    // Na dúvida, a página fica destrancada: nada pode prender a leitura
    function isLocked(page) {
        try {
            return Boolean(page.locked && page.locked());
        } catch (err) {
            return false;
        }
    }

    function updateNav() {
        prevBtn.disabled = current === 0;
        nextBtn.disabled = current === pages.length - 1;
        const locked = isLocked(pages[current]);
        nextBtn.classList.toggle('trancada', locked);
        nextBtn.setAttribute('aria-label', locked ? 'Próxima página (trancada)' : 'Próxima página');
        if (!locked) hintBox.textContent = '';
    }

    function render() {
        pages.forEach((page, i) => {
            page.leaf.classList.remove('virando', 'embaixo');
            page.leaf.classList.toggle('atual', i === current);
            // Só a página atual e as vizinhas ficam montadas: as fotos carregam uma virada antes
            page.leaf.classList.toggle('longe', Math.abs(i - current) > 1 && !page.keep);
            page.leaf.inert = i !== current;
        });
        pages[current].leaf.classList.add('lida');
        updateNav();
        const label = `Página ${current + 1} de ${pages.length}: ${pages[current].title}`;
        counter.replaceChildren(el('span', 'so-leitor', label));
        const visual = el('span', '', `${current + 1} / ${pages.length}`);
        visual.setAttribute('aria-hidden', 'true');
        counter.appendChild(visual);
        const bar = $('.progresso span');
        if (bar) bar.style.transform = `scaleX(${pages.length > 1 ? current / (pages.length - 1) : 1})`;
    }

    // ---------- Virada ----------

    const TURN_FRAMES = [
        { transform: 'rotateY(0deg) skewY(0deg)' },
        { transform: 'rotateY(-55deg) skewY(-3deg)', offset: 0.4 },
        { transform: 'rotateY(-120deg) skewY(2deg)', offset: 0.7 },
        { transform: 'rotateY(-180deg) skewY(0deg)' }
    ];
    // Quem some no fim é o verso, e não a folha: opacidade na folha desligaria o 3D
    // e mostraria a frente espelhada
    const BACK_FRAMES = [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }];

    // Prepara a virada parada no começo; release() a completa ou desfaz.
    // Para a frente gira a página atual; para trás, a anterior volta a cair por cima.
    function startTurn(target) {
        finishTurn();
        if (target < 0 || target >= pages.length || target === current) return null;
        const forward = target > current;
        const barrier = forward && pages.slice(current, target).find(isLocked);
        if (barrier) {
            refuse(barrier);
            return null;
        }

        const leaf = forward ? pages[current] : pages[target];
        const under = forward ? pages[target] : pages[current];
        pages[target].leaf.classList.remove('longe');
        pages[target].content.scrollTop = 0;
        leaf.leaf.classList.add('virando');
        under.leaf.classList.add('embaixo');

        const still = reduceMotion.matches;
        const duration = still ? FADE_MS : TURN_MS;
        const timing = { duration, easing: 'ease-in-out', fill: 'both' };
        const anims = still
            ? [leaf.leaf.animate([{ opacity: 1 }, { opacity: 0 }], timing)]
            : [
                leaf.leaf.animate(TURN_FRAMES, timing),
                leaf.back.animate(BACK_FRAMES, timing),
                leaf.shade.animate([{ opacity: 0 }, { opacity: 0.6 }], timing),
                under.shade.animate([{ opacity: 0.8 }, { opacity: 0 }], timing)
            ];
        turn = { target, forward, duration, anims, width: leaf.leaf.offsetWidth, timer: null };
        moveTurn(0);
        return turn;
    }

    // Posiciona a virada (0 a 1), para a folha acompanhar o dedo
    function moveTurn(progress) {
        const p = Math.min(0.999, Math.max(0.001, progress));
        turn.anims.forEach((anim) => {
            anim.pause();
            anim.currentTime = (turn.forward ? p : 1 - p) * turn.duration;
        });
    }

    function release(commit) {
        const active = turn;
        active.commit = commit;
        const toEnd = commit === active.forward;
        const time = active.anims[0].currentTime;
        active.anims.forEach((anim) => {
            anim.playbackRate = toEnd ? 1 : -1;
            anim.play();
        });
        // Timer em vez de "onfinish": termina mesmo se o navegador pausar a animação
        active.timer = setTimeout(() => settle(commit), toEnd ? active.duration - time : time);
    }

    function settle(commit) {
        const done = turn;
        turn = null;
        clearTimeout(done.timer);
        if (commit) current = done.target;
        const hadFocus = document.activeElement;
        render();
        done.anims.forEach((anim) => anim.cancel());
        // Se o foco ficou numa página que saiu (ou numa seta desligada), leva para a página nova
        if (!hadFocus || hadFocus === document.body || hadFocus.disabled || hadFocus.closest('[inert]')) {
            pages[current].content.focus({ preventScroll: true });
        }
    }

    // Termina na hora a virada em andamento, para o próximo gesto partir da página certa
    function finishTurn() {
        if (turn) settle(Boolean(turn.commit));
    }

    function step(delta) {
        finishTurn();
        return goTo(current + delta);
    }

    function goTo(index) {
        if (!startTurn(index)) return false;
        release(true);
        return true;
    }

    // Página trancada: a folha levanta um pouquinho, volta, e aparece o motivo
    function refuse(page) {
        hintBox.textContent = page.hint || '';
        if (reduceMotion.matches || !pages[current].leaf.animate) return;
        pages[current].leaf.animate([
            { transform: 'rotateY(0deg)' },
            { transform: 'rotateY(-9deg)' },
            { transform: 'rotateY(0deg)' }
        ], { duration: 420, easing: 'ease-out' });
    }

    // ---------- Gestos e teclado ----------

    function listen() {
        prevBtn.addEventListener('click', () => step(-1));
        nextBtn.addEventListener('click', () => step(1));
        // Aceitar os termos ou responder a pergunta destranca a seta
        book.addEventListener('click', updateNav);

        document.addEventListener('keydown', (event) => {
            if (book.inert || document.querySelector('dialog[open]')) return;
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            if (event.key === 'ArrowRight') step(1);
            if (event.key === 'ArrowLeft') step(-1);
        });

        // Com a tela ampliada (pinça), o dedo passeia pela página em vez de virar
        const view = window.visualViewport;
        const zoomed = () => Boolean(view && view.scale > 1.05);
        if (view) view.addEventListener('resize', () => root.classList.toggle('ampliado', zoomed()));

        // Deslizar no celular: a folha acompanha o dedo e completa ou volta ao soltar
        let drag = null;
        book.addEventListener('pointerdown', (event) => {
            if (event.pointerType === 'mouse' || !event.isPrimary || zoomed()) return;
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, turn: null, progress: 0 };
        });
        book.addEventListener('pointermove', (event) => {
            if (!drag || event.pointerId !== drag.id) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (!drag.turn) {
                if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
                finishTurn();
                drag.turn = startTurn(current + (dx < 0 ? 1 : -1));
                if (!drag.turn) {
                    drag = null;
                    return;
                }
            }
            if (turn !== drag.turn) {
                drag = null;
                return;
            }
            drag.progress = (turn.forward ? -dx : dx) / turn.width;
            moveTurn(drag.progress);
        });
        const drop = (event) => {
            if (!drag || event.pointerId !== drag.id) return;
            const { turn: dragged, progress, time } = drag;
            drag = null;
            if (!dragged || turn !== dragged) return;
            const quick = event.timeStamp - time < 350 && progress > 0.08;
            release(event.type === 'pointerup' && (quick || progress > 0.3));
        };
        book.addEventListener('pointerup', drop);
        book.addEventListener('pointercancel', drop);
    }

    // ---------- Início ----------

    safeRun('páginas', () => {
        if (!book.animate) return; // navegador antigo: continua de rolar
        try {
            planPages().forEach((plan) => {
                const page = buildPage(plan);
                page.leaf.setAttribute('aria-label', plan.title);
                pages.push(page);
                book.appendChild(page.leaf);
            });
            book.appendChild(nav);
            root.classList.add('paginado');
            render();
            listen();
            window.LIVRO.paginas = {
                get atual() { return current; },
                get total() { return pages.length; },
                get virando() { return Boolean(turn); },
                ir: goTo,
                paginaDe: (node) => pages.findIndex((page) => page.leaf.contains(node))
            };
        } catch (err) {
            // Volta para o modo de rolar, com tudo visível
            root.classList.remove('paginado');
            nav.remove();
            pages.forEach((page) => { page.leaf.inert = false; });
            throw err;
        }
    });
})();
