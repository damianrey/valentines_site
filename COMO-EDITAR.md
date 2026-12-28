# Como editar o livro de memórias

Todo o conteúdo fica em **`js/conteudo.js`**. Não precisa mexer em mais nenhum arquivo.

## Estrutura do site

| Arquivo / pasta | O que é |
|---|---|
| `index.html` | Estrutura da página (capítulos) |
| `css/style.css` | Visual |
| `js/conteudo.js` | **Textos, fotos, datas e música — edite aqui** |
| `js/app.js` | Lógica (contador, álbum, motivos...) |
| `js/brincadeiras.js` | Captcha, terminal, termos e "Você me ama?" |
| `js/paginas.js` | Divide o livro em páginas e faz a virada |
| `images/` | Fotos do site (WebP) e `preview.jpg` (prévia do link) |
| `audio/` | Só se usar um arquivo próprio (`musica.mp3`) |
| `fotos-originais/` | Suas fotos em tamanho original (não publicar) |
| `ferramentas/otimizar-fotos.py` | Converte as fotos originais para WebP |

## 1. Regras rápidas do `conteudo.js`
- Textos ficam entre aspas simples: `'assim'`.
- Para usar apóstrofo dentro do texto, escreva `\'` (ex.: `'D\'Ávila'`).
- Cada item de uma lista termina com vírgula.
- Datas no formato `'AAAA-MM-DD'`, por exemplo `'2022-08-12'`.
- Se o arquivo ficar com erro de digitação, o site continua abrindo e mostra um **aviso amarelo na capa** com o número da linha. Avisos menores (data inválida, campo faltando) aparecem no console do navegador (F12).
- Um capítulo sem conteúdo (lista de marcos, álbum ou motivos vazia) some sozinho, e os outros são renumerados.

## 2. O que dá para mudar
- **`dataInicio`**: data do começo do namoro (contador e mêsversários).
- **`aniversarioDela`**: `'MM-DD'`, para mostrar uma mensagem especial no dia.
- **`capa`**: título e subtítulo do envelope.
- **`comeco.texto`**: o texto do Capítulo I.
- **`marcos`**: a linha do tempo. Para adicionar um marco, copie um bloco `{ ... },` inteiro.
- **`album`**: as fotos do álbum, com legenda opcional.
- **`motivos`**: os motivos sorteados no Capítulo V. Os atuais são sugestões, troque pelos seus.
- **`carta`** e **`assinatura`**: a carta final. Cada item da lista é um parágrafo.
- **`surpresa`**: o texto do botão e a foto que aparece no fim.
- **`datasEspeciais`**: mensagens do topo no aniversário de namoro, aniversário dela, Natal e mêsversário.

## 2b. As páginas
O livro se divide sozinho: cada capítulo é uma página, cada marco ganha a sua, e o álbum mostra até 4 fotos por página. Ao adicionar marcos ou fotos, as páginas se ajustam. Dá para virar deslizando o dedo, pelas setas no rodapé ou pelas setas do teclado.

Os termos trancam a virada até ela aceitar, e a pergunta, até o "Sim". Textos muito compridos rolam dentro da própria página.

## 3. Adicionar fotos
1. Coloque as fotos originais (.jpg, .png ou .heic do iPhone) na pasta `fotos-originais/`.
2. Na pasta do site, rode:
   ```
   pip install pillow pillow-heif
   python ferramentas/otimizar-fotos.py
   ```
3. As fotos convertidas vão para `images/`, e o script imprime as linhas prontas para colar em `album`.
4. Para usar uma foto num marco, use o mesmo caminho em `foto: 'images/nome.webp'`.

Use sempre o `.webp` gerado pelo script. Um `.jpg` copiado direto para `images/` aparece no seu computador, mas o `.gitignore` não o publica, e a foto sairia quebrada no ar.

## 3b. Depois de editar: troque a versão
O navegador guarda o `conteudo.js`, o `app.js`, o `brincadeiras.js`, o `paginas.js` e o `style.css` em cache, e o site pode continuar mostrando a versão antiga. Sempre que publicar mudanças, aumente o número `?v=` nas linhas do `index.html` que carregam o `style.css`, o `conteudo.js`, o `app.js`, o `brincadeiras.js` e o `paginas.js` (por exemplo, de `?v=3` para `?v=4`).

## 3c. As brincadeiras
No `conteudo.js`, o bloco `brincadeiras` tem três partes pequenas. Cada uma tem `ativo: true`; troque por `ativo: false` para desligar só aquela parte (o resto do livro segue normal).

