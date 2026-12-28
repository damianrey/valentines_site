// Testes da lógica pura do js/app.js (datas e conteúdo).
// Rodar na pasta do site:  node --test testes/
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    parseDate, addMonths, timeBetween, daysToNextMonthiversary, normalizeContent, describeTime, youtubeId, parseTempo
} = require('../js/app.js');
const { distribuir } = require('../js/paginas.js');

const d = (y, m, day, h = 0, min = 0) => new Date(y, m - 1, day, h, min);
const ymd = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()];

// ---------- parseDate ----------

test('parseDate aceita AAAA-MM-DD válida', () => {
    assert.deepEqual(ymd(parseDate('2022-08-12')), [2022, 8, 12]);
});

test('parseDate recusa datas que não existem e formatos errados', () => {
    for (const bad of ['2023-02-29', '2022-13-01', '2022-04-31', '12/08/2022', '2022-8-12', '', 'abc']) {
        assert.equal(parseDate(bad), null, bad);
    }
});

test('parseDate aceita 29/02 em ano bissexto', () => {
    assert.deepEqual(ymd(parseDate('2024-02-29')), [2024, 2, 29]);
});

// ---------- addMonths ----------

test('addMonths usa o último dia quando o mês é mais curto', () => {
    assert.deepEqual(ymd(addMonths(d(2022, 1, 31), 1)), [2022, 2, 28]);
    assert.deepEqual(ymd(addMonths(d(2024, 1, 31), 1)), [2024, 2, 29]);
    assert.deepEqual(ymd(addMonths(d(2022, 8, 31), 2)), [2022, 10, 31]);
});

test('addMonths atravessa a virada do ano', () => {
    assert.deepEqual(ymd(addMonths(d(2022, 11, 15), 3)), [2023, 2, 15]);
});

// ---------- timeBetween ----------

test('timeBetween separa anos, meses, dias e horas', () => {
    const t = timeBetween(d(2022, 8, 12), d(2026, 12, 3, 23, 8));
    assert.equal(t.years, 4);
    assert.equal(t.months, 3);
    assert.equal(t.days, 21);
    assert.equal(t.hours, 23);
    assert.equal(t.minutes, 8);
});

test('timeBetween no dia exato do aniversário dá anos cheios e 0 dias', () => {
    const t = timeBetween(d(2022, 8, 12), d(2025, 8, 12));
    assert.equal(t.years, 3);
    assert.equal(t.months, 0);
    assert.equal(t.days, 0);
});

test('timeBetween começando em 31/01 conta 1 mês em 28/02', () => {
    const t = timeBetween(d(2022, 1, 31), d(2022, 2, 28));
    assert.equal(t.totalMonths, 1);
    assert.equal(t.days, 0);
});

test('timeBetween começando em 29/02 fecha 1 ano em 28/02', () => {
    const t = timeBetween(d(2024, 2, 29), d(2025, 2, 28));
    assert.equal(t.years, 1);
    assert.equal(t.days, 0);
});

// ---------- daysToNextMonthiversary ----------

test('daysToNextMonthiversary conta os dias até o próximo dia 12', () => {
    assert.equal(daysToNextMonthiversary(d(2022, 8, 12), d(2026, 12, 3, 23)), 9);
});

test('daysToNextMonthiversary é 0 no próprio dia do mêsversário', () => {
    assert.equal(daysToNextMonthiversary(d(2022, 8, 12), d(2026, 12, 12, 15)), 0);
});

test('daysToNextMonthiversary respeita meses curtos (início em 31)', () => {
    assert.equal(daysToNextMonthiversary(d(2022, 1, 31), d(2022, 2, 27)), 1);
    assert.equal(daysToNextMonthiversary(d(2022, 1, 31), d(2022, 2, 28)), 0);
});

// ---------- describeTime ----------

test('describeTime junta as partes com vírgula e "e"', () => {
    assert.equal(describeTime(d(2022, 8, 12), d(2026, 12, 3, 12)), '4 anos, 3 meses e 21 dias');
});

test('describeTime usa singular', () => {
    assert.equal(describeTime(d(2025, 11, 3), d(2026, 12, 4, 12)), '1 ano, 1 mês e 1 dia');
});

