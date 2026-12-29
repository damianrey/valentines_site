// Lógica do site. O conteúdo (textos, fotos, datas) fica em js/conteudo.js.
(() => {
    'use strict';

    const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
        'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

    // ---------- Datas ----------

    // 'AAAA-MM-DD' no fuso local (new Date('AAAA-MM-DD') usaria UTC e poderia cair no dia anterior).
    // Devolve null se o texto não for uma data de verdade (ex.: '2023-13-01' ou '2023-02-30').
    function parseDate(text) {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text).trim());
        if (!match) return null;
        const [year, month, day] = match.slice(1).map(Number);
        const date = new Date(year, month - 1, day);
        return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
    }

    function formatDate(date) {
        return `${date.getDate()} de ${MESES[date.getMonth()]} de ${date.getFullYear()}`;
    }

    function daysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    }

    // Soma meses mantendo o dia; se o mês não tiver esse dia (ex.: 31), usa o último dia do mês
    function addMonths(date, count) {
        const result = new Date(date.getFullYear(), date.getMonth() + count, 1,
            date.getHours(), date.getMinutes(), date.getSeconds());
        result.setDate(Math.min(date.getDate(), daysInMonth(result.getFullYear(), result.getMonth())));
        return result;
    }

    // Ignora horário de verão ao medir diferenças em dias/horas
    function asUTC(date) {
        return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(),
            date.getHours(), date.getMinutes(), date.getSeconds());
    }

    // Meses inteiros pelo calendário + o resto em dias, horas, minutos e segundos
    function timeBetween(start, end) {
        let totalMonths = (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth();
        if (addMonths(start, totalMonths) > end) totalMonths--;

        let rest = Math.floor((asUTC(end) - asUTC(addMonths(start, totalMonths))) / 1000);
        const days = Math.floor(rest / 86400);
        rest %= 86400;

        return {
            totalMonths,
            years: Math.floor(totalMonths / 12),
            months: totalMonths % 12,
            days,
            hours: Math.floor(rest / 3600),
            minutes: Math.floor((rest % 3600) / 60),
            seconds: rest % 60
        };
    }

    // Dias até o próximo mêsversário (0 = hoje)
    function daysToNextMonthiversary(start, now) {
        const { totalMonths, days } = timeBetween(start, now);
        if (days === 0 && totalMonths > 0) return 0;
        const next = addMonths(start, totalMonths + 1);
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        return Math.round((asUTC(next) - asUTC(today)) / 86400000);
    }

    function plural(count, singular, pluralForm) {
        return `${count} ${count === 1 ? singular : pluralForm}`;
    }

    // ---------- Conteúdo: valores padrão e validação ----------

    // Usados quando um campo some do conteudo.js ou o arquivo tem erro de digitação
    const PADRAO = {
        dataInicio: '2022-08-12',
        aniversarioDela: '',
        capa: { titulo: 'o amor da minha vida', subtitulo: 'um livrinho das nossas memórias' },
        comeco: { texto: '' },
        marcos: [],
        album: [],
        motivos: [],
        carta: [],
        assinatura: '',
        surpresa: { botao: 'Tem mais uma coisa…', foto: '' },
        musica: { youtube: '', titulo: '', artista: '', arquivo: '', comecarEm: '', tocarAoAbrir: true },
        datasEspeciais: { aniversarioNamoro: '', aniversarioDela: '', natal: '', mesversario: '' },
        // Mesclado um nível mais fundo (por sub-bloco) em normalizeContent
        brincadeiras: {
            entrada: {
                ativo: true,
                captchaTitulo: 'Selecione todas as imagens com o amor da sua vida',
                captchaSemSelecao: 'Hmm… tem certeza? Olha de novo 👀',
                captchaSucesso: 'Verificado: você é minha humana favorita ✓',
                terminal: [
                    'conectando ao coração dela...',
                    'firewall do ciúme........ desativado',
                    'senha do coração......... quebrada',
                    'baixando memórias (1.247 fotos)...',
                    'acesso concedido ✓'
                ],
                hackeada: 'VOCÊ FOI HACKEADA.',
                hackeadaSub: 'agora eu tenho a chave do seu coração ❤'
            },
            termos: {
                ativo: true,
                titulo: 'Renovação do contrato',
                intro: 'Seu namoro completou {tempo}. Para renovar, leia e aceite os termos.',
                clausulas: [
                    'A parte contratada se compromete a dar o último pedaço de qualquer comida, sem reclamar (muito).',
                    'O cobertor é de uso compartilhado, mas a parte contratante se reserva o direito de puxar um pouquinho mais.',
                    'Fica proibido dormir primeiro durante uma conversa importante, exceto se for fofo.',
                    'Toda foto tirada em segredo será considerada prova de amor, e não de sabotagem.',
                    'A parte contratada deve rir das piadas ruins, ainda que já tenha ouvido todas.',
                    'Abraços têm validade indeterminada e renovação automática.',
                    'Em caso de dúvida, vale a cláusula "te amo mais".'
                ],
                aceito: 'Contrato renovado por mais uma vida ✓',
                desistencias: ['Tem certeza?', 'Pensa bem…', 'Última chance 🥺']
            },
            voceMeAma: {
                ativo: true,
                pergunta: 'Antes da carta, uma pergunta importante: você me ama?',
                resposta: 'Eu sabia ❤',
                desistencias: ['Tem certeza?', 'Pensa bem…', 'Última chance 🥺']
            }
        }
    };

    function isPlainObject(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    // Código do vídeo a partir de um link do YouTube; '' se não for um link de vídeo
    function youtubeId(link) {
        const text = String(link ?? '').trim();
        if (/^[\w-]{11}$/.test(text)) return text;
        const match = text.match(/^(?:https?:\/\/)?(?:(?:www\.|m\.|music\.)?youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})(?![\w-])/);
        return match ? match[1] : '';
    }

    // '0:49' vira 49 segundos; vazio vira 0; null se não for um tempo válido
    function parseTempo(text) {
        const clean = String(text ?? '').trim();
        if (!clean) return 0;
        if (!/^\d+(:[0-5]\d){0,2}$/.test(clean)) return null;
        return clean.split(':').reduce((total, part) => total * 60 + Number(part), 0);
    }

    // Junta o conteúdo do usuário com os padrões e devolve também a lista de problemas encontrados
    function normalizeContent(user) {
        const warnings = [];
        if (!isPlainObject(user)) user = {};
        const content = {};

        Object.keys(PADRAO).forEach((key) => {
            const fallback = PADRAO[key];
            const value = user[key];
            if (value === undefined) {
                content[key] = fallback;
                warnings.push(`"${key}" não foi encontrado; usando o valor padrão.`);
            } else if (Array.isArray(fallback)) {
                content[key] = Array.isArray(value) ? value : fallback;
                if (!Array.isArray(value)) warnings.push(`"${key}" precisa ser uma lista entre [ ].`);
            } else if (isPlainObject(fallback)) {
                content[key] = { ...fallback, ...(isPlainObject(value) ? value : {}) };
                if (!isPlainObject(value)) warnings.push(`"${key}" precisa ser um bloco entre { }.`);
            } else {
                content[key] = String(value);
            }
        });

        if (!parseDate(content.dataInicio)) {
            warnings.push(`dataInicio "${content.dataInicio}" é inválida (use 'AAAA-MM-DD'); usando ${PADRAO.dataInicio}.`);
            content.dataInicio = PADRAO.dataInicio;
        }
        if (content.aniversarioDela && !/^\d{2}-\d{2}$/.test(content.aniversarioDela)) {
            warnings.push(`aniversarioDela "${content.aniversarioDela}" precisa estar no formato 'MM-DD' (ex.: '03-25').`);
            content.aniversarioDela = '';
        }

        if (content.musica.youtube && !youtubeId(content.musica.youtube)) {
            warnings.push(`musica.youtube "${content.musica.youtube}" não é um link de vídeo do YouTube.`);
            content.musica.youtube = '';
        }
        if (parseTempo(content.musica.comecarEm) === null) {
            warnings.push(`musica.comecarEm "${content.musica.comecarEm}" precisa ser minutos e segundos (ex.: '0:49').`);
            content.musica.comecarEm = '';
        }

        content.marcos = content.marcos.filter(isPlainObject);
        content.marcos.forEach((marco, i) => {
            if (marco.data && !parseDate(marco.data)) {
                warnings.push(`O marco ${i + 1} ("${marco.titulo || ''}") tem a data "${marco.data}" inválida (use 'AAAA-MM-DD').`);
            }
        });
        content.album = content.album.filter((photo) => isPlainObject(photo) && photo.foto);
        content.motivos = content.motivos.filter((reason) => typeof reason === 'string' && reason.trim());
        content.carta = content.carta.filter((paragraph) => typeof paragraph === 'string');

        // Brincadeiras: cada sub-bloco é mesclado com o padrão (quem define só termos.titulo mantém o resto)
        const userGames = isPlainObject(user.brincadeiras) ? user.brincadeiras : {};
        const games = {};
        Object.keys(PADRAO.brincadeiras).forEach((name) => {
            const fallback = PADRAO.brincadeiras[name];
            const value = userGames[name];
            if (value !== undefined && !isPlainObject(value)) {
                warnings.push(`"brincadeiras.${name}" precisa ser um bloco entre { }.`);
            }
            const block = { ...fallback, ...(isPlainObject(value) ? value : {}) };
            Object.keys(fallback).forEach((field) => {
                if (Array.isArray(fallback[field]) && !Array.isArray(block[field])) {
                    warnings.push(`"brincadeiras.${name}.${field}" precisa ser uma lista entre [ ].`);
                    block[field] = fallback[field];
                }
            });
            block.ativo = block.ativo !== false;
            games[name] = block;
        });
        content.brincadeiras = games;

        return { content, warnings };
    }

    // Tempo juntos em texto, ex.: '4 anos, 3 meses e 21 dias' (só partes maiores que zero)
    function describeTime(start, now) {
        const time = timeBetween(start, now);
        const parts = [];
        if (time.years > 0) parts.push(plural(time.years, 'ano', 'anos'));
        if (time.months > 0) parts.push(plural(time.months, 'mês', 'meses'));
        if (time.days > 0) parts.push(plural(time.days, 'dia', 'dias'));
        if (parts.length === 0) return '0 dias';
        if (parts.length === 1) return parts[0];
        return `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`;
    }

    // Exposto só para os testes em node
    if (typeof module !== 'undefined') {
        module.exports = { parseDate, addMonths, timeBetween, daysToNextMonthiversary, normalizeContent, describeTime, youtubeId, parseTempo };
        return;
    }

    const $ = (selector) => document.querySelector(selector);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const { content: C, warnings } = normalizeContent(window.CONTEUDO);
    const startDate = parseDate(C.dataInicio);

    // Erro de digitação no conteudo.js: o site abre com os padrões e mostra um aviso na capa
    if (!window.CONTEUDO) {
        const detail = window.ERRO_CONTEUDO ? ` (${window.ERRO_CONTEUDO})` : '';
        console.error(`Não foi possível ler js/conteudo.js${detail}. Confira aspas, vírgulas e chaves.`);
        const notice = document.createElement('p');
        notice.className = 'aviso-erro';
        notice.textContent = `⚠ Erro no js/conteudo.js${detail}. Confira aspas, vírgulas e chaves.`;
        $('#capa').appendChild(notice);
    } else if (warnings.length) {
        console.warn(`Avisos do js/conteudo.js:\n- ${warnings.join('\n- ')}`);
    }

    // Uma parte com problema não pode impedir o resto do site de funcionar
    function safeRun(name, fn) {
        try {
            fn();
        } catch (error) {
            console.error(`Erro ao montar "${name}":`, error);
        }
    }

    // ---------- Capa e envelope ----------

    const capa = $('#capa');
    const livro = $('#livro');
    let bookOpen = false;

    // Ao recarregar, o livro abre do início (onde está o player), e não de onde a página parou
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

    // Enquanto a capa está na tela, o livro atrás dela não recebe foco nem cliques
    livro.inert = true;

    function openBook() {
        if (bookOpen) return;
        bookOpen = true;
        capa.classList.add('aberta');

        // O toque no envelope é o gesto que o navegador exige para tocar áudio
        if (C.musica.tocarAoAbrir) playMusic();

        const openDelay = reduceMotion.matches ? 0 : 1300;
        const fadeDelay = reduceMotion.matches ? 0 : 700;
        setTimeout(() => {
            document.body.classList.remove('travado');
            capa.classList.add('saindo');
            livro.inert = false;
        }, openDelay);
        setTimeout(() => {
            capa.hidden = true;
            livro.focus({ preventScroll: true });
            safeRun('player do YouTube', loadYoutube);
            updateMusicButton();
        }, openDelay + fadeDelay);
    }

    // Primeiro de tudo: o envelope precisa abrir mesmo se algo abaixo falhar
    $('#abrir').addEventListener('click', openBook);

    safeRun('capa', () => {
        $('#capa-titulo').textContent = C.capa.titulo;
        $('#capa-sub').textContent = C.capa.subtitulo;
    });

    // ---------- Música ----------

    const musicBtn = $('#musica-btn');
    const videoId = youtubeId(C.musica.youtube);
    const audio = !videoId && C.musica.arquivo ? new Audio() : null;
    let musicReady = false;
    let ytPlayer = null;
    let ytPlaying = false;
    let ytStarted = false; // já tocou alguma vez

    safeRun('cartão da música', () => {
        if (!videoId) return;
        $('#nossa-musica-nome').textContent = [C.musica.titulo, C.musica.artista].filter(Boolean).join(' — ');
        $('#nossa-musica').hidden = false;
    });

    // Sem internet, vídeo removido ou bloqueado: o cartão vira um link para o YouTube
    function showYoutubeLink() {
        musicReady = false;
        ytPlaying = false;
        updateMusicButton();
        const link = document.createElement('a');
        link.href = `https://www.youtube.com/watch?v=${videoId}`;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Ouvir a nossa música no YouTube ♪';
        $('.nossa-musica-video').replaceChildren(link);
    }

    // Só carrega o YouTube com o livro aberto: o player precisa estar à vista para tocar sozinho
    function loadYoutube() {
        if (!videoId) return;
        window.onYouTubeIframeAPIReady = () => {
            ytPlayer = new window.YT.Player('youtube-player', {
                host: 'https://www.youtube-nocookie.com',
                videoId,
                playerVars: {
                    autoplay: C.musica.tocarAoAbrir ? 1 : 0,
                    start: parseTempo(C.musica.comecarEm),
                    playsinline: 1,
                    rel: 0,
                    loop: 1,
                    playlist: videoId // o YouTube só repete o vídeo se ele também for a lista
                },
                events: {
                    onReady: () => {
                        markMusicReady();
                        askForPlay(C.musica.tocarAoAbrir ? 3000 : 0);
                    },
                    onStateChange: (event) => {
                        ytPlaying = event.data === window.YT.PlayerState.PLAYING;
                        if (ytPlaying) {
                            ytStarted = true;
                            $('#nossa-musica-dica').hidden = true;
                        }
                        updateMusicButton();
                    },
                    onError: showYoutubeLink
                }
            });
        };
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.onerror = showYoutubeLink;
        document.head.appendChild(script);
    }

    // iPhone e alguns Androids não deixam o vídeo começar sozinho: depois de esperar um
    // pouco, mostra o pedido para tocar no play (e roda "then"), se ela ainda não tocou.
    // Durante um anúncio o YouTube não diz que está tocando, mas o tempo anda: aí só espera
    function askForPlay(ms, then) {
        setTimeout(() => {
            if (ytStarted || !musicReady) return;
            const before = ytPlayer.getCurrentTime();
            setTimeout(() => {
                if (ytStarted || !musicReady) return;
                const loading = ytPlayer.getPlayerState() === window.YT.PlayerState.BUFFERING;
                if (loading || ytPlayer.getCurrentTime() !== before) {
                    askForPlay(2000);
                    return;
                }
                $('#nossa-musica-dica').hidden = false;
                if (then) then();
            }, 800);
        }, ms);
    }

    function markMusicReady() {
        musicReady = true;
        updateMusicButton();
    }

    if (audio) {
        audio.loop = true;
        audio.preload = 'metadata';
        // O Safari do iPhone não carrega o áudio antes de um toque, então também
        // confere se o arquivo existe com um pedido HEAD
        audio.addEventListener('loadedmetadata', markMusicReady);
        audio.addEventListener('play', updateMusicButton);
        audio.addEventListener('pause', updateMusicButton);
        audio.addEventListener('loadedmetadata', () => {
            audio.currentTime = parseTempo(C.musica.comecarEm);
        }, { once: true });
        audio.src = C.musica.arquivo;
        fetch(C.musica.arquivo, { method: 'HEAD' })
            .then((response) => { if (response.ok) markMusicReady(); })
            .catch(() => { /* aberto direto do disco: depende do loadedmetadata */ });
    }

    function playMusic() {
        if (audio) audio.play().catch(() => { /* arquivo ausente ou bloqueado: ignora */ });
    }

    // O botão só aparece se o arquivo de música existir e o livro já estiver aberto
    function updateMusicButton() {
        musicBtn.hidden = !(musicReady && capa.hidden);
        const playing = videoId ? ytPlaying : Boolean(audio && !audio.paused);
        musicBtn.classList.toggle('tocando', playing);
        musicBtn.setAttribute('aria-pressed', String(playing));
        musicBtn.setAttribute('aria-label', playing ? 'Pausar a nossa música' : 'Tocar a nossa música');
    }

    musicBtn.addEventListener('click', () => {
        if (ytPlayer) {
            if (ytPlaying) ytPlayer.pauseVideo();
            else {
                ytPlayer.playVideo();
                // Se o celular recusar o comando, leva até o player, para ela tocar no play
                if (!ytStarted) askForPlay(1500, () => { if (window.LIVRO.paginas) window.LIVRO.paginas.ir(0); });
            }
            return;
        }
        if (!audio) return;
        if (audio.paused) playMusic();
        else audio.pause();
    });

    // ---------- Datas especiais ----------

    function fillTemplate(text, time) {
        return text
            .replace('{anos}', plural(time.years, 'ano', 'anos'))
            .replace('{meses}', plural(time.totalMonths, 'mês', 'meses'));
    }

    function specialMessage(now) {
        const time = timeBetween(startDate, now);
        const monthDay = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const isMonthiversary = time.days === 0 && time.totalMonths > 0;
        const msgs = C.datasEspeciais;

        if (isMonthiversary && time.months === 0 && msgs.aniversarioNamoro) return fillTemplate(msgs.aniversarioNamoro, time);
        if (C.aniversarioDela && monthDay === C.aniversarioDela && msgs.aniversarioDela) return msgs.aniversarioDela;
        if (monthDay === '12-25' && msgs.natal) return msgs.natal;
        if (isMonthiversary && msgs.mesversario) return fillTemplate(msgs.mesversario, time);
        return '';
    }

    safeRun('datas especiais', () => {
        const special = specialMessage(new Date());
        if (special) {
            $('#banner').textContent = special;
            $('#banner').hidden = false;
        }
    });

    // ---------- Capítulo I: como tudo começou ----------

    safeRun('como tudo começou', () => {
        $('#comeco-data').textContent = formatDate(startDate);
        $('#comeco-texto').textContent = C.comeco.texto;
    });

    // ---------- Capítulo II: contador ao vivo ----------

    safeRun('contador', () => {
        const units = [
            ['years', 'ano', 'anos'],
            ['months', 'mês', 'meses'],
            ['days', 'dia', 'dias'],
            ['hours', 'hora', 'horas'],
            ['minutes', 'minuto', 'minutos'],
            ['seconds', 'segundo', 'segundos']
        ].map(([key, singular, pluralForm]) => {
            const box = document.createElement('div');
            box.className = 'unidade';
            const number = document.createElement('span');
            number.className = 'unidade-num';
            const label = document.createElement('span');
            label.className = 'unidade-rotulo';
            box.append(number, label);
            $('#contador').appendChild(box);
            return { key, singular, pluralForm, number, label };
        });

        function updateCounter() {
            const now = new Date();
            const time = timeBetween(startDate, now);
            units.forEach((unit) => {
                unit.number.textContent = time[unit.key];
                unit.label.textContent = time[unit.key] === 1 ? unit.singular : unit.pluralForm;
            });

            const daysLeft = daysToNextMonthiversary(startDate, now);
            $('#proximo').textContent =
                daysLeft === 0 && time.months === 0 && time.years > 0 ? 'Hoje é nosso aniversário de namoro! ❤' :
                daysLeft === 0 ? 'Hoje é nosso mêsversário! ❤' :
                daysLeft === 1 ? 'Amanhã é nosso mêsversário!' :
                `Faltam ${daysLeft} dias para o nosso próximo mêsversário`;
        }

        updateCounter();
        setInterval(updateCounter, 1000);
    });

    // ---------- Capítulo III: linha do tempo ----------

    function createPolaroid(src, alt, caption) {
        const figure = document.createElement('figure');
        figure.className = 'polaroid';
        const img = document.createElement('img');
        img.src = src;
        img.alt = alt;
        img.loading = 'lazy';
        figure.appendChild(img);
        if (caption) {
            const figcaption = document.createElement('figcaption');
            figcaption.textContent = caption;
            figure.appendChild(figcaption);
        }
        return figure;
    }

    safeRun('linha do tempo', () => {
        $('#cap-marcos').hidden = C.marcos.length === 0;
        C.marcos.forEach((marco) => {
            const item = document.createElement('li');
            item.className = 'marco reveal';

            const date = parseDate(marco.data);
            if (date) {
                const dateText = document.createElement('p');
                dateText.className = 'marco-data';
                dateText.textContent = formatDate(date);
                item.appendChild(dateText);
            }
            const title = document.createElement('h3');
            title.textContent = marco.titulo || '';
            const text = document.createElement('p');
            text.textContent = marco.texto || '';
            item.append(title, text);

            if (marco.foto) item.appendChild(createPolaroid(marco.foto, marco.titulo || 'Foto do momento'));
            $('#marcos').appendChild(item);
        });
    });

    // ---------- Capítulo IV: álbum + foto em tela cheia ----------

    safeRun('álbum', () => {
        $('#cap-album').hidden = C.album.length === 0;

        const lightbox = $('#lightbox');
        const lightboxImg = $('#lightbox-img');
        let currentPhoto = 0;

        function photoAlt(index) {
            return C.album[index].legenda || `Nossa foto ${index + 1} de ${C.album.length}`;
        }

        function showPhoto(index) {
            currentPhoto = (index + C.album.length) % C.album.length;
            const photo = C.album[currentPhoto];
            lightboxImg.src = photo.foto;
            lightboxImg.alt = photoAlt(currentPhoto);
            $('#lightbox-legenda').textContent = photo.legenda || '';
            $('#lightbox-contagem').textContent = `${currentPhoto + 1} / ${C.album.length}`;
        }

        C.album.forEach((photo, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'mosaico-item reveal';
            button.setAttribute('aria-label', `Ampliar: ${photoAlt(index)}`);
            button.appendChild(createPolaroid(photo.foto, photoAlt(index), photo.legenda));
            button.addEventListener('click', () => {
                showPhoto(index);
                lightbox.showModal();
            });
            $('#mosaico').appendChild(button);
        });

        const singlePhoto = C.album.length < 2;
        lightbox.querySelectorAll('.lightbox-seta').forEach((arrow) => { arrow.hidden = singlePhoto; });
        lightbox.querySelector('.anterior').addEventListener('click', () => showPhoto(currentPhoto - 1));
        lightbox.querySelector('.proxima').addEventListener('click', () => showPhoto(currentPhoto + 1));
        lightbox.querySelector('.lightbox-fechar').addEventListener('click', () => lightbox.close());

        // Fecha ao tocar fora da foto
        lightbox.addEventListener('click', (event) => {
            if (event.target === lightbox || event.target.tagName === 'FIGURE') lightbox.close();
        });

        lightbox.addEventListener('keydown', (event) => {
            if (singlePhoto) return;
            if (event.key === 'ArrowLeft') showPhoto(currentPhoto - 1);
            if (event.key === 'ArrowRight') showPhoto(currentPhoto + 1);
        });

        // Deslizar para os lados no celular
        let touchStartX = null;
        lightbox.addEventListener('touchstart', (event) => {
            // Pinça, ou passear pela foto ampliada, não troca de foto
            const zoomed = window.visualViewport && window.visualViewport.scale > 1.05;
            touchStartX = event.touches.length > 1 || zoomed ? null : event.touches[0].clientX;
        }, { passive: true });
        lightbox.addEventListener('touchend', (event) => {
            if (touchStartX === null || singlePhoto) return;
            const deltaX = event.changedTouches[0].clientX - touchStartX;
            if (Math.abs(deltaX) > 50) showPhoto(currentPhoto + (deltaX < 0 ? 1 : -1));
            touchStartX = null;
        });
    });

    // ---------- Capítulo V: motivos ----------

    safeRun('motivos', () => {
        $('#cap-motivos').hidden = C.motivos.length === 0;

        const reasonCard = $('#motivo');
        const reasonText = $('#motivo-texto');
        const seenReasons = new Set();
        let reasonBag = [];
        let lastReason = -1;
        let flipping = false;

        // Sorteia sem repetir até mostrar todos, e nunca o mesmo duas vezes seguidas
        function nextReason() {
            if (reasonBag.length === 0) {
                reasonBag = C.motivos.map((_, i) => i);
                for (let i = reasonBag.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [reasonBag[i], reasonBag[j]] = [reasonBag[j], reasonBag[i]];
                }
                if (reasonBag.length > 1 && reasonBag[reasonBag.length - 1] === lastReason) reasonBag.reverse();
            }
            lastReason = reasonBag.pop();
            return lastReason;
        }

        function showReason() {
            const index = nextReason();
            seenReasons.add(index);
            reasonText.textContent = C.motivos[index];
            $('#motivo-status').textContent = C.motivos[index];
            // Motivos compridos usam letra menor para caber na carta
            reasonCard.classList.toggle('longo', C.motivos[index].length > 110);
            reasonCard.classList.add('virado');

            const total = C.motivos.length;
            $('#motivo-contagem').textContent = seenReasons.size < total
                ? `${seenReasons.size} de ${total} motivos · toque para outro`
                : 'e eu ainda teria muitos outros…';
        }

        reasonCard.addEventListener('click', () => {
            if (flipping || C.motivos.length === 0) return;
            if (!reasonCard.classList.contains('virado')) {
                showReason();
                return;
            }
            // Vira de volta e mostra o próximo motivo
            flipping = true;
            reasonCard.classList.remove('virado');
            setTimeout(() => {
                showReason();
                flipping = false;
            }, reduceMotion.matches ? 0 : 450);
        });
    });

    // ---------- Capítulo VI: carta e surpresa ----------

    safeRun('carta', () => {
        // Os parágrafos da carta aparecem um depois do outro
        C.carta.forEach((paragraph, i) => {
            const p = document.createElement('p');
            p.className = 'reveal';
            p.style.transitionDelay = `${i * 0.35}s`;
            p.textContent = paragraph;
            $('#carta-texto').appendChild(p);
        });
        $('#carta-assinatura').textContent = C.assinatura;
    });

    function heartRain() {
        if (reduceMotion.matches) return;
        for (let i = 0; i < 30; i++) {
            const heart = document.createElement('span');
            heart.className = 'coracao';
            heart.textContent = '❤';
            heart.setAttribute('aria-hidden', 'true');
            heart.style.left = `${Math.random() * 100}vw`;
            heart.style.animationDuration = `${Math.random() * 2 + 3}s`;
            heart.addEventListener('animationend', () => heart.remove());
            document.body.appendChild(heart);
        }
    }

    safeRun('surpresa', () => {
        const surpriseBtn = $('#surpresa-btn');
        const surprise = $('#surpresa');
        surpriseBtn.hidden = !C.surpresa.foto;
        surpriseBtn.textContent = C.surpresa.botao;
        $('#surpresa-img').src = C.surpresa.foto;

        surpriseBtn.addEventListener('click', () => {
            const opening = surprise.hidden;
            surprise.hidden = !opening;
            surpriseBtn.setAttribute('aria-expanded', String(opening));
            if (opening) {
                heartRain();
                surprise.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
            }
        });
    });

    // ---------- Numeração dos capítulos ----------

    // Capítulos sem conteúdo ficam escondidos; os outros são renumerados em sequência
    safeRun('numeração', () => {
        const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
        document.querySelectorAll('.capitulo:not([hidden]) .capitulo-num').forEach((label, i) => {
            label.textContent = `Capítulo ${ROMANOS[i]}`;
        });
    });

    // ---------- Aparecer ao rolar ----------

    safeRun('animações', () => {
        const revealItems = document.querySelectorAll('.reveal');
        if ('IntersectionObserver' in window && !reduceMotion.matches) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('visivel');
                    observer.unobserve(entry.target);
                });
            }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
            revealItems.forEach((item) => observer.observe(item));
        } else {
            revealItems.forEach((item) => item.classList.add('visivel'));
        }
    });

    // ---------- Barra de progresso ----------

    const progressBar = $('.progresso span');
    let progressQueued = false;
    window.addEventListener('scroll', () => {
        if (progressQueued) return;
        progressQueued = true;
        requestAnimationFrame(() => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            progressBar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
            progressQueued = false;
        });
    }, { passive: true });

    // ---------- API para as brincadeiras (js/brincadeiras.js) ----------

    window.LIVRO = {
        content: C,
        safeRun,
        reduceMotion,
        describeTime: () => describeTime(startDate, new Date())
    };
})();
