// Roteiro automático das brincadeiras, para rodar no navegador com o site aberto (python -m http.server).
// No console da página, com o localStorage limpo e a página recém-carregada:
//     const t = await import('/testes/roteiro-navegador.js');
//     await t.rodarFluxo();     // primeira visita completa, do captcha até a carta
//     await t.rodarFalhas();    // conteúdo sabotado: nada pode travar o site
//     await t.rodarFuga();      // só no computador: o "Não" foge sem cair no "Sim"

const ENTRY_KEY = 'livro-entrada-vista';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(fn, ms = 6000) {
    const start = Date.now();
    while (Date.now() - start < ms) {
        try {
            const value = fn();
            if (value) return value;
        } catch (e) { /* ainda não */ }
        await wait(50);
    }
    return null;
}

function relatorio() {
    const passos = [];
    const check = (nome, ok, detalhe = '') => passos.push({ ok: Boolean(ok), nome, detalhe: ok ? '' : String(detalhe) });
    const fim = () => ({
        ok: passos.every((p) => p.ok),
        passou: passos.filter((p) => p.ok).length,
        falhou: passos.filter((p) => !p.ok).map((p) => `${p.nome}${p.detalhe ? ` (${p.detalhe})` : ''}`)
    });
    return { check, fim };
}

const overlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
const inside = (a, box) => a.left >= box.left - 1 && a.right <= box.right + 1 && a.top >= box.top - 1 && a.bottom <= box.bottom + 1;