- **`entrada`**: na primeira visita, antes da capa, aparece um captcha de mentirinha ("Não sou um robô") e depois uma tela de terminal "hackeada". O captcha usa as fotos do `album` (as primeiras 9, repetindo se houver menos). Sem fotos no álbum, ele pula a grade. Dá para editar `captchaTitulo`, `captchaSemSelecao`, `captchaSucesso`, `hackeada`, `hackeadaSub` e a lista `terminal`, com as linhas que são digitadas uma a uma.
- **`termos`**: um interlúdio de contrato que aparece depois de "Nosso tempo". Edite `titulo`, `intro`, `aceito`, a lista `clausulas` (uma cláusula por linha) e a lista `desistencias`, as frases que o botão "Recusar" mostra a cada tentativa. Escreva `{tempo}` na `intro` e ele vira o tempo de namoro (ex.: "4 anos e 3 meses").
- **`voceMeAma`**: a pergunta antes da carta. A carta só aparece depois que ela responde "Sim". Edite `pergunta`, `resposta` e a lista `desistencias`.

A `entrada` só aparece uma vez por aparelho: o navegador lembra que ela já foi vista. Na última página aparece o link "rever a entrada", que faz a entrada tocar de novo. Para testar do zero, use esse link.

Quem usa mouse vê o botão de recusar fugir; no celular ele não foge, só vai desistindo a cada toque.

## 4. Música
A música toca pelo player oficial do YouTube, num cartão no começo do livro. No bloco `musica` do `conteudo.js`:

- **`youtube`**: o link do vídeo. Prefira o do canal oficial, que tem menos risco de sair do ar.
- **`titulo`** e **`artista`**: o texto embaixo do player.
- **`comecarEm`**: o ponto em que a música começa, em minutos e segundos (`'0:49'`). Use `''` para começar do início.
- **`tocarAoAbrir`**: tenta tocar assim que ela abre o envelope. O iPhone e alguns Androids bloqueiam isso; nesse caso, aparece um aviso embaixo do vídeo pedindo para tocar no play. Use `false` para nunca tocar sozinha.

O botão ♪ no canto pausa e retoma de qualquer página. O YouTube pode mostrar anúncio e precisa de internet. O player fica à vista na primeira página (regra do YouTube), então não o esconda pelo CSS.

Para usar um arquivo seu no lugar do YouTube, deixe `youtube: ''` e salve a música em `audio/musica.mp3`. Lembre que o arquivo fica público junto com o site.

## 5. Testar no computador
Abra a pasta no VS Code e use a extensão **Live Server** (ou rode `python -m http.server 8093` e acesse `http://localhost:8093`). Abrir o `index.html` direto pelo explorador de arquivos funciona, mas a música pode não carregar.

**Testes automáticos** (opcional, pasta `testes/`):
- Datas e conteúdo: no terminal, dentro da pasta do site, rode `node --test testes/app.test.js`. Também avisa se o `conteudo.js` tiver algum campo com problema.
- Brincadeiras: com o site aberto em `http://localhost:8093`, apague os dados do site (ou rode `localStorage.clear()` no console e recarregue) e, no console do navegador (F12), rode:
  `const t = await import('/testes/roteiro-navegador.js'); await t.rodarFluxo(); await t.rodarFalhas();`
  Cada um devolve `ok: true` e a lista do que falhou, se algo falhar. `rodarFluxo` passa pela entrada inteira, então depois dele a entrada conta como vista.

## 6. Publicar no GitHub Pages
O endereço configurado é `https://damianrey.github.io/valentines_site/`, o mesmo do QR code `Untitled 1.png`.
1. No GitHub, crie (ou abra) o repositório **`valentines_site`** na conta `damianrey`.
2. Envie os arquivos do site usando git: o `.gitignore` deixa de fora as fotos originais, as fotos sem uso e as notas internas. Se preferir arrastar pela página do GitHub, o `.gitignore` **não vale**: envie só `index.html`, `css/`, `js/`, os `.webp` de `images/` e a `images/preview.jpg`.
3. Em **Settings → Pages**, escolha a branch `main` e a pasta `/ (root)` e salve.
4. Em alguns minutos o site fica no ar. Escaneie o QR code para conferir.

**Privacidade:** no plano gratuito do GitHub, o repositório precisa ser público. Qualquer pessoa com o endereço vê as fotos e os textos. O site pede aos buscadores para não aparecer nos resultados, mas isso não é uma senha.

A prévia do link no WhatsApp usa o endereço completo da `images/preview.jpg` (linha `og:image` no `index.html`). Se o site mudar de endereço, troque essa linha.
