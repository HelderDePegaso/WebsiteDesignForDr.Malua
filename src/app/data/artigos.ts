export interface Artigo {
  slug: string;
  titulo: string;
  subtitulo: string;
  categoria: string;
  data: string;
  tempoLeitura: number;
  imagemId: string;
  resumo: string;
  corpo: string[];
  destaque?: boolean;
}

export const CATEGORIAS = ["Todos", "Ansiedade", "Depressão", "Relacionamentos", "Autoconhecimento", "Parentalidade", "Trauma"];

export const ARTIGOS: Artigo[] = [
  {
    slug: "ansiedade-o-que-e-e-como-tratar",
    titulo: "Ansiedade: o que é, por que acontece e como tratar",
    subtitulo: "Uma visão clínica sobre o transtorno mais prevalente do nosso tempo",
    categoria: "Ansiedade",
    data: "2024-11-15",
    tempoLeitura: 8,
    imagemId: "1506126613408-eca4d3caf457",
    resumo: "A ansiedade afeta mais de 264 milhões de pessoas no mundo. Neste artigo, exploro o que acontece no cérebro quando ansiedade se instala, quando é saudável e quando se torna um problema clínico.",
    destaque: true,
    corpo: [
      "A ansiedade é uma resposta emocional natural do organismo perante situações de ameaça ou incerteza. Em doses adequadas, serve-nos: ajuda-nos a preparar para uma apresentação importante, a evitar situações de risco, a permanecer atentos.",
      "O problema surge quando essa resposta se torna desproporcional, persistente e começa a interferir com o funcionamento diário. É aí que falamos de transtorno de ansiedade — uma categoria clínica que inclui o Transtorno de Ansiedade Generalizada (TAG), o Transtorno do Pânico, a Fobia Social, entre outros.",
      "Do ponto de vista neurobiológico, a ansiedade envolve a ativação da amígdala — uma estrutura cerebral central na deteção de ameaças — e a consequente libertação de cortisol e adrenalina. O corpo entra em modo de 'luta ou fuga', mesmo quando não há perigo real.",
      "O tratamento mais eficaz combina psicoterapia, nomeadamente Terapia Cognitivo-Comportamental (TCC), com estratégias de regulação do sistema nervoso como a respiração diafragmática, o relaxamento muscular progressivo e o mindfulness. Em casos mais severos, a farmacoterapia pode ser indicada em conjunto.",
      "Se sente que a ansiedade está a limitar a sua vida, saiba que existe tratamento eficaz. O primeiro passo é procurar avaliação clínica.",
    ],
  },
  {
    slug: "depressao-mitos-e-verdades",
    titulo: "Depressão: 7 mitos que precisam de ser desmontados",
    subtitulo: "O estigma em torno da depressão continua a impedir que muitas pessoas procurem ajuda",
    categoria: "Depressão",
    data: "2024-10-28",
    tempoLeitura: 6,
    imagemId: "1474631245212-d15c615fa20d",
    resumo: "\"É fraqueza\", \"basta querer\", \"é coisa da cabeça\" — os mitos sobre depressão têm consequências reais. Neste artigo, desmonto os sete mais comuns com base na evidência científica.",
    destaque: true,
    corpo: [
      "A depressão é uma das doenças mais prevalentes do mundo e, ao mesmo tempo, uma das mais incompreendidas. O estigma associado continua a ser uma barreira real ao tratamento.",
      "Mito 1: A depressão é fraqueza de carácter. Falso. A depressão tem bases neurobiológicas documentadas, incluindo alterações nos neurotransmissores serotonina, dopamina e noradrenalina. Não é uma escolha nem um sinal de fraqueza.",
      "Mito 2: 'Basta pensar positivo.' Infelizmente não. A reestruturação cognitiva é parte do tratamento, mas nunca um substituto simplista ao trabalho terapêutico aprofundado.",
      "Mito 3: Só afeta pessoas com problemas sérios na vida. Errado. A depressão pode surgir mesmo em pessoas com vidas objetivamente estáveis. Não precisa de justificação externa.",
      "Mito 4: Os antidepressivos criam dependência. Não são substâncias de dependência no sentido clínico. A descontinuação, quando indicada, deve ser feita gradualmente e sob supervisão médica.",
      "Mito 5: A terapia não funciona. A TCC tem taxas de eficácia documentadas de 60-80% no tratamento da depressão ligeira a moderada.",
      "Se reconhece os sinais de depressão em si ou em alguém próximo, por favor procure ajuda. O tratamento funciona.",
    ],
  },
  {
    slug: "como-comunicar-melhor-no-casal",
    titulo: "Comunicação no casal: o que os casais felizes fazem diferente",
    subtitulo: "A investigação de John Gottman revelou padrões claros que distinguem relações saudáveis das que estão em risco",
    categoria: "Relacionamentos",
    data: "2024-10-10",
    tempoLeitura: 7,
    imagemId: "1516575334481-f03352cc33c6",
    resumo: "O psicólogo John Gottman identificou os 'quatro cavaleiros do apocalipse' relacional. Conheça os padrões que destroem relações e as alternativas que as fortalecem.",
    corpo: [
      "Depois de décadas a estudar casais em laboratório, John Gottman identificou com 94% de precisão quais os casais que se iriam divorciar — apenas observando como comunicavam durante 15 minutos.",
      "Os quatro padrões mais destrutivos que identificou foram: a crítica (atacar o carácter da pessoa em vez de abordar o comportamento), o desprezo (a forma mais corrosiva — inclui sarcasmo, ironias e linguagem corporal desdenhosa), a defensividade (recusar responsabilidade) e o bloqueio (fechar-se completamente à comunicação).",
      "Mas a investigação de Gottman não é sombria. Identificou também o que os casais estáveis fazem de diferente: mantêm um rácio positivo de pelo menos 5 interações positivas para cada negativa, constroem 'mapas do amor' (conhecimento profundo do mundo interno do parceiro) e respondem aos 'pedidos de conexão' do outro.",
      "Na terapia de casal, trabalho frequentemente na identificação destes padrões e na construção de alternativas concretas: a queixa específica em vez da crítica, a expressão de necessidade em vez da acusação.",
    ],
  },
  {
    slug: "mindfulness-para-iniciantes",
    titulo: "Mindfulness para iniciantes: um guia sem misticismos",
    subtitulo: "A prática de atenção plena tem evidência científica sólida — e não requer velas nem incenso",
    categoria: "Autoconhecimento",
    data: "2024-09-22",
    tempoLeitura: 5,
    imagemId: "1499209974431-9dddcece7f88",
    resumo: "O mindfulness é uma ferramenta clínica com décadas de investigação por trás. Neste artigo explico o que é, o que não é, e como começar hoje.",
    corpo: [
      "Mindfulness é, simplesmente, a capacidade de prestar atenção ao momento presente de forma intencional e sem julgamento. Não requer crença espiritual, velas nem posições específicas.",
      "A investigação nas últimas décadas mostrou que a prática regular de mindfulness reduz marcadores de stress como o cortisol, aumenta a espessura cortical em regiões associadas à regulação emocional, e melhora significativamente os sintomas de ansiedade e depressão.",
      "A prática MBSR (Mindfulness-Based Stress Reduction), desenvolvida por Jon Kabat-Zinn na Universidade de Massachusetts, é um protocolo de 8 semanas com evidência robusta para dor crónica, ansiedade, burnout e depressão recorrente.",
      "Como começar: reserve 5 minutos diários. Sente-se confortavelmente. Direcione a atenção para a respiração — a sensação do ar a entrar e sair. Quando a mente divagar (e irá — é normal), note sem julgamento e regresse à respiração. É simples. Não é fácil. Mas o músculo da atenção treina-se.",
    ],
  },
  {
    slug: "criancas-e-ecras-o-que-dizem-os-estudos",
    titulo: "Crianças e ecrãs: o que a investigação realmente diz",
    subtitulo: "Nem o pânico moral nem a permissividade total são respostas informadas. A ciência oferece um caminho do meio.",
    categoria: "Parentalidade",
    data: "2024-09-05",
    tempoLeitura: 9,
    imagemId: "1536640712-4d4c36ff0e4e",
    resumo: "O tempo de ecrã prejudica sempre? Depende da idade, do conteúdo, do contexto e da mediação parental. Um resumo da evidência atual.",
    corpo: [
      "Nos últimos anos multiplicaram-se os alertas sobre o impacto dos ecrãs nas crianças. Mas o que diz realmente a investigação científica — sem exageros mediáticos?",
      "Para crianças abaixo dos 18-24 meses, a evidência sugere que o ecrã (exceto videochamadas com familiares) oferece poucos benefícios e pode interferir com o desenvolvimento da linguagem, se substituir interação real.",
      "Entre os 2 e os 5 anos, o conteúdo e a mediação importam muito mais do que o tempo bruto. Conteúdo educativo de qualidade (ex: Sesame Street) com envolvimento parental ativo tem resultados diferentes de visualização passiva e solitária.",
      "Para crianças mais velhas e adolescentes, a questão é mais complexa. O uso social das redes tem associação com maior ansiedade, sobretudo em raparigas. Mas jogos cooperativos podem desenvolver capacidades de resolução de problemas.",
      "A recomendação que faço às famílias: regulação com diálogo, não proibição unilateral. Interesse genuíno pelo que os filhos consomem. E proteger o tempo de sono, que é o indicador mediador mais consistente.",
    ],
  },
  {
    slug: "trauma-o-que-e-e-como-se-cura",
    titulo: "Trauma: o que é, como fica no corpo e como se cura",
    subtitulo: "O trauma não é o evento em si — é o que fica dentro de nós depois",
    categoria: "Trauma",
    data: "2024-08-18",
    tempoLeitura: 10,
    imagemId: "1518531933922-f5a5fdd39e3a",
    resumo: "Bessel van der Kolk escreveu que 'o corpo guarda as marcas'. Neste artigo explico o que é o trauma psicológico, como se manifesta e quais as abordagens terapêuticas mais eficazes.",
    corpo: [
      "Trauma, do grego, significa 'ferida'. Em psicologia, referimo-nos a experiências que excedem a capacidade do sistema nervoso de processar e integrar — deixando traços que moldam como sentimos, pensamos e nos relacionamos.",
      "O trauma pode ser grande (trauma com T maiúsculo: acidentes, violência, abuso, guerra) ou acumulativo (pequenos T: negligência emocional crónica, humilhações repetidas, ambiente familiar imprevisível).",
      "O investigador Bessel van der Kolk mostrou que o trauma se armazena no corpo — não apenas como memória narrativa, mas como padrões de tensão muscular, hipervigilância do sistema nervoso e alterações na regulação do cortisol.",
      "As abordagens terapêuticas com evidência mais robusta incluem EMDR (Eye Movement Desensitization and Reprocessing), Somatic Experiencing e TCC focada no trauma. Todas trabalham com a integração da experiência traumática — não a sua supressão.",
      "O processo de cura do trauma não é linear. Mas com o suporte adequado, é possível passar de sobreviver para viver plenamente.",
    ],
  },
];