test('describeTime omite partes zeradas', () => {
    assert.equal(describeTime(d(2026, 10, 4), d(2026, 12, 4, 12)), '2 meses');
    assert.equal(describeTime(d(2025, 11, 29), d(2026, 12, 4, 12)), '1 ano e 5 dias');
});

test('describeTime devolve "0 dias" no primeiro dia', () => {
    assert.equal(describeTime(d(2026, 12, 4), d(2026, 12, 4, 18)), '0 dias');
});

// ---------- normalizeContent ----------

test('normalizeContent sem conteúdo usa os padrões e avisa', () => {
    const { content, warnings } = normalizeContent(undefined);
    assert.equal(content.dataInicio, '2022-08-12');
    assert.deepEqual(content.motivos, []);
    assert.equal(content.brincadeiras.entrada.ativo, true);
    assert.ok(warnings.length > 0);
});

test('normalizeContent troca data inválida pelo padrão', () => {
    const { content, warnings } = normalizeContent({ dataInicio: '2022-02-30' });
    assert.equal(content.dataInicio, '2022-08-12');
    assert.ok(warnings.some((w) => w.includes('dataInicio')));
});

test('normalizeContent descarta aniversarioDela fora do formato MM-DD', () => {
    const { content } = normalizeContent({ aniversarioDela: '25/03' });
    assert.equal(content.aniversarioDela, '');
});

test('youtubeId entende os formatos de link do YouTube', () => {
    for (const link of [
        'https://www.youtube.com/watch?v=o_1aF54DO60',
        'https://www.youtube.com/watch?list=abc&v=o_1aF54DO60&t=10s',
        'https://m.youtube.com/watch?v=o_1aF54DO60',
        'https://youtu.be/o_1aF54DO60?si=xyz',
        'https://www.youtube.com/embed/o_1aF54DO60',
        'https://www.youtube.com/shorts/o_1aF54DO60',
        ' o_1aF54DO60 '
    ]) {
        assert.equal(youtubeId(link), 'o_1aF54DO60', link);
    }
});

test('youtubeId recusa o que não é vídeo do YouTube', () => {
    for (const bad of ['', undefined, null, 'abc', 'https://example.com/watch?v=o_1aF54DO60',
        'https://www.youtube.com/@LanaDelReyVEVO', 'https://www.youtube.com/watch?v=curto']) {
        assert.equal(youtubeId(bad), '', String(bad));
    }
});

test('normalizeContent avisa e ignora link de música inválido, sem perder o resto', () => {
    const { content, warnings } = normalizeContent({ musica: { youtube: 'https://example.com/x', arquivo: 'a.mp3' } });
    assert.equal(content.musica.youtube, '');
    assert.equal(content.musica.arquivo, 'a.mp3');
    assert.ok(warnings.some((w) => w.includes('musica.youtube')));
});

test('normalizeContent aceita musica sem youtube, sem aviso', () => {
    const { content, warnings } = normalizeContent({ musica: { arquivo: 'a.mp3' } });
    assert.equal(content.musica.youtube, '');
    assert.ok(!warnings.some((w) => w.includes('musica')));
});

test('normalizeContent filtra itens quebrados das listas', () => {
    const { content } = normalizeContent({
        album: [{ foto: 'a.webp' }, { foto: '' }, 'x', null],
        motivos: ['ok', '  ', 3],
        marcos: [{ titulo: 'a' }, 'b']
    });
    assert.deepEqual(content.album, [{ foto: 'a.webp' }]);
    assert.deepEqual(content.motivos, ['ok']);
    assert.equal(content.marcos.length, 1);
});

test('normalizeContent troca lista que não é lista pelo padrão', () => {
    const { content, warnings } = normalizeContent({ motivos: 'um motivo só' });
    assert.deepEqual(content.motivos, []);
    assert.ok(warnings.some((w) => w.includes('motivos')));
});

test('brincadeiras: mudar só um texto mantém o resto do bloco', () => {
    const { content } = normalizeContent({ brincadeiras: { termos: { titulo: 'Meu contrato' } } });
    assert.equal(content.brincadeiras.termos.titulo, 'Meu contrato');
    assert.equal(content.brincadeiras.termos.aceito, 'Contrato renovado por mais uma vida ✓');
    assert.match(content.brincadeiras.termos.intro, /\{tempo\}/);
    assert.equal(content.brincadeiras.termos.clausulas.length, 7);
    assert.equal(content.brincadeiras.voceMeAma.resposta, 'Eu sabia ❤');
});