// ---------- Fluxo completo da primeira visita ----------
export async function rodarFluxo(win = window) {
    const doc = win.document;
    const $ = (sel) => doc.querySelector(sel);
    const { check, fim } = relatorio();
    const C = win.LIVRO && win.LIVRO.content.brincadeiras;
    check('window.LIVRO existe', C);
    if (!C) return fim();

    // Entrada
    const entry = $('#entrada');
    check('entrada aparece na primeira visita', !entry.hidden, 'limpe o localStorage e recarregue antes');
    check('capa fica inerte durante a entrada', $('#capa').inert);
    check('livro fica inerte', $('#livro').inert);
    check('sem campos de texto (nada de CPF/senha/e-mail)', !doc.querySelector('#entrada input, #entrada textarea'));
    check('selo AmorCAPTCHA', /AmorCAPTCHA/.test(entry.textContent));
    check('nenhuma menção a reCAPTCHA/Google', !/recaptcha|google/i.test(entry.textContent));

    const cardTop = $('.captcha-cartao').getBoundingClientRect().top;
    check('captcha centralizado na tela', cardTop > win.innerHeight * 0.25, `top=${Math.round(cardTop)}`);

    $('.captcha-caixa').click();
    const grid = await waitFor(() => doc.querySelectorAll('.captcha-foto').length === 9);
    check('grade 3×3 de fotos', grid);
    check('título do captcha', $('.captcha-titulo').textContent === C.entrada.captchaTitulo);
    const card = $('.captcha-cartao').getBoundingClientRect();
    check('captcha aberto cabe na largura', card.left >= 0 && card.right <= win.innerWidth);

    $('.captcha-verificar').click();
    check('Verificar sem seleção mostra a bronca', $('.captcha-msg').textContent === C.entrada.captchaSemSelecao);
    check('e continua no captcha', !$('#entrada-captcha').hidden);

    const tiles = doc.querySelectorAll('.captcha-foto');
    tiles[0].click();
    tiles[4].click();
    check('foto marcada fica aria-pressed', tiles[0].getAttribute('aria-pressed') === 'true');
    $('.captcha-verificar').click();
    check('Verificar com fotos mostra sucesso', $('.captcha-msg').textContent === C.entrada.captchaSucesso);

    // Terminal
    const terminal = await waitFor(() => !$('#entrada-terminal').hidden && $('.terminal-tela'));
    check('terminal aparece depois do captcha', terminal);
    await wait(300);
    const partial = $('.terminal-tela').textContent.length;
    const full = C.entrada.terminal.join('').length;
    check('terminal digita aos poucos', partial < full, `${partial}/${full}`);
    $('#entrada-terminal').click();
    const hack = await waitFor(() => $('.terminal-hack') && !$('.terminal-hack').hidden);
    check('toque pula a digitação e mostra o hack', hack);
    check('todas as linhas aparecem', C.entrada.terminal.every((l) => $('.terminal-tela').textContent.includes(l)));
    check('título VOCÊ FOI HACKEADA', $('.terminal-hackeada').textContent === C.entrada.hackeada);
    check('título verde (legível no preto)', win.getComputedStyle($('.terminal-hackeada')).color === 'rgb(51, 255, 102)',
        win.getComputedStyle($('.terminal-hackeada')).color);
    check('subtítulo', $('.terminal-sub').textContent === C.entrada.hackeadaSub);

    $('.terminal-continuar').click();
    await waitFor(() => entry.hidden);
    check('Continuar fecha a entrada', entry.hidden);
    check('capa liberada', !$('#capa').inert);
    check('foco vai para o envelope', doc.activeElement === $('#abrir'));
    check('entrada marcada como vista', win.localStorage.getItem(ENTRY_KEY) === '1');

    // Envelope
    $('#abrir').click();
    const open = await waitFor(() => !$('#livro').inert, 5000);
    check('envelope abre o livro', open);
    check('página destravada', !doc.body.classList.contains('travado'));

    // Numeração dos capítulos (a carta está escondida aqui, mas já numerada)
    const nums = [...doc.querySelectorAll('.capitulo .capitulo-num')].map((n) => n.textContent.trim());
    check('capítulos I a VI em ordem', nums.join(',') === ['I', 'II', 'III', 'IV', 'V', 'VI'].map((r) => `Capítulo ${r}`).join(','), nums.join(','));

    // Páginas
    const P = win.LIVRO.paginas;
    check('livro dividido em páginas', P && doc.documentElement.classList.contains('paginado'));
    if (!P) return fim();
    const pageOf = (sel) => P.paginaDe($(sel));
    const conteudo = win.LIVRO.content;
    const visiveis = () => [...doc.querySelectorAll('.pagina')].filter((p) => win.getComputedStyle(p).visibility === 'visible').length;
    const virarAte = async (n) => { P.ir(n); return waitFor(() => P.atual === n && !$('.virando'), 3000); };
    // Sem isto, deslizar o dedo dentro de uma área que rola vira rolagem, e a página não vira
    const areas = [...doc.querySelectorAll('.pagina, .pagina *')].filter((n) => /auto|scroll/.test(win.getComputedStyle(n).overflowY));
    check('áreas que rolam deixam o deslizar para o livro', areas.length && areas.every((n) => /pan-y/.test(win.getComputedStyle(n).touchAction)));
    // Parado, o verso (invisível) ficaria por cima da página e engoliria a rolagem
    check('verso da folha só existe durante a virada', [...doc.querySelectorAll('.pagina-verso')].every((n) => win.getComputedStyle(n).display === 'none'));
    check('começa na página 1', P.atual === 0 && visiveis() === 1, `${P.atual}, ${visiveis()} visíveis`);
    check('um marco por página', new Set([...doc.querySelectorAll('.marco')].map((m) => P.paginaDe(m))).size === conteudo.marcos.length);
    const porPagina = [...doc.querySelectorAll('.mosaico')].map((m) => m.children.length);
    check('até 4 fotos por página, nenhuma perdida', Math.max(...porPagina) <= 4 && porPagina.reduce((a, b) => a + b, 0) === conteudo.album.length, porPagina.join(','));
    check('na primeira página não há seta para voltar', win.getComputedStyle($('.virar-seta')).visibility === 'hidden');

    const [voltar, avancar] = doc.querySelectorAll('.virar-seta');
    avancar.click();
    check('durante a virada, duas folhas à vista', visiveis() === 2, visiveis());
    await waitFor(() => P.atual === 1 && !$('.virando'));
    check('seta › avança uma página', P.atual === 1 && visiveis() === 1, P.atual);
    voltar.click();
    await waitFor(() => P.atual === 0 && !$('.virando'));
    check('seta ‹ volta uma página', P.atual === 0, P.atual);
    const tecla = (key) => doc.dispatchEvent(new win.KeyboardEvent('keydown', { key, bubbles: true }));
    tecla('ArrowRight');
    check('teclado vira a página', await waitFor(() => P.atual === 1 && !$('.virando')), P.atual);
    tecla('ArrowLeft');
    tecla('ArrowRight');
    tecla('ArrowRight');
    await waitFor(() => P.atual === 2 && !$('.virando'));
    check('teclas rápidas não se perdem', P.atual === 2, P.atual);

    // Termos
    const termos = $('#termos');
    check('termos aparecem', !termos.hidden);
    check('termos ficam logo depois de "Nosso tempo"', pageOf('#termos') === pageOf('#cap-tempo') + 1 && P.atual === pageOf('#termos'));
    avancar.click();
    await wait(100);
    check('termos trancam a virada, com aviso', P.atual === pageOf('#termos') && !$('.virando') && $('.virar-aviso').textContent.length > 0);
    const expectedTime = win.LIVRO.describeTime();
    check('intro troca {tempo} pelo tempo de namoro', $('.termos-intro').textContent.includes(expectedTime) && !/\{tempo\}/.test($('.termos-intro').textContent));
    check('todas as cláusulas, numeradas', doc.querySelectorAll('.termos-clausula').length === C.termos.clausulas.length
        && $('.termos-clausula .termos-num').textContent.includes('Cláusula 1ª'));
    check('caixa de rolagem acessível', $('.termos-caixa').getAttribute('role') === 'region' && $('.termos-caixa').tabIndex === 0);
    check('lista continua sendo lista', !$('.termos-lista').hasAttribute('role'));

    const tYes = $('.termos-aceito');
    const tNo = $('.termos-recusar');
    const phrases = [];
    for (let i = 0; i < C.termos.desistencias.length; i += 1) {
        tNo.click();
        phrases.push(tNo.textContent);
    }
    check('Recusar mostra as desistências em ordem', phrases.join('|') === C.termos.desistencias.join('|'), phrases.join('|'));
    check('Recusar encolhe e Aceito cresce', /scale\(0\.\d+\)/.test(tNo.style.transform) && /scale\(1\.\d+\)/.test(tYes.style.transform));
    tNo.click();
    check('Recusar se rende e vira Aceito', tNo.textContent === 'Aceito' && tNo.classList.contains('afirmativo'));
    tNo.click();
    const tDone = $('#termos [role=status]');
    check('contrato renovado', tDone && tDone.textContent === C.termos.aceito);
    check('foco na mensagem do contrato', doc.activeElement === tDone);
    check('botões dos termos removidos', !doc.querySelector('.termos-aceito'));
    check('aceitar destranca a virada', !avancar.classList.contains('trancada') && $('.virar-aviso').textContent === '');

    // Folheia até a pergunta conferindo se cada página cabe na tela
    const naoCabe = [];
    for (let i = P.atual + 1; i <= pageOf('#pergunta'); i += 1) {
        await virarAte(i);
        const area = $('.pagina.atual .pagina-conteudo');
        await Promise.all([...area.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
        if (area.scrollHeight > area.clientHeight + 1) naoCabe.push(i + 1);
    }
    check('folheou até a pergunta', P.atual === pageOf('#pergunta'), P.atual);
    check('todas as páginas cabem na tela', win.innerHeight < 640 || naoCabe.length === 0, `páginas ${naoCabe.join(',')}`);
    check('player da música continua montado longe da página 1', $('#nossa-musica').hidden || $('#nossa-musica').offsetHeight > 0);

    // Você me ama?
    const pergunta = $('#pergunta');
    const carta = $('#cap-carta');
    check('pergunta aparece', !pergunta.hidden);
    check('pergunta fica antes da carta', pageOf('#pergunta') + 1 === pageOf('#cap-carta'));
    check('carta escondida até o Sim', carta.hidden);
    check('pergunta tranca a virada', !P.ir(P.atual + 1) && !P.ir(P.total - 1) && P.atual === pageOf('#pergunta'));
    check('texto da pergunta', $('.pergunta-texto').textContent === C.voceMeAma.pergunta);
    const pYes = $('.pergunta-sim');
    const pNo = $('.pergunta-nao');
    for (let i = 0; i < C.voceMeAma.desistencias.length; i += 1) pNo.click();
    check('Não mostra a última desistência', pNo.textContent === C.voceMeAma.desistencias.at(-1));
    pNo.click();
    check('Não vira Sim', pNo.textContent === 'Sim');
    pNo.click();
    await wait(100);
    const pDone = $('#pergunta [role=status]');
    check('resposta Eu sabia', pDone && pDone.textContent === C.voceMeAma.resposta);
    check('carta aparece depois do Sim', !carta.hidden);
    check('carta continua Capítulo VI', carta.querySelector('.capitulo-num').textContent.trim() === 'Capítulo VI');
    check('carta tem o texto', $('#carta-texto').textContent.length > 20);

    check('o Sim vira a página sozinho até a carta', await waitFor(() => P.atual === pageOf('#cap-carta') && !$('.virando'), 5000), P.atual);

    // Final
    await virarAte(P.total - 1);
    check('surpresa e fim na última página', pageOf('#surpresa-btn') === P.total - 1 && P.atual === P.total - 1);
    check('link "rever a entrada" aparece', !$('#rever-entrada').hidden);
    check('link com estilo discreto (sem borda de botão)', win.getComputedStyle($('#rever-entrada')).borderTopStyle === 'none');
    check('sem rolagem horizontal', doc.documentElement.scrollWidth <= win.innerWidth, `${doc.documentElement.scrollWidth} > ${win.innerWidth}`);
    return fim();
}

// ---------- Fuga do botão (computador com mouse) ----------
export async function rodarFuga(win = window) {
    const doc = win.document;
    const { check, fim } = relatorio();
    const fine = win.matchMedia('(hover: hover) and (pointer: fine)').matches;
    check('ponteiro fino (rode no computador)', fine);
    if (!fine) return fim();
    const area = doc.querySelector('.termos-botoes') || doc.querySelector('.pergunta-botoes');
    check('há botões teimosos na página', area);
    if (!area) return fim();
    // O livro precisa estar aberto: vai até a página dos botões
    const P = win.LIVRO.paginas;
    if (P) {
        P.ir(P.paginaDe(area));
        await waitFor(() => P.atual === P.paginaDe(area) && !doc.querySelector('.virando'));
        check('página dos botões à vista', P.atual === P.paginaDe(area));
    }
    const [yes, no] = area.querySelectorAll('button');
    check('área alta o bastante para fugir', area.offsetHeight >= 160, area.offsetHeight);
    // Mede a posição final de cada fuga: sem a animação de 0,2 s do left/top
    no.style.transition = 'none';
    let moved = 0;
    for (let i = 0; i < 40; i += 1) {
        const before = no.style.left + no.style.top;
        no.dispatchEvent(new win.PointerEvent('pointerenter', { pointerType: 'mouse' }));
        if (no.style.left + no.style.top !== before) moved += 1;
        const a = no.getBoundingClientRect();
        if (overlap(a, yes.getBoundingClientRect())) { check(`fuga ${i + 1} sem cair no Sim`, false); break; }
        if (!inside(a, area.getBoundingClientRect())) { check(`fuga ${i + 1} dentro da área`, false); break; }
    }
    no.style.transition = '';
    check('40 fugas, sempre dentro da área e longe do Sim', moved >= 35, `moveu ${moved}`);
    no.dispatchEvent(new win.PointerEvent('pointerenter', { pointerType: 'touch' }));
    const pos = no.style.left;
    no.dispatchEvent(new win.PointerEvent('pointerenter', { pointerType: 'touch' }));
    check('toque não faz fugir', no.style.left === pos);
    return fim();
}

// ---------- Conteúdo sabotado: abre o site num iframe e altera o CONTEUDO antes do app ----------
// O patch roda dentro do iframe: lá existe "explode", um texto que dá erro ao ser exibido

async function abrirSabotado(patch, { vista = false, semConteudo = false } = {}) {
    const html = await (await fetch('/index.html', { cache: 'no-store' })).text();
    const hook = `<base href="/"><script>
        window.__erros = [];
        window.addEventListener('error', (e) => window.__erros.push(String(e.message)));
        const explode = { toString() { throw new Error('sabotagem de teste'); } };
        let valor;
        Object.defineProperty(window, 'CONTEUDO', {
            configurable: true,
            get() { return valor; },
            set(v) { ${semConteudo ? '' : `valor = v; (${patch})(v); window.__sabotado = true;`} }
        });
    <\/script>`;
    if (vista) localStorage.setItem(ENTRY_KEY, '1'); else localStorage.removeItem(ENTRY_KEY);
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;left:-9999px;top:0;width:375px;height:812px;border:0';
    frame.srcdoc = html.replace('<head>', `<head>${hook}`);
    document.body.appendChild(frame);
    await new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
    await wait(400);
    return frame;
}

export async function rodarFalhas() {
    const { check, fim } = relatorio();
    const guardado = localStorage.getItem(ENTRY_KEY);
    const casos = [];
    const caso = async (nome, patch, opts, testar) => {
        const frame = await abrirSabotado(patch, opts);
        if (!(opts && opts.semConteudo)) {
            check(`${nome}: sabotagem aplicada`, frame.contentWindow.__sabotado, frame.contentWindow.__erros.join('; '));
        }
        try { await testar(frame.contentWindow, frame.contentDocument); } catch (e) { check(`${nome}: erro no teste`, false, e.message); }
        frame.remove();
        casos.push(nome);
    };
    const abrir = async (w, d) => {
        d.querySelector('#abrir').click();
        return waitFor(() => !d.querySelector('#livro').inert, 5000);
    };

    // Texto do captcha quebrado: a entrada some e libera o envelope
    await caso('captcha quebrado', (v) => { v.brincadeiras.entrada.captchaTitulo = explode; }, {}, async (w, d) => {
        d.querySelector('.captcha-caixa').click();
        await wait(200);
        check('captcha quebrado: entrada some', d.querySelector('#entrada').hidden);
        check('captcha quebrado: capa liberada', !d.querySelector('#capa').inert);
        check('captcha quebrado: livro abre', await abrir(w, d));
    });

    // Linha do terminal quebrada: idem
    await caso('terminal quebrado', (v) => { v.brincadeiras.entrada.terminal = ['ok', explode]; }, {}, async (w, d) => {
        d.querySelector('.captcha-caixa').click();
        await waitFor(() => d.querySelectorAll('.captcha-foto').length);
        d.querySelector('.captcha-foto').click();
        d.querySelector('.captcha-verificar').click();
        await waitFor(() => d.querySelector('#entrada').hidden, 6000);
        check('terminal quebrado: entrada some', d.querySelector('#entrada').hidden);
        check('terminal quebrado: livro abre', await abrir(w, d));
    });

    // Termos quebrados: somem, o resto segue
    await caso('termos quebrados', (v) => { v.brincadeiras.termos.intro = explode; }, { vista: true }, async (w, d) => {
        check('termos quebrados: livro abre', await abrir(w, d));
        check('termos quebrados: termos escondidos', d.querySelector('#termos').hidden);
        check('termos quebrados: pergunta continua', !d.querySelector('#pergunta').hidden);
    });

    // Pergunta quebrada: a carta continua visível
    await caso('pergunta quebrada', (v) => { v.brincadeiras.voceMeAma.pergunta = explode; }, { vista: true }, async (w, d) => {
        check('pergunta quebrada: livro abre', await abrir(w, d));
        check('pergunta quebrada: pergunta escondida', d.querySelector('#pergunta').hidden);
        check('pergunta quebrada: carta visível', !d.querySelector('#cap-carta').hidden);
    });

    // Tudo desligado: site como antes das brincadeiras
    await caso('tudo desligado', (v) => {
        Object.values(v.brincadeiras).forEach((b) => { b.ativo = false; });
    }, {}, async (w, d) => {
        check('desligado: sem entrada mesmo na primeira visita', d.querySelector('#entrada').hidden);
        check('desligado: livro abre', await abrir(w, d));
        check('desligado: sem termos', d.querySelector('#termos').hidden);
        check('desligado: sem pergunta', d.querySelector('#pergunta').hidden);
        check('desligado: carta visível', !d.querySelector('#cap-carta').hidden);
    });

    // Só um marco, uma foto e sem motivos: páginas a menos, nada trava
    await caso('livro curto', (v) => {
        v.marcos.length = 1;
        v.album.length = 1;
        v.motivos = [];
        Object.values(v.brincadeiras).forEach((b) => { b.ativo = false; });
    }, { vista: true }, async (w, d) => {
        const P = w.LIVRO.paginas;
        check('livro curto: 6 páginas', P.total === 6, P.total);
        check('livro curto: livro abre', await abrir(w, d));
        P.ir(P.total - 1);
        check('livro curto: chega ao fim', await waitFor(() => P.atual === P.total - 1));
    });

    // Navegador sem animações por JS: volta a ser uma página de rolar
    await caso('navegador antigo', () => { delete window.Element.prototype.animate; }, { vista: true }, async (w, d) => {
        check('navegador antigo: sem páginas', !d.documentElement.classList.contains('paginado') && !d.querySelector('.pagina'));
        check('navegador antigo: livro abre', await abrir(w, d));
        check('navegador antigo: dá para rolar', d.documentElement.scrollHeight > w.innerHeight * 3);
    });

    // conteudo.js com erro de digitação (CONTEUDO nunca é definido)
    await caso('conteúdo ausente', '', { semConteudo: true }, async (w, d) => {
        check('conteúdo ausente: aviso amarelo na capa', d.querySelector('.aviso-erro'));
        check('conteúdo ausente: livro abre mesmo assim', await abrir(w, d));
    });

    if (guardado === null) localStorage.removeItem(ENTRY_KEY); else localStorage.setItem(ENTRY_KEY, guardado);
    const r = fim();
    r.casos = casos;
    return r;
}
