/**
 * Nove Fios — conteúdo central do site.
 * ------------------------------------------------------------------
 * Marca fictícia criada para demonstrar o template. Troque os valores
 * deste arquivo para adaptar o site a outra malharia. Tudo que é
 * específico de uma marca real está entre colchetes [...] ou usa
 * domínio de exemplo. Nenhum preço, composição, prazo, certificação,
 * depoimento ou fato histórico foi inventado.
 */
export const site = {
  brand: {
    name: 'Nove Fios',
    wordmark: 'nove fios',
    monogram: 'nf',
    tagline: 'Malharia de autor',
    foundedLabel: '[ANO]',
  },

  seo: {
    title: 'Nove Fios — Malharia de autor | O luxo mora no toque',
    description:
      'Nove Fios é uma malharia fictícia criada como template de site premium: tricô de ponto visível, caimento macio e acabamento em primeiro plano. Template privado, sem indexação.',
    noindex: true,
    themeColor: '#F3EFE7',
  },

  contact: {
    // Placeholders: troque pelos canais reais antes de publicar para um cliente.
    email: 'contato@exemplo.com',
    emailIsPlaceholder: true,
    whatsappLabel: '[WHATSAPP]',
    whatsappUrl: 'https://wa.me/5500000000000',
    instagramLabel: '[INSTAGRAM]',
    instagramUrl: 'https://www.instagram.com/',
    city: '[CIDADE] — [UF]',
    responseTime: '[PRAZO DE RESPOSTA]',
    formNote:
      'Formulário demonstrativo: ao enviar, abrimos seu aplicativo de e-mail com a mensagem pronta para contato@exemplo.com. Troque o endereço em src/data/site.js.',
  },

  nav: [
    { label: 'Coleção', href: '#colecao' },
    { label: 'O ponto', href: '#ponto' },
    { label: 'Do fio à peça', href: '#processo' },
    { label: 'Lookbook', href: '#lookbook' },
    { label: 'Sobre', href: '#sobre' },
    { label: 'Contato', href: '#contato' },
  ],

  hero: {
    eyebrow: 'Malharia de autor — [ESTAÇÃO / ANO]',
    titleLines: ['O luxo mora', 'no <em>toque</em>.'],
    description:
      'Tricô de ponto visível, caimento macio e acabamento que se sente antes de se ver. Poucas peças, feitas para ficar.',
    primaryCta: { label: 'Ver a coleção', href: '#colecao' },
    secondaryCta: { label: 'Conhecer o ponto', href: '#ponto' },
    image: 'hero',
    imageAlt:
      'Mulher de cabelo bob escuro e franja, de perfil, veste um suéter de tricô volumoso em tom areia contra uma parede quente de gesso.',
    issue: 'Caderno 01 — Inverno',
    scrollLabel: 'Descer',
  },

  marquee: ['Fio', 'Ponto', 'Caimento', 'Acabamento', 'Tempo'],

  manifesto: {
    eyebrow: 'Manifesto',
    quote: 'Há roupas que se vestem.<br><em>Outras, se habitam.</em>',
    text: 'A Nove Fios olha para o tricô pelo que ele tem de mais simples e mais difícil: ser macio sem perder forma, ser quente sem pesar, ser bonito sem pedir atenção.',
  },

  collection: {
    eyebrow: '01 — Coleção',
    title: 'Poucas peças.<br><em>Muito tempo</em> em cada ponto.',
    description:
      'Uma coleção contínua, pensada para atravessar estações. Escolha a cor e o tamanho; a foto acompanha a cor selecionada.',
    note: 'Peças, cores e tamanhos são fictícios neste template. Preços, composição e links de compra são placeholders.',
    products: [
      {
        id: 'sueter-serra',
        index: '01',
        name: 'Suéter Serra',
        category: 'Suéter',
        tagline: 'Gola alta, ombro caído e punhos generosos.',
        description:
          'O ponto volumoso aparece por inteiro: gola, punhos e barra em nervura, corpo levemente amplo. Para usar sozinho ou sobre camisa.',
        colors: [
          {
            id: 'aveia',
            name: 'Aveia',
            hex: '#D8C8B2',
            image: 'serra-aveia',
            alt: 'Modelo de cabelo bob escuro com franja, olhando para baixo, com os braços cruzados sob o queixo, veste suéter de tricô grosso em tom aveia.',
          },
          {
            id: 'areia',
            name: 'Areia',
            hex: '#C8B295',
            image: 'serra-areia',
            alt: 'A mesma modelo, de perfil, veste o suéter de tricô grosso em tom areia contra fundo de gesso quente.',
          },
          {
            id: 'mel',
            name: 'Mel',
            hex: '#B89366',
            image: 'serra-mel',
            alt: 'A mesma modelo, com um braço levantado sobre a cabeça, veste o suéter de tricô grosso em tom mel.',
          },
        ],
        sizes: ['P', 'M', 'G', 'GG'],
        composition: '[COMPOSIÇÃO]',
        care: '[CUIDADOS]',
        price: '[PREÇO]',
        buyUrl: 'https://exemplo.com/comprar/sueter-serra',
      },
      {
        id: 'cardiga-orvalho',
        index: '02',
        name: 'Cardigã Orvalho',
        category: 'Cardigã',
        tagline: 'Longo, envolvente, com gola de nervura e bolsos.',
        description:
          'Um cardigã para vestir por cima de tudo quando a luz fica baixa. O comprimento alongado e o ponto texturizado fazem o caimento.',
        colors: [
          {
            id: 'marfim',
            name: 'Marfim',
            hex: '#EBE1D2',
            image: 'orvalho-marfim',
            alt: 'Mulher de cabelo cacheado sentada em poltrona verde junto à janela, lendo um livro, com cardigã longo de tricô marfim e calça de tricô combinando.',
          },
          {
            id: 'aveia',
            name: 'Aveia',
            hex: '#D4C2A8',
            image: 'orvalho-aveia',
            alt: 'A mesma mulher de cabelo cacheado, na mesma poltrona verde, segurando uma xícara e vestindo o cardigã longo de tricô em tom aveia.',
          },
        ],
        sizes: ['P', 'M', 'G', 'GG'],
        composition: '[COMPOSIÇÃO]',
        care: '[CUIDADOS]',
        price: '[PREÇO]',
        buyUrl: 'https://exemplo.com/comprar/cardiga-orvalho',
      },
      {
        id: 'cachecol-bruma',
        index: '03',
        name: 'Cachecol Bruma',
        category: 'Acessório',
        tagline: 'Volumoso, macio, para enrolar até esconder o queixo.',
        description:
          'Ponto largo em destaque, laçadas cheias e uma presença quase escultural. Um cachecol para ser usado como abraço.',
        colors: [
          {
            id: 'areia',
            name: 'Areia',
            hex: '#C9B9A4',
            image: 'bruma-areia',
            alt: 'Cachecol de tricô muito volumoso em tom areia enrolado no pescoço e nos ombros, segurado pelas mãos, sobre uma camisa branca.',
          },
          {
            id: 'carvao',
            name: 'Carvão',
            hex: '#3A3A38',
            image: 'bruma-carvao',
            alt: 'O mesmo cachecol de tricô volumoso em tom carvão, enrolado no pescoço e nos ombros sobre uma camisa branca.',
          },
        ],
        sizes: ['Único'],
        composition: '[COMPOSIÇÃO]',
        care: '[CUIDADOS]',
        price: '[PREÇO]',
        buyUrl: 'https://exemplo.com/comprar/cachecol-bruma',
      },
      {
        id: 'manta-silencio',
        index: '04',
        name: 'Manta Silêncio',
        category: 'Casa',
        tagline: 'Ponto grosso, dobra macia, presença de objeto.',
        description:
          'Para o sofá, a poltrona de leitura ou o fim da tarde. Uma manta de tricô com relevo fundo e caimento que convida ao toque.',
        colors: [
          {
            id: 'aveia',
            name: 'Aveia',
            hex: '#DDD2C0',
            image: 'manta-aveia',
            alt: 'Manta de tricô grosso em tom aveia, dobrada e torcida em dobras macias sobre roupa de cama de linho marfim.',
          },
          {
            id: 'musgo',
            name: 'Musgo',
            hex: '#5E654B',
            image: 'manta-musgo',
            alt: 'Manta de tricô grosso em tom musgo, dobrada e torcida em dobras macias sobre roupa de cama de linho marfim.',
          },
          {
            id: 'argila',
            name: 'Argila',
            hex: '#A96548',
            image: 'manta-argila',
            alt: 'Manta de tricô grosso em tom argila, dobrada e torcida em dobras macias sobre roupa de cama de linho marfim.',
          },
        ],
        sizes: ['Único'],
        composition: '[COMPOSIÇÃO]',
        care: '[CUIDADOS]',
        price: '[PREÇO]',
        buyUrl: 'https://exemplo.com/comprar/manta-silencio',
      },
    ],
  },

  stitch: {
    eyebrow: '02 — O ponto de perto',
    titleLines: ['O relevo que se vê.', 'O macio que <em>se sente</em>.'],
    intro:
      'Aproxime-se. É no ponto que o tricô revela o que tem de melhor: a laçada, a nervura, o pequeno espaço de ar entre um fio e outro.',
    steps: [
      {
        index: '01',
        label: 'O relevo',
        title: 'A luz descobre o ponto.',
        text: 'Cada laçada projeta uma sombra mínima. É esse relevo que dá profundidade à peça mesmo quando ela está parada.',
      },
      {
        index: '02',
        label: 'A maciez',
        title: 'O fio encontra o ar.',
        text: 'O tricô é uma estrutura aberta: o ponto respira, cede e volta. O toque macio não é ausência de forma — é forma com folga.',
      },
      {
        index: '03',
        label: 'O tempo',
        title: 'O acabamento é silencioso.',
        text: 'Barra, punho e gola terminam o que o ponto começou. Bem feitos, não pedem atenção: apenas duram e acompanham o corpo.',
      },
    ],
    colors: [
      {
        id: 'aveia',
        name: 'Aveia',
        hex: '#D8C8B2',
        image: 'ponto-aveia',
        alt: 'Close extremo de tricô com tranças e pontos em relevo no tom aveia.',
        note: 'O ponto em sua leitura mais clara.',
      },
      {
        id: 'musgo',
        name: 'Musgo',
        hex: '#5E654B',
        image: 'ponto-musgo',
        alt: 'Close extremo do mesmo tricô com tranças e pontos em relevo no tom musgo.',
        note: 'A mesma trama sob uma luz mais funda.',
      },
      {
        id: 'argila',
        name: 'Argila',
        hex: '#A96548',
        image: 'ponto-argila',
        alt: 'Close extremo do mesmo tricô com tranças e pontos em relevo no tom argila.',
        note: 'O relevo ganha temperatura.',
      },
    ],
    caption: 'Detalhe do ponto — [NOME DO PONTO] · [COMPOSIÇÃO DO FIO]',
  },

  process: {
    eyebrow: '03 — Do fio à peça',
    title: 'Antes do ponto,<br><em>o gesto</em>.',
    description:
      'Quatro etapas, nenhuma pressa. O que muda de um ateliê para outro é o detalhe; o que fica igual é o cuidado.',
    cta: { label: 'Ver as peças prontas', href: '#colecao' },
    steps: [
      {
        id: 'fio',
        index: '01',
        label: 'O fio',
        title: 'Escolher é o primeiro ponto.',
        text: 'Antes da agulha, há uma decisão sobre toque, peso e memória. O fio define como a peça vai cair e como vai envelhecer junto com quem a veste.',
        note: '[ORIGEM DO FIO] · [COMPOSIÇÃO]',
        image: 'fio-novelo',
        alt: 'Mãos segurando agulhas de tricô sobre uma mesa com novelos de lã em tons naturais e um pequeno swatch de tricô.',
      },
      {
        id: 'maos',
        index: '02',
        label: 'As mãos',
        title: 'O ritmo mora no pulso.',
        text: 'Cada ponto é uma pequena repetição que nunca é idêntica à anterior. É essa variação mínima que dá vida ao tricô e faz a peça parecer feita para um corpo, não para um molde.',
        note: '[PROCESSO ARTESANAL]',
        image: 'fio-detalhe',
        alt: 'Detalhe de mulher com suéter de tricô aveia e saia fluida, mostrando a manga longa e o punho canelado.',
      },
      {
        id: 'ponto',
        index: '03',
        label: 'O ponto',
        title: 'A estrutura é macia.',
        text: 'Nervuras, tranças e pontos altos constroem uma arquitetura que se move. De perto, o que parece simples revela camadas de fio, sombra e ar.',
        note: '[NOME DO PONTO]',
        image: 'ponto-aveia',
        alt: 'Macro de tricô de lã em tom aveia com tranças e nervuras, mostrando a laçada do fio.',
      },
      {
        id: 'peca',
        index: '04',
        label: 'A peça',
        title: 'Pronta para ser habitada.',
        text: 'O acabamento fecha o ciclo: gola, barra e punhos alinham o caimento e deixam o corpo livre. A partir daí, a peça só pede uso — e o tempo faz o resto.',
        note: '[TEMPO DE PRODUÇÃO]',
        image: 'look-2',
        alt: 'Modelo de cabelo bob sentada no chão, apoiada em uma parede de gesso, vestindo suéter de tricô aveia e calça branca.',
      },
    ],
  },

  lookbook: {
    eyebrow: '04 — Lookbook',
    title: 'Caderno de inverno',
    subtitle: 'Quatro imagens, uma mesma luz. O tricô em uso, sem pressa.',
    items: [
      {
        index: '01',
        image: 'look-1',
        alt: 'Modelo de cabelo bob com os braços levantados sobre a cabeça, vestindo suéter de tricô grosso em tom mel.',
        caption: 'Suéter Serra, em Mel.',
        meta: 'Luz de estúdio, fim de tarde.',
        size: 'tall',
        speed: -7,
      },
      {
        index: '02',
        image: 'look-2',
        alt: 'Modelo sentada no chão junto a uma parede quente, com suéter de tricô aveia e calça branca, olhando para o chão.',
        caption: 'O mesmo fio, outra pausa.',
        meta: 'Suéter Serra, em Aveia.',
        size: 'medium',
        speed: 8,
      },
      {
        index: '03',
        image: 'look-3',
        alt: 'Vista de costas de uma mulher de cabelo curto loiro com um cardigã de tricô aveia caindo pelas costas, diante de uma janela iluminada.',
        caption: 'O tricô visto por trás.',
        meta: 'Cardigã em repouso, luz de janela.',
        size: 'medium',
        speed: -5,
      },
      {
        index: '04',
        image: 'look-4',
        alt: 'Detalhe do tronco e da barra canelada de um suéter de tricô aveia usado com calça branca.',
        caption: 'Barra, ponto, dobra.',
        meta: 'Detalhe de acabamento.',
        size: 'small',
        speed: 6,
      },
    ],
  },

  about: {
    eyebrow: '05 — Sobre',
    title: 'Feito para ficar.<br><em>Pensado para tocar.</em>',
    image: 'sobre-retrato',
    imageAlt:
      'Mulher de cabelo curto e olhar sereno, de perfil, com suéter de tricô grosso em tom bege, junto a uma janela em arco de paredes claras.',
    history:
      '[HISTÓRIA DA MARCA — origem, fundador(a), ano e cidade. Substitua este bloco pela trajetória real antes de publicar.]',
    paragraphs: [
      'O que se pode dizer sem inventar passado é sobre o olhar: o tricô interessa pelo que ele exige. Exige tempo, mão treinada e a paciência de deixar o fio trabalhar.',
      'Por isso, a Nove Fios se organiza em torno de três palavras simples — toque, tempo e permanência. Elas guiam a escolha dos pontos, o desenho das peças e o modo como o site se apresenta.',
    ],
    values: [
      {
        title: 'Toque',
        text: 'A primeira impressão de uma malha é tátil. O desenho começa pelo que as mãos entendem antes dos olhos.',
      },
      {
        title: 'Tempo',
        text: 'Cada etapa tem seu ritmo: [TEMPO DE PRODUÇÃO]. Pressa não é valor aqui.',
      },
      {
        title: 'Permanência',
        text: 'Menos lançamentos, mais repetição. Uma peça que envelhece bem é aquela que continua sendo escolhida.',
      },
    ],
  },

  faq: {
    eyebrow: '06 — Perguntas frequentes',
    title: 'O que costumam<br><em>nos perguntar</em>.',
    items: [
      {
        question: 'Qual é a composição das peças?',
        answer:
          'Cada peça tem sua ficha técnica com [COMPOSIÇÃO] e [CUIDADOS]. Neste template, esses dados aparecem como placeholders no catálogo e devem ser preenchidos com a informação real de cada lote antes de vender.',
      },
      {
        question: 'Como escolher o tamanho certo?',
        answer:
          'As modelagens são amplas e as medidas variam de peça para peça. Consulte a [GUIA DE MEDIDAS] e, em caso de dúvida, fale com o atendimento pelo WhatsApp informando altura, busto e o caimento que prefere.',
      },
      {
        question: 'Como cuidar de uma peça de tricô?',
        answer:
          'Siga sempre a etiqueta de [CUIDADOS] que acompanha a peça. Como orientação geral para este template, evite torcer, pendurar no varal e secar em superfície plana — mas as instruções finais devem vir do produtor do fio.',
      },
      {
        question: 'Qual é o prazo de produção e entrega?',
        answer:
          'O prazo depende da peça, da cor e da demanda do ateliê. Preencha aqui com [PRAZO DE PRODUÇÃO] e [PRAZO DE ENTREGA] antes de publicar. Nenhum prazo real foi inventado neste template.',
      },
      {
        question: 'Como funcionam trocas e devoluções?',
        answer:
          'Nossa política é [POLÍTICA DE TROCA E DEVOLUÇÃO — prazo, condições e como solicitar]. Este texto é um placeholder e precisa ser substituído pela política real, revisada juridicamente.',
      },
      {
        question: 'Vocês atendem lojas e encomendas especiais?',
        answer:
          'Sim. Para atacado, cores exclusivas ou peças sob medida, escreva para contato@exemplo.com com o assunto “Atacado / encomenda especial”. As condições são [CONDIÇÕES PARA ATACADO E ENCOMENDAS].',
      },
    ],
  },

  contactSection: {
    eyebrow: '07 — Contato',
    title: 'Vamos falar de fio,<br><em>forma e encomenda</em>.',
    text: 'Dúvidas sobre peças, tamanhos, encomendas especiais ou parcerias? Escolha o canal que preferir. Respondemos em [PRAZO DE RESPOSTA].',
    formTitle: 'Mande uma mensagem',
    subjects: ['Dúvida sobre uma peça', 'Tamanhos e caimento', 'Encomenda especial', 'Atacado e parcerias', 'Outro assunto'],
    submitLabel: 'Preparar e-mail',
  },

  footer: {
    note: 'Nove Fios é uma marca fictícia. Este site é um template demonstrativo, privado e sem indexação.',
    legal: ['[RAZÃO SOCIAL]', '[CNPJ]', '[ENDEREÇO]'],
    credits: 'Direção, design e desenvolvimento como estudo de template.',
  },

  loader: {
    words: ['Fio', 'Ponto', 'Caimento', 'Acabamento'],
    label: 'Tecendo a Nove Fios',
  },
};

export const imageManifest = {
  // preenchido em tempo de build por src/generated/images.json
};