test('brincadeiras: ativo false desliga só aquela parte', () => {
    const { content } = normalizeContent({ brincadeiras: { entrada: { ativo: false } } });
    assert.equal(content.brincadeiras.entrada.ativo, false);
    assert.equal(content.brincadeiras.termos.ativo, true);
});

test('brincadeiras: ativo diferente de false conta como ligado', () => {
    const { content } = normalizeContent({ brincadeiras: { termos: { ativo: 0 } } });
    assert.equal(content.brincadeiras.termos.ativo, true);
});

test('brincadeiras: lista que não é lista volta ao padrão com aviso', () => {
    const { content, warnings } = normalizeContent({ brincadeiras: { voceMeAma: { desistencias: 'não' } } });
    assert.equal(content.brincadeiras.voceMeAma.desistencias.length, 3);
    assert.ok(warnings.some((w) => w.includes('voceMeAma.desistencias')));
});

test('brincadeiras: bloco que não é bloco avisa e usa o padrão', () => {
    const { content, warnings } = normalizeContent({ brincadeiras: { termos: ['x'] } });
    assert.equal(content.brincadeiras.termos.titulo, 'Renovação do contrato');
    assert.ok(warnings.some((w) => w.includes('brincadeiras.termos')));
});

// ---------- Início da música ----------

test('parseTempo lê minutos e segundos', () => {
    for (const [text, seconds] of [['00:49', 49], ['0:49', 49], ['1:05', 65], ['1:02:03', 3723], ['49', 49], [49, 49], ['', 0], [undefined, 0]]) {
        assert.equal(parseTempo(text), seconds, String(text));
    }
});

test('parseTempo recusa o que não é tempo', () => {
    for (const bad of ['abc', '1:99', '-5', '0:4x', ':30']) assert.equal(parseTempo(bad), null, bad);
});

test('musica.comecarEm inválido avisa e começa do zero', () => {
    const { content, warnings } = normalizeContent({ musica: { comecarEm: 'refrão' } });
    assert.equal(content.musica.comecarEm, '');
    assert.ok(warnings.some((w) => w.includes('musica.comecarEm')));
});

// ---------- Páginas do álbum ----------

test('distribuir equilibra as fotos, sem página com uma foto só', () => {
    assert.deepEqual(distribuir(29, 4), [4, 4, 4, 4, 4, 3, 3, 3]);
    assert.deepEqual(distribuir(8, 4), [4, 4]);
    assert.deepEqual(distribuir(5, 4), [3, 2]);
    assert.deepEqual(distribuir(1, 4), [1]);
    assert.deepEqual(distribuir(0, 4), []);
});

test('distribuir nunca perde nem repete foto', () => {
    for (let total = 0; total <= 60; total += 1) {
        const sizes = distribuir(total, 4);
        assert.equal(sizes.reduce((sum, n) => sum + n, 0), total);
        assert.ok(sizes.every((n) => n >= 1 && n <= 4), String(total));
    }
});

test('toda foto do conteudo.js existe e vai para o ar (não está no .gitignore)', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const root = path.join(__dirname, '..');
    // Nomes exatos: o GitHub Pages diferencia maiúsculas de minúsculas, o Windows não
    const files = new Set(fs.readdirSync(path.join(root, 'images')).map((name) => `images/${name}`));
    const ignored = fs.readFileSync(path.join(root, '.gitignore'), 'utf8').split(/\r?\n/).filter((line) => line.startsWith('images/'));
    const isIgnored = (photo) => ignored.some((rule) => (rule === 'images/*.jpg' ? photo.endsWith('.jpg') : rule === photo));
    const used = fs.readFileSync(path.join(root, 'js/conteudo.js'), 'utf8').match(/(?<=foto: ')images\/[^']+/g);
    assert.ok(used.length > 30);
    used.forEach((photo) => {
        assert.ok(files.has(photo), `não existe: ${photo}`);
        assert.ok(!isIgnored(photo), `o .gitignore não publica: ${photo}`);
    });
});

test('o conteudo.js real passa sem nenhum aviso', () => {
    global.window = {};
    require('../js/conteudo.js');
    const { warnings } = normalizeContent(global.window.CONTEUDO);
    delete global.window;
    assert.deepEqual(warnings, []);
});
