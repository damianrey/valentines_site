// =====================================================================
//  CONTEÚDO DO SITE — este é o único arquivo que você precisa editar.
//  Veja o passo a passo em COMO-EDITAR.md.
//
//  Regras rápidas:
//  - Textos ficam entre aspas simples: 'assim'.
//  - Para usar apóstrofo dentro do texto, escreva \' (ex.: 'D\'Ávila').
//  - Cada item de uma lista termina com vírgula.
//  - Datas no formato 'AAAA-MM-DD' (ex.: '2022-08-12').
// =====================================================================

window.CONTEUDO = {
    // Data em que o namoro começou
    dataInicio: '2022-08-12',

    // Aniversário dela no formato 'MM-DD' (ex.: '03-25'). Deixe '' para não usar.
    aniversarioDela: '03-28',

    // Capa (o envelope)
    capa: {
        titulo: 'o amor da minha vida',
        subtitulo: 'um livrinho das nossas memórias'
    },

    // Capítulo I — Como tudo começou
    comeco: {
        texto: 'Foi nesse dia que começou a melhor parte da minha vida. Desde então, cada página da nossa história ficou mais bonita.'
    },

    // Capítulo III — Linha do tempo (em ordem de data)
    // foto é opcional: deixe '' para um marco só com texto.
    marcos: [
        {
            data: '2022-08-12',
            titulo: 'Os primeiros dias',
            texto: 'Uma das nossas fotos mais antigas. Mal sabia eu quanta história vinha pela frente.',
            foto: 'images/primeiros-dias.webp'
        },
        {
            data: '2025-07-24',
            titulo: 'Um dia em Holambra',
            texto: 'Tamancos coloridos, flores, guarda-chuvas no céu e um moinho só para a gente.',
            foto: 'images/moinho-jardim.webp'
        },
        {
            data: '2026-07-21',
            titulo: 'Serra Negra',
            texto: 'A nossa Fontana di Trevi, bem mais perto de casa.',
            foto: 'images/fonte.webp'
        },
        {
            data: '2026-11-14',
            titulo: 'O mar do Guarujá',
            texto: 'Uma varanda, o barulho das ondas e você do meu lado.',
            foto: 'images/varanda-praia-2.webp'
        }
    ],

    // Capítulo IV — Álbum (a legenda é opcional: deixe '' para não mostrar)
    // As 9 primeiras também aparecem na grade do captcha.
    album: [
        { foto: 'images/primeiros-dias.webp', legenda: '' },
        { foto: 'images/ciclovia.webp', legenda: '' },
        { foto: 'images/fantasia.webp', legenda: '' },
        { foto: 'images/parede-cinza.webp', legenda: '' },
        { foto: 'images/telhado.webp', legenda: '' },
        { foto: 'images/parede-de-pedra.webp', legenda: '' },
        { foto: 'images/tamancos.webp', legenda: 'Holambra' },
        { foto: 'images/moinho-jardim.webp', legenda: 'Holambra' },
        { foto: 'images/moinho.webp', legenda: 'Holambra' },
        { foto: 'images/guarda-chuvas.webp', legenda: 'Holambra' },
        { foto: 'images/academia.webp', legenda: '' },
        { foto: 'images/1000079682.webp', legenda: '' },
        { foto: 'images/ponte.webp', legenda: 'Piracicaba' },
        { foto: 'images/tijolinhos.webp', legenda: 'Piracicaba' },
        { foto: 'images/carro.webp', legenda: '' },
        { foto: 'images/parede-verde.webp', legenda: '' },
        { foto: 'images/academia-2.webp', legenda: '' },
        { foto: 'images/sofa-couro.webp', legenda: '' },
        { foto: 'images/por-do-sol.webp', legenda: '' },
        { foto: 'images/fonte.webp', legenda: 'Serra Negra' },
        { foto: 'images/almoco.webp', legenda: 'Serra Negra' },
        { foto: 'images/restaurante-noite.webp', legenda: '' },
        { foto: 'images/noite.webp', legenda: '' },
        { foto: 'images/porta-madeira.webp', legenda: '' },
        { foto: 'images/sofa.webp', legenda: '' },
        { foto: 'images/varanda-praia.webp', legenda: 'Guarujá' },
        { foto: 'images/varanda-praia-2.webp', legenda: 'Guarujá' },
        { foto: 'images/praia.webp', legenda: 'Guarujá' },
        { foto: 'images/vitrine.webp', legenda: '' }
    ],

    // Capítulo V — Motivos pelos quais te amo
    motivos: [
        'O seu sorriso, que deixa qualquer dia melhor.',
        'O jeito como você cuida de mim.',
        'A liberdade de ser eu mesmo quando estou com você.',
        'As nossas risadas sem motivo nenhum.',
        'A sua coragem e a sua força.',
        'A leveza que você traz para tudo.',
        'O seu abraço, que é o meu lugar favorito.',
        'Os meus planos, porque agora você está em todos eles.'
    ],

    // Capítulo VI — Carta final (cada item é um parágrafo)
    carta: [
        'Minha gata,',
        'cada dia ao seu lado é um presente. Sou muito grato por todos os momentos que tivemos juntos.',
        'Que Deus continue abençoando nosso relacionamento!'
    ],
    assinatura: 'Te amo muitão!',

    // Foto surpresa no fim da carta
    surpresa: {
        botao: 'Tem mais uma coisa…',
        foto: 'images/imagem-secreta.webp'
    },

    // Música: link do YouTube (toca no player oficial, no começo do livro).
    // Para usar um arquivo seu, deixe youtube: '' e salve em audio/musica.mp3.
    musica: {
        youtube: 'https://www.youtube.com/watch?v=o_1aF54DO60',
        titulo: 'Young and Beautiful',
        artista: 'Lana Del Rey',
        comecarEm: '0:49', // minutos:segundos; '' para começar do início
        arquivo: 'audio/musica.mp3',
        tocarAoAbrir: true // começa a tocar quando ela abre o envelope
    },

    // Mensagens que aparecem no topo em datas especiais.
    // {anos} e {meses} são trocados pelos números certos.
    datasEspeciais: {
        aniversarioNamoro: 'Hoje fazemos {anos} de namoro! Feliz aniversário pra nós ❤',
        aniversarioDela: 'Feliz aniversário, meu amor! Hoje o dia é todo seu ❤',
        natal: 'Feliz Natal, meu amor! Meu presente favorito é você 🎄',
        mesversario: 'Feliz mêsversário! Hoje completamos {meses} juntos ❤'
    },

    // Brincadeiras (pequenas pegadinhas carinhosas). Em cada parte, 'ativo: false' desliga só ela.
    brincadeiras: {
        // Entrada: um captcha de mentirinha seguido de um "hackeamento" no terminal
        entrada: {
            ativo: true,
            captchaTitulo: 'Selecione todas as imagens com o amor da sua vida',
            captchaSemSelecao: 'Hmm… tem certeza? Olha de novo 👀',
            captchaSucesso: 'Verificado: você é minha humana favorita ✓',
            // Linhas que aparecem uma a uma no terminal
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

        // Termos de uso: contrato de renovação. {tempo} vira o tempo de namoro (ex.: '4 anos e 3 meses')
        termos: {
            ativo: true,
            titulo: 'Renovação do contrato',
            intro: 'Seu namoro completou {tempo}. Para renovar, leia e aceite os termos.',
            // (rascunho: troque pelas suas)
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
            // Textos que aparecem quando ela tenta fugir do botão
            desistencias: ['Tem certeza?', 'Pensa bem…', 'Última chance 🥺']
        },

        // Pergunta antes da carta
        voceMeAma: {
            ativo: true,
            pergunta: 'Antes da carta, uma pergunta importante: você me ama?',
            resposta: 'Eu sabia ❤',
            desistencias: ['Tem certeza?', 'Pensa bem…', 'Última chance 🥺']
        }
    }
};
