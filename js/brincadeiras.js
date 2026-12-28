// Brincadeiras do livro. Usa a API window.LIVRO definida em js/app.js.
(() => {
    'use strict';

    // Sem a API (app.js falhou), o livro segue normal, sem brincadeiras
    if (!window.LIVRO) return;

    // ---------- Entrada: captcha e terminal ----------

    const { content, safeRun, reduceMotion } = window.LIVRO;
    const ENTRY_KEY = 'livro-entrada-vista';

    // Cria um elemento com classe e texto (sempre textContent, nunca innerHTML)
    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    // Acesso ao localStorage sempre protegido: se falhar, a entrada conta como não vista
    const wasSeen = () => {
        try {
            return localStorage.getItem(ENTRY_KEY) === '1';
        } catch (err) {
            return false;
        }
    };
    const markSeen = () => {
        try {
            localStorage.setItem(ENTRY_KEY, '1');
        } catch (err) { /* sem armazenamento: tudo bem */ }
    };
    const clearSeen = () => {
        try {
            localStorage.removeItem(ENTRY_KEY);
        } catch (err) { /* idem */ }
    };

    // Rever a entrada: esquece a marca e recarrega, voltando ao topo (sem restaurar a rolagem)
    const rewatch = () => {
        clearSeen();
        try { history.scrollRestoration = 'manual'; } catch (e) { /* sem suporte */ }
        window.scrollTo(0, 0);
        location.reload();
    };

    const setupEntry = () => {
        const cfg = content.brincadeiras.entrada;
        const entry = document.getElementById('entrada');
        const cover = document.getElementById('capa');
        const captchaBox = document.getElementById('entrada-captcha');
        const terminalBox = document.getElementById('entrada-terminal');
        const reviewBtn = document.getElementById('rever-entrada');
        if (!entry || !cover || !captchaBox || !terminalBox) return;
        if (!cfg.ativo) return;

        // Já viu a entrada: só oferece o botão para rever
        if (wasSeen()) {
            if (reviewBtn) {
                reviewBtn.hidden = false;
                reviewBtn.addEventListener('click', rewatch);
            }
            return;
        }

        let finished = false;
        let timer = null;
        let onKey = null;

        // Espera curta; some quando o usuário reduz movimento
        const delay = (fn, ms) => {
            window.clearTimeout(timer);
            timer = window.setTimeout(fn, reduceMotion.matches ? 0 : ms);
        };

        // Falha aberta: esconde a entrada e libera a capa, sem marcar como vista
        const bail = () => {
            finished = true;
            window.clearTimeout(timer);
            if (onKey) document.removeEventListener('keydown', onKey, true);
            entry.hidden = true;
            cover.inert = false;
        };

        // Envolve handlers e timers: qualquer erro cai em bail()
        const guard = (fn) => (...args) => {
            try {
                return fn(...args);
            } catch (err) {
                console.warn('[entrada] erro, seguindo sem a brincadeira:', err);
                bail();
            }
        };

        // Fim normal: fade curto, libera a capa, lembra e leva o foco ao envelope
        const finish = () => {
            if (finished) return;
            finished = true;
            window.clearTimeout(timer);
            if (onKey) document.removeEventListener('keydown', onKey, true);
            markSeen();
            entry.classList.add('saindo');
            const leave = guard(() => {
                entry.hidden = true;
                entry.classList.remove('saindo');
                cover.inert = false;
                if (reviewBtn) {
                    reviewBtn.hidden = false;
                    reviewBtn.addEventListener('click', rewatch);
                }
                const openBtn = document.getElementById('abrir');
                if (openBtn) openBtn.focus();
            });
            window.setTimeout(leave, reduceMotion.matches ? 0 : 350);
        };

        // ----- Terminal -----
        const startTerminal = () => {
            captchaBox.hidden = true;
            terminalBox.hidden = false;
            entry.classList.add('modo-terminal');

            const lines = cfg.terminal.map((line) => `> ${line}`);
            const fullText = lines.join('\n');

            // Texto digitado fica escondido dos leitores de tela; o status recebe tudo de uma vez
            const screen = el('pre', 'terminal-tela');
            screen.setAttribute('aria-hidden', 'true');
            const status = el('p', 'so-leitor');
            status.setAttribute('role', 'status');
            const hackBox = el('div', 'terminal-hack');
            hackBox.hidden = true;
            terminalBox.append(screen, hackBox, status);
            window.setTimeout(guard(() => {
                status.textContent = [...cfg.terminal, cfg.hackeada, cfg.hackeadaSub].join('. ');
            }), 60);

            let typing = true;

            // Depois das linhas: título, subtítulo e botão Continuar
            const showHack = guard(() => {
                typing = false;
                screen.textContent = fullText;
                const title = el('h2', 'terminal-hackeada', cfg.hackeada);
                const sub = el('p', 'terminal-sub', cfg.hackeadaSub);
                const go = el('button', 'terminal-continuar', 'Continuar');
                go.type = 'button';
                go.addEventListener('click', guard(finish));
                hackBox.append(title, sub, go);
                hackBox.hidden = false;
                go.focus();
            });

            // Completa tudo na hora (toque ou tecla)
            const skip = guard(() => {
                if (!typing) return;
                window.clearTimeout(timer);
                showHack();
            });
            terminalBox.addEventListener('click', skip);
            onKey = (event) => {
                if (!typing) return;
                // Atalhos do navegador e Tab seguem normais
                if (event.ctrlKey || event.metaKey || event.altKey || event.key === 'Tab') return;
                event.preventDefault();
                skip();
            };
            document.addEventListener('keydown', onKey, true);

            if (reduceMotion.matches || !fullText) {
                showHack();
                return;
            }

            // Um único laço de setTimeout encadeado, uns 8 s no total
            const step = Math.min(80, Math.max(15, 8000 / fullText.length));
            let index = 0;
            const type = guard(() => {
                if (finished || !typing) return;
                index += 1;
                screen.textContent = fullText.slice(0, index);
                if (index >= fullText.length) {
                    timer = window.setTimeout(showHack, 500);
                } else {
                    timer = window.setTimeout(type, step);
                }
            });
            timer = window.setTimeout(type, step);
        };

        // ----- Captcha -----
        const startCaptcha = () => {
            const album = content.album || [];
            const card = el('div', 'captcha-cartao');

            const row = el('div', 'captcha-linha');
            const check = el('button', 'captcha-caixa');
            check.type = 'button';
            check.setAttribute('aria-pressed', 'false');
            check.appendChild(el('span', 'captcha-quadro'));
            check.appendChild(el('span', 'captcha-rotulo', 'Não sou um robô'));
            row.appendChild(check);
            row.appendChild(el('span', 'captcha-selo', '❤ AmorCAPTCHA'));
            card.appendChild(row);

            const msg = el('p', 'captcha-msg');
            msg.setAttribute('role', 'status');
            card.appendChild(msg);

            captchaBox.appendChild(card);

            let passed = false;
            const succeed = guard(() => {
                if (passed) return;
                passed = true;
                msg.textContent = cfg.captchaSucesso;
                msg.classList.add('ok');
                delay(guard(startTerminal), 1000);
            });

            check.addEventListener('click', guard(() => {
                if (passed || check.disabled) return;
                check.setAttribute('aria-pressed', 'true');
                check.disabled = true;

                // Sem fotos no álbum: pula a grade
                if (album.length === 0) {
                    succeed();
                    return;
                }

                const panel = el('div', 'captcha-painel');
                panel.appendChild(el('p', 'captcha-titulo', cfg.captchaTitulo));
                const grid = el('div', 'captcha-grade');
                for (let i = 0; i < 9; i += 1) {
                    const tile = el('button', 'captcha-foto');
                    tile.type = 'button';
                    tile.setAttribute('aria-pressed', 'false');
                    tile.setAttribute('aria-label', `Imagem ${i + 1}`);
                    const img = el('img');
                    img.alt = '';
                    img.src = album[i % album.length].foto;
                    tile.append(img, el('span', 'captcha-marca', '✓'));
                    tile.addEventListener('click', guard(() => {
                        const on = tile.getAttribute('aria-pressed') !== 'true';
                        tile.setAttribute('aria-pressed', String(on));
                    }));
                    grid.appendChild(tile);
                }
                panel.appendChild(grid);

                const verify = el('button', 'captcha-verificar', 'Verificar');
                verify.type = 'button';
                verify.addEventListener('click', guard(() => {
                    if (passed) return;
                    const any = grid.querySelector('[aria-pressed="true"]');
                    if (!any) {
                        msg.textContent = cfg.captchaSemSelecao;
                        msg.classList.remove('ok');
                        return;
                    }
                    verify.disabled = true;
                    grid.querySelectorAll('button').forEach((b) => { b.disabled = true; });
                    succeed();
                }));
                panel.appendChild(verify);
                card.insertBefore(panel, msg);
                grid.firstChild.focus();
            }));

            captchaBox.hidden = false;
            check.focus();
        };

        // ----- Início -----
        cover.inert = true;
        entry.hidden = false;
        terminalBox.hidden = true;
        guard(startCaptcha)();
    };

    safeRun('entrada', setupEntry);

    // ---------- Botão teimoso (reutilizável) ----------

    // noBtn foge do mouse (só ponteiro real) e, a cada clique, desiste aos poucos:
    // mostra a próxima frase, encolhe, e yesBtn cresce. Depois da última frase,
    // noBtn vira o botão afirmativo. Devolve uma função que desliga tudo.
    const makeStubbornButton = (noBtn, yesBtn, phrases) => {
        const list = Array.isArray(phrases) ? phrases : [];
        const controller = new AbortController();
        const opts = { signal: controller.signal };
        const canFlee = window.matchMedia('(hover: hover) and (pointer: fine)');
        const container = noBtn.parentElement;
        const yesLabel = yesBtn.textContent;
        let clicks = 0;
        let affirmative = false;
        let floating = false;

        // Sai do fluxo (position: absolute) mantendo o lugar atual; devolve para o fluxo
        const unfloat = () => {
            noBtn.style.position = '';
            noBtn.style.left = '';
            noBtn.style.top = '';
            noBtn.style.margin = '';
            floating = false;
        };

        // Posição aleatória dentro do contêiner, sem tocar em yesBtn (até 10 tentativas);
        // se todas sobrepuserem, usa uma faixa segura (esquerda, direita, acima ou abaixo)
        const flee = () => {
            if (!container) return;
            const wasFloating = floating;
            const box = container.getBoundingClientRect();
            const scale = Math.max(0.5, 1 - 0.15 * clicks);
            const w = noBtn.offsetWidth * scale;
            const h = noBtn.offsetHeight * scale;
            if (!floating) {
                const start = noBtn.getBoundingClientRect();
                noBtn.style.position = 'absolute';
                noBtn.style.left = `${start.left - box.left}px`;
                noBtn.style.top = `${start.top - box.top}px`;
                noBtn.style.margin = '0';
                floating = true;
            }
            // yesBtn medido depois de noBtn sair do fluxo (ele se recentraliza), relativo ao contêiner
            const yr = yesBtn.getBoundingClientRect();
            const gap = 8;
            const yes = {
                l: yr.left - box.left - gap,
                r: yr.right - box.left + gap,
                t: yr.top - box.top - gap,
                b: yr.bottom - box.top + gap
            };
            const maxX = box.width - w;
            const maxY = box.height - h;
            let spot = null;
            if (maxX > 0 && maxY > 0) {
                for (let i = 0; i < 10 && !spot; i += 1) {
                    const x = Math.random() * maxX;
                    const y = Math.random() * maxY;
                    const overlaps = x < yes.r && x + w > yes.l && y < yes.b && y + h > yes.t;
                    if (!overlaps) spot = { x, y };
                }
                // Faixas seguras, no meio da altura/largura livre
                if (!spot) {
                    if (yes.l - w >= 0) spot = { x: (yes.l - w) / 2, y: maxY / 2 };
                    else if (box.width - yes.r - w >= 0) spot = { x: yes.r + (box.width - yes.r - w) / 2, y: maxY / 2 };
                    else if (yes.t - h >= 0) spot = { x: maxX / 2, y: (yes.t - h) / 2 };
                    else if (box.height - yes.b - h >= 0) spot = { x: maxX / 2, y: yes.b + (box.height - yes.b - h) / 2 };
                }
            }
            if (!spot) {
                // Sem lugar seguro: não foge, e não deixa o botão sobre o Aceito
                if (!wasFloating) unfloat();
                return;
            }
            // O transform de escala usa o centro; compensa para o botão ficar dentro
            noBtn.style.left = `${spot.x - (noBtn.offsetWidth - w) / 2}px`;
            noBtn.style.top = `${spot.y - (noBtn.offsetHeight - h) / 2}px`;
        };

        noBtn.addEventListener('pointerenter', (event) => {
            if (affirmative || event.pointerType !== 'mouse') return;
            if (!canFlee.matches || reduceMotion.matches) return;
            flee();
        }, opts);

        noBtn.addEventListener('click', () => {
            if (affirmative) {
                yesBtn.click();
                return;
            }
            if (clicks >= list.length) {
                // Rendeu-se: vira o botão afirmativo e volta para o fluxo normal
                affirmative = true;
                noBtn.textContent = yesLabel;
                noBtn.classList.add('afirmativo');
                unfloat();
                noBtn.style.transform = '';
                return;
            }
            noBtn.textContent = list[clicks];
            clicks += 1;
            noBtn.style.transform = `scale(${Math.max(0.5, 1 - 0.15 * clicks)})`;
            // Crescimento limitado para nunca estourar 375 px de largura
            yesBtn.style.transform = `scale(${Math.min(1.3, 1 + 0.1 * clicks)})`;
            // Frase maior enquanto flutua: mantém o botão dentro do contêiner
            if (floating && container) {
                const maxLeft = container.clientWidth - noBtn.offsetWidth;
                const maxTop = container.clientHeight - noBtn.offsetHeight;
                noBtn.style.left = `${Math.max(0, Math.min(parseFloat(noBtn.style.left) || 0, maxLeft))}px`;
                noBtn.style.top = `${Math.max(0, Math.min(parseFloat(noBtn.style.top) || 0, maxTop))}px`;
            }
        }, opts);

        return () => controller.abort();
    };

    // ---------- Termos de uso ----------

    const setupTerms = () => {
        const cfg = content.brincadeiras.termos;
        const section = document.getElementById('termos');
        if (!section || !cfg.ativo) return;

        // Tempo juntos; se falhar, usa um texto neutro
        let time = '';
        try {
            time = window.LIVRO.describeTime();
        } catch (err) {
            time = 'um bom tempo';
        }

        const doc = el('div', 'termos-documento');
        doc.appendChild(el('span', 'termos-selo', '❤ Selo oficial'));
        const title = el('h2', 'termos-titulo', cfg.titulo);
        title.id = 'termos-titulo';
        doc.appendChild(title);
        doc.appendChild(el('p', 'termos-intro', cfg.intro.split('{tempo}').join(time)));

        // Caixa com rolagem; tabindex para rolar pelo teclado
        const box = el('div', 'termos-caixa');
        box.tabIndex = 0;
        box.setAttribute('role', 'region');
        box.setAttribute('aria-labelledby', 'termos-titulo');
        const list = el('ol', 'termos-lista');
        cfg.clausulas.forEach((text, i) => {
            const item = el('li', 'termos-clausula');
            item.appendChild(el('strong', 'termos-num', `Cláusula ${i + 1}ª `));
            item.appendChild(document.createTextNode(text));
            list.appendChild(item);
        });
        box.appendChild(list);
        doc.appendChild(box);

        const actions = el('div', 'termos-botoes');
        const yesBtn = el('button', 'botao termos-aceito', 'Aceito');
        yesBtn.type = 'button';
        const noBtn = el('button', 'termos-recusar', 'Recusar');
        noBtn.type = 'button';
        actions.append(yesBtn, noBtn);
        doc.appendChild(actions);

        const dispose = makeStubbornButton(noBtn, yesBtn, cfg.desistencias);

        yesBtn.addEventListener('click', () => {
            dispose();
            const done = el('p', 'termos-final', cfg.aceito);
            done.setAttribute('role', 'status');
            actions.replaceWith(done);
            // Devolve o foco ao teclado depois que os botões somem
            done.tabIndex = -1;
            done.focus();
        });

        section.appendChild(doc);
        section.hidden = false;
    };

    safeRun('termos', setupTerms);

    // ---------- Você me ama? ----------

    const setupQuestion = () => {
        const cfg = content.brincadeiras.voceMeAma;
        const section = document.getElementById('pergunta');
        const letter = document.getElementById('cap-carta');
        if (!section || !letter || !cfg.ativo) return;

        const text = el('h2', 'pergunta-texto', cfg.pergunta);
        const actions = el('div', 'pergunta-botoes');
        const yesBtn = el('button', 'botao pergunta-sim', 'Sim');
        yesBtn.type = 'button';
        const noBtn = el('button', 'pergunta-nao', 'Não');
        noBtn.type = 'button';
        actions.append(yesBtn, noBtn);
        section.append(text, actions);

        const dispose = makeStubbornButton(noBtn, yesBtn, cfg.desistencias);

        yesBtn.addEventListener('click', () => {
            // Primeiro revela a carta: nada abaixo pode deixá-la escondida
            letter.hidden = false;
            try {
                dispose();
                const done = el('p', 'pergunta-final', cfg.resposta);
                done.setAttribute('role', 'status');
                actions.replaceWith(done);
                // Devolve o foco ao teclado depois que os botões somem
                done.tabIndex = -1;
                done.focus();
                const pages = window.LIVRO.paginas;
                if (pages) {
                    // Dá tempo de ler a resposta e vira a página, se ela ainda estiver nesta
                    // e não estiver no meio de uma virada
                    window.setTimeout(() => {
                        if (!pages.virando && pages.atual === pages.paginaDe(section)) pages.ir(pages.atual + 1);
                    }, 1600);
                    return;
                }
                // Os .reveal já observados aparecem ao entrar na tela
                letter.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
            } catch (err) {
                console.warn('[voceMeAma] erro, carta já liberada:', err);
            }
        });

        // Só depois de tudo montado: mostra a pergunta e esconde a carta (falha aberta)
        section.hidden = false;
        letter.hidden = true;
    };

    safeRun('voceMeAma', setupQuestion);
})();
