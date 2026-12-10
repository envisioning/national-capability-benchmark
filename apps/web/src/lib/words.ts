import { LEXICONS, countWord, formatCount, mergeOverride, ptCountWord } from '@ncb/core'
import type { Lang } from '@ncb/core'
import type { FlagFieldWords } from '@/components/FlagField'
import type { ConditionListWords } from '@/components/views/ConditionList'
import type { HistoryChartWords } from '@/components/views/CountryHistoryChart'

/**
 * Copy-rule helpers for text the viewer computes.
 *
 * The count in a heading is derived from the data it sits above, so it cannot
 * contradict the table underneath it. The rules still apply to a computed
 * number: counts up to nine are spelled out, and a sentence starts with a
 * capital. Both live here so every page spells the same number the same way.
 */

/**
 * The field chart's words in English. They live here rather than in the
 * chart's own client module so a server page can read them: a value exported
 * from a 'use client' file reaches a server component as a reference, not as
 * the object. See D136.
 */
export const FIELD_WORDS_EN: FlagFieldWords = {
  score: 'Score',
  confidence: 'Confidence',
  trend: 'Trend',
  highest: 'Highest',
  lowest: 'Lowest',
  noScore: 'no score',
  clamped: 'Clamped at the edge of the frame, so the real position is further out.',
  scoredOf: '{scored} of {total} capabilities scored.',
  clickFlag: ' Click the flag for the full profile.',
  aria: '{n} countries on a 0 to 100 scale. Median {median}.',
  legendNote: 'The shaded band is the middle half of the field and the line inside it is the median.',
  solidRing: 'Solid ring: usable or good evidence',
  brokenRing: 'Broken ring: thin evidence, opening further as confidence falls',
}

/** The field chart's words in a post, where it draws one country and its income peers (D197). */
export const POST_FIELD_WORDS_EN: FlagFieldWords = {
  ...FIELD_WORDS_EN,
  aria: '{n} countries on a 0 to 100 scale: one country and its income peers. Peer median {median}.',
  legendNote:
    'The shaded band is the middle half of the income peers and the line inside it is their median. The ringed flag is the country the gap belongs to.',
}

/** The conditions panel's words in English. */
export const CONDITION_WORDS_EN: ConditionListWords = {
  label: 'Conditions, not scored',
  intro:
    'What the country has to work with on this capability. The values are shown as the source published them and are not part of the score, the confidence or the trend. The rank counts the countries with a value, best first.',
  noValue: 'No value for this country. {definition}',
  rank: 'rank {rank} of {n}',
  stale: 'The value is from {year}, more than {age} years old.',
}

/** The reconstructed history chart's words in English. See D174 and D178. */
export const HISTORY_WORDS_EN: HistoryChartWords = {
  term: 'Reconstructed history',
  eyebrow: ', {from} to {to}, provisional',
  aria: '{country}, {label}: reconstruction {from} in {fromYear} and {to} in {toYear}',
  tooltip: '{year}: {m} of {n} indicators modelled',
  modelAxis: 'model',
  legendEstimate: "Reconstruction on today's {n} indicators, band 10th to 90th percentile",
  legendReplay: 'Replay on the values that existed each year',
  legendModelled: 'Darker means more indicators modelled',
  delta: '{delta} over {span} years',
  deltaRest: '({from} to {to}), band {lo} to {hi}',
  includesZero: ', which includes no change',
  medianChange: 'Median change:',
  cohorts: { all: 'all countries' },
  noneModelled: 'No indicator is modelled in any year.',
  modelled:
    'The model fills at least one of the {basket} indicators in {years} of {total} years, at most {peak}, last in {last}.',
  replayStarts: 'The replay starts in {year}, the first year with two indicators in force.',
  noReplay: 'No year before today has two indicators in force, so there is no replay.',
  neverScored: 'This never enters a score.',
  howBuilt: 'How it is built',
  everyCountry: 'every country and cohort',
}

/** The reconstructed history chart's words in Portuguese, for the Brazil layer. See D181. */
export const PT_HISTORY_WORDS: HistoryChartWords = {
  term: 'História reconstruída',
  eyebrow: ', de {from} a {to}, provisória',
  aria: '{country}, {label}: reconstrução {from} em {fromYear} e {to} em {toYear}',
  tooltip: '{year}: {m} de {n} indicadores modelados',
  modelAxis: 'modelo',
  legendEstimate: 'Reconstrução com os {n} indicadores de hoje, faixa do 10º ao 90º percentil',
  legendReplay: 'Pontuação da época, só com os valores que existiam em cada ano',
  legendModelled: 'Quanto mais escuro, mais indicadores modelados',
  delta: '{delta} em {span} anos',
  deltaRest: '(de {from} a {to}), faixa de {lo} a {hi}',
  includesZero: ', que inclui a ausência de mudança',
  medianChange: 'Mudança mediana:',
  cohorts: {
    all: 'todos os países',
    latam: 'América Latina',
    income_2000_q1: 'quartil de renda 1 de 4 em 2000, o mais baixo',
    income_2000_q2: 'quartil de renda 2 de 4 em 2000',
    income_2000_q3: 'quartil de renda 3 de 4 em 2000',
    income_2000_q4: 'quartil de renda 4 de 4 em 2000, o mais alto',
  },
  noneModelled: 'Nenhum indicador é modelado em nenhum ano.',
  modelled:
    'O modelo preenche pelo menos um dos {basket} indicadores em {years} de {total} anos, no máximo {peak} por ano, e pela última vez em {last}.',
  replayStarts: 'A pontuação da época começa em {year}, o primeiro ano com dois indicadores em vigor.',
  noReplay: 'Nenhum ano antes de hoje tem dois indicadores em vigor, por isso não há pontuação da época.',
  neverScored: 'Esta história nunca entra numa pontuação.',
  howBuilt: 'Como ela é construída (em inglês)',
  everyCountry: 'todos os países e grupos (em inglês)',
}

/* A count as prose, spelled out to nine: defined in core so the bench's
 * documents and the pages spell a count the same way. */
export { countWord, formatCount, ptCountWord }

/** The same word at the start of a sentence. */
export const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)


/** The field chart's words in Portuguese, for the Brazil layer. See D130. */
export const PT_FIELD_WORDS: FlagFieldWords = {
  score: 'Pontuação',
  confidence: 'Solidez',
  trend: 'Tendência',
  highest: 'Maior',
  lowest: 'Menor',
  noScore: 'sem pontuação',
  clamped: 'Limitado à borda da escala; a posição real fica além dela.',
  scoredOf: '{scored} de {total} capacidades com pontuação.',
  clickFlag: ' Clique na bandeira para ver o perfil completo.',
  aria: '{n} países numa escala de 0 a 100. Mediana {median}.',
  legendNote: 'A faixa sombreada é a metade central do campo, e a linha dentro dela é a mediana.',
  solidRing: 'Anel contínuo: evidência utilizável ou boa',
  brokenRing: 'Anel interrompido: evidência fraca, mais aberto quanto menor a solidez',
  locale: LEXICONS['pt-BR'].numberLocale,
}

/** The conditions panel's words in Portuguese, for the Brazil layer. See D130. */
export const PT_CONDITION_WORDS: ConditionListWords = {
  label: 'Condições, fora da pontuação',
  intro:
    'Com o que o país conta nesta capacidade. Os valores aparecem como a fonte os publicou e não entram na pontuação, na solidez da evidência nem na tendência. A posição conta os países com valor, do melhor para o pior.',
  noValue: 'Sem valor para este país. {definition}',
  rank: '{rank}º de {n}',
  stale: 'O valor é de {year}, com mais de {age} anos.',
}

const ES_COUNT_WORDS = ['ninguno', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve']

/** A count as Spanish prose: spelled out to nine, numerals from 10. */
export const esCountWord = (n: number): string => ES_COUNT_WORDS[n] ?? String(n)

/** The field chart's words in Spanish, for the Spanish layers. See D134. */
export const ES_FIELD_WORDS: FlagFieldWords = {
  score: 'Puntuación',
  confidence: 'Solidez',
  trend: 'Tendencia',
  highest: 'Más alta',
  lowest: 'Más baja',
  noScore: 'sin puntuación',
  clamped: 'Truncado en el borde de la escala, así que la posición real queda más allá.',
  scoredOf: '{scored} de {total} capacidades con puntuación.',
  clickFlag: ' Haga clic en la bandera para ver el perfil completo.',
  aria: '{n} países en una escala de 0 a 100. Mediana {median}.',
  legendNote: 'La franja sombreada es la mitad central del campo y la línea dentro de ella es la mediana.',
  solidRing: 'Anillo continuo: evidencia utilizable o buena',
  brokenRing: 'Anillo interrumpido: evidencia débil, más abierto cuanto menor es la solidez',
  locale: LEXICONS.es.numberLocale,
}

/** The conditions panel's words in Spanish, for the Spanish layers. See D134. */
export const ES_CONDITION_WORDS: ConditionListWords = {
  label: 'Condiciones, fuera de la puntuación',
  intro:
    'Lo que el país tiene para trabajar en esta capacidad. Los valores aparecen como la fuente los publicó y no entran en la puntuación, en la solidez ni en la tendencia. La posición cuenta los países con valor, del mejor al peor.',
  noValue: 'Sin valor para este país. {definition}',
  rank: '{rank}.º de {n}',
  stale: 'El valor es de {year}, con más de {age} años.',
}

/**
 * The words a layer page computes around its lexicon: a count, the field
 * chart, the conditions panel and the empty state. One entry per layer
 * language, so a map page reads one record and no `PT_` import. See D134.
 */
export type LayerWords = {
  countWord: (n: number) => string
  field: FlagFieldWords
  conditions: ConditionListWords
  /**
   * Shown where the published files are missing. The ground layer leaves it
   * out and reads the viewer's own English hint.
   */
  noData?: string
  /**
   * The words of the layer's own overview and agenda pages, where the layer
   * renders them through the shared `[layer]` route. Brazil's overview is a
   * page of its own, so Portuguese has none.
   */
  pages?: LayerPageWords
  /**
   * The words of the layer's subnational reading, where the layer has one.
   * Only Brazil's does, at `/brasil/estados`. See D69.
   */
  local?: LocalWords
}

/**
 * The subnational reading's words. Every number in them is a placeholder the
 * page fills from `data/out/subnational`, so no sentence states a value.
 */
export type LocalWords = {
  metaTitle: string
  metaDescription: string
  title: string
  headline: string
  nationalHeading: string
  nationalHint: string
  /** {countries} */
  nationalBody: string
  peersHeading: string
  peersHint: string
  /** {dimension} */
  peerStrongest: string
  peerNone: string
  /** {n} */
  statesHeading: string
  statesHint: string
  nationalValue: string
  stateRange: string
  /** {low} {high} */
  rangeValue: string
  /** {n} {date} */
  unitsCount: string
  reconciliationLabel: string
  reconciliation: Record<'aggregate' | 'independent' | 'context_only', string>
  /** {recomposed} {national} {residual} */
  reconciliationBody: string
  notAvailable: string
  source: string
  tableCaption: string
  unitColumn: string
  valueColumn: string
  gapColumn: string
  yearColumn: string
  direction: Record<'higher_better' | 'lower_better', string>
  institutionsHeading: string
  institutionsHint: string
  /** {nodes} {edges} */
  institutionsBody: string
  institutionsLink: string
  disputesHeading: string
  disputesHint: string
  disputesNone: string
  disputeStatus: Record<'submitted' | 'accepted' | 'rejected', string>
  missingFile: string
  missingCountry: string
}

/** Brazil's subnational reading in Portuguese. See D69. */
const PT_LOCAL_WORDS: LocalWords = {
  metaTitle: 'Estados brasileiros, NCB',
  metaDescription:
    'A variação entre as unidades da federação num indicador do NCB, ao lado da pontuação nacional do Brasil, com a fonte e a regra de conciliação.',
  title: 'O Brasil abaixo da pontuação nacional',
  headline:
    'A comparação internacional põe o Brasil ao lado de outros países. Esta página mostra o mesmo número nacional com os estados e as instituições à vista.',
  nationalHeading: 'A pontuação nacional é a primeira camada',
  nationalHint:
    'O radar reúne as nove capacidades nacionais. O texto ao lado diz o que o desenho pode e o que não pode dizer.',
  nationalBody:
    'A pontuação federal usa evidência comparável entre os {countries} países, por isso mostra onde a capacidade do Brasil se afasta da de seus pares. Ela não descreve cada estado, município ou sistema de entrega. Um ministério, um governo estadual e uma prefeitura enfrentam restrições diferentes e ainda assim contribuem para o mesmo resultado nacional. Esta página acrescenta a faixa dos estados num indicador, com fonte, e as contestações públicas às pontuações do Brasil. As duas ficam fora da pontuação. A média dos estados é um diagnóstico, e cada valor estadual traz o coeficiente e o ano que o publicador divulgou.',
  peersHeading: 'O Brasil ao lado de quatro pares',
  peersHint:
    'Cada radar usa as mesmas nove capacidades e a mesma escala. Abra um para ler o país ao lado do Brasil, linha a linha, na comparação internacional em inglês.',
  peerStrongest: 'Sinal atual mais forte: {dimension}.',
  peerNone: 'Nenhuma capacidade com pontuação nesta versão.',
  statesHeading: 'Um valor nacional e {n} unidades da federação',
  statesHint:
    'O piloto cobre um indicador. A faixa dos estados acrescenta detalhe e fica fora da comparação entre países.',
  nationalValue: 'Coeficiente nacional',
  stateRange: 'Faixa entre as unidades',
  rangeValue: '{low} a {high}',
  unitsCount: '{n} unidades da federação, {date}',
  reconciliationLabel: 'Regra de conciliação',
  reconciliation: {
    aggregate: 'agregado',
    independent: 'independente',
    context_only: 'só contexto',
  },
  reconciliationBody:
    'A média simples das unidades é {recomposed}, e o valor nacional é {national}, uma diferença de {residual}. Esse número mede a distância entre a leitura estadual e a estatística nacional. Ele não aponta falha em nenhuma das duas e fica fora da pontuação do NCB.',
  notAvailable: 'indisponível',
  source: 'Fonte',
  tableCaption: 'Valor de cada unidade da federação e diferença para o valor nacional',
  unitColumn: 'Unidade da federação',
  valueColumn: 'Valor',
  gapColumn: 'Diferença para o nacional',
  yearColumn: 'Ano',
  direction: {
    higher_better: 'Quanto maior o valor, melhor.',
    lower_better: 'Quanto menor o valor, mais igual a distribuição.',
  },
  institutionsHeading: 'Quem age no território',
  institutionsHint:
    'O mapa institucional explica funções e vínculos. Ele não mede desempenho e não altera as pontuações.',
  institutionsBody: 'A rede do Brasil tem {nodes} instituições e {edges} relações, cada uma com fonte.',
  institutionsLink: 'Abrir o mapa institucional',
  disputesHeading: 'As contestações ficam no registro nacional',
  disputesHint:
    'A lista mostra as contestações aceitas e as que aguardam revisão sobre o Brasil. As rejeitadas ficam de fora.',
  disputesNone: 'Ainda não há contestações aceitas ou em revisão sobre o Brasil.',
  disputeStatus: {
    submitted: 'aguardando revisão',
    accepted: 'aceita',
    rejected: 'rejeitada',
  },
  missingFile: 'O arquivo subnacional do Brasil não está disponível nesta implantação.',
  missingCountry: 'A pontuação do Brasil não está disponível nesta implantação.',
}

export type LayerPageWords = {
  /** {country} */
  overviewMetaTitle: string
  /** {country} */
  overviewMetaDescription: string
  /** {country} */
  overviewTitle: string
  /** {country} {count} {countries} */
  overviewIntro: string
  scoresHeading: string
  /** {n}: dimensions with a score. */
  scoresIntro: string
  readingsHeading: string
  mapLink: string
  agendaLink: string
  artefactsHeading: string
  /** {country} */
  artefactsIntro: string
  artefactsStructural: string
  /** {country} */
  agendaMetaTitle: string
  /** {country} */
  agendaMetaDescription: string
}

const ES_LAYER_WORDS: LayerWords = {
  countWord: esCountWord,
  field: ES_FIELD_WORDS,
  conditions: ES_CONDITION_WORDS,
  noData: 'Todavía no hay datos generados. Ejecute pnpm bench all en la raíz del repositorio y recargue.',
  pages: {
    overviewMetaTitle: '{country}, nueve capacidades, NCB',
    overviewMetaDescription:
      'La lectura en español de {countryTopic} en el NCB: la puntuación y la solidez de la evidencia de cada capacidad, el mapa entre los países de ingreso más parecido y la agenda calculada.',
    overviewTitle: '¿Qué puntuación obtiene {countryTopic} en cada capacidad?',
    overviewIntro:
      'Esta lectura de {countryTopic} se calcula a partir de los datos publicados y se recalcula en cada versión. Cada capacidad recibe una puntuación de 0 a 100 en una escala que fijan los {countries} países juntos, y al lado lleva la solidez de la evidencia, un segundo número de 0 a 1. Las capacidades no se suman y no hay puntuación general.',
    scoresHeading: 'Las nueve capacidades siguen el orden del modelo',
    scoresIntro:
      '{n} de las nueve tienen puntuación en esta versión. Cada nombre abre el mapa de esa capacidad.',
    readingsHeading: '¿Dónde seguir leyendo?',
    mapLink: 'El mapa de capacidades, frente a la mediana de los países de ingreso más parecido',
    agendaLink: 'La agenda de capacidades, con fuentes, vacíos y casos documentados',
    artefactsHeading: '¿Qué artefactos conocidos tocan estas puntuaciones?',
    artefactsIntro:
      'Un artefacto conocido es un lugar donde el modelo produce un número equivocado sobre el mundo. Estos son los que tocan las capacidades de {countryTopic}, descritos en inglés en la página de límites.',
    artefactsStructural: 'Valen para toda puntuación de la comparación',
    agendaMetaTitle: 'Agenda de capacidades de {countryTopic}, NCB',
    agendaMetaDescription:
      'La agenda de capacidades de {countryTopic}, calculada a partir de los datos publicados: las puntuaciones, la solidez de la evidencia y los vacíos de medición.',
  },
}

/**
 * The words of the European Portuguese layers: the Brazilian field and
 * conditions words with only what differs laid over them, and page words of
 * their own, because Brazil's overview is a page of its own and has none.
 * Every overview sentence names the country after "para" or "sobre" or at
 * the start, never after "de" or "em", so no article has to contract. The
 * count words are the base's masculine ones; the only count they print is
 * the number of scored capabilities, which reads alike in both genders from
 * three upward. See D165.
 */
const PT_PT_LAYER_WORDS: LayerWords = {
  countWord: ptCountWord,
  field: mergeOverride(PT_FIELD_WORDS, {
    clamped: 'Cortado na extremidade da escala; a posição real fica para lá dela.',
    locale: LEXICONS['pt-PT'].numberLocale,
  }),
  conditions: mergeOverride(PT_CONDITION_WORDS, { rank: '{rank}.º de {n}' }),
  noData: 'Ainda não há dados gerados. Execute pnpm bench all na raiz do repositório e recarregue.',
  pages: {
    overviewMetaTitle: '{country}, nove capacidades, NCB',
    overviewMetaDescription:
      'A leitura em português do NCB para {countryTopic}: a pontuação e a solidez da evidência de cada capacidade, o mapa entre os países de rendimento mais próximo e a agenda calculada.',
    overviewTitle: 'Que pontuação obtém {countryTopic} em cada capacidade?',
    overviewIntro:
      'Esta leitura sobre {countryTopic} parte dos dados publicados e é recalculada em cada versão. Cada capacidade recebe uma pontuação de 0 a 100 numa escala que os {countries} países fixam em conjunto, e traz ao lado a solidez da evidência, um segundo número de 0 a 1. As capacidades não se somam e não há pontuação geral.',
    scoresHeading: 'As nove capacidades seguem a ordem do modelo',
    scoresIntro: '{n} das nove têm pontuação nesta versão. Cada nome abre o mapa dessa capacidade.',
    readingsHeading: 'Onde continuar a ler?',
    mapLink: 'O mapa de capacidades, face à mediana dos países de rendimento mais próximo',
    agendaLink: 'A agenda de capacidades, com fontes, lacunas e casos documentados',
    artefactsHeading: 'Que artefactos conhecidos afetam estas pontuações?',
    artefactsIntro:
      'Um artefacto conhecido é um ponto em que o modelo produz um número errado sobre o mundo. Estes são os que afetam as pontuações deste país, descritos em inglês na página de limites.',
    artefactsStructural: 'Valem para todas as pontuações do NCB',
    agendaMetaTitle: 'Agenda de capacidades: {country}, NCB',
    agendaMetaDescription:
      'A agenda de capacidades para {countryTopic}, calculada a partir dos dados publicados: as pontuações, a solidez da evidência e as lacunas de medição.',
  },
}

export const LAYER_WORDS: Partial<Record<Lang, LayerWords>> = {
  'pt-BR': {
    countWord: ptCountWord,
    field: PT_FIELD_WORDS,
    conditions: PT_CONDITION_WORDS,
    noData: 'Ainda não há dados gerados. Rode pnpm bench all na raiz do repositório e recarregue.',
    local: PT_LOCAL_WORDS,
  },
  'pt-PT': PT_PT_LAYER_WORDS,
  es: ES_LAYER_WORDS,
  /* Spain's reading uses the Spanish page words: none of them is a term the
   * es-ES override changes. Only the decimal comma differs. */
  'es-ES': {
    ...ES_LAYER_WORDS,
    field: { ...ES_FIELD_WORDS, locale: LEXICONS['es-ES'].numberLocale },
  },
}

/**
 * The words the ground layer's capability map computes around the English
 * lexicon. The ground layer is not a layer, so it has no entry in
 * `LAYER_WORDS`; the map components read either through `mapWords`. See D136.
 */
export const GROUND_MAP_WORDS: LayerWords = {
  countWord,
  field: FIELD_WORDS_EN,
  conditions: CONDITION_WORDS_EN,
}

/** The map's words for one reading's language. */
export const mapWords = (lang: Lang): LayerWords | undefined =>
  lang === 'en' ? GROUND_MAP_WORDS : LAYER_WORDS[lang]

/** Portuguese labels used by the translated methodology pages. */
export const PT_METHOD = {
  measurementClasses: {
    C: {
      label: 'medida direta de capacidade',
      plain: 'Mede a própria capacidade.',
      example: 'O tempo para registrar uma empresa mede a dificuldade de abrir um negócio.',
    },
    I: {
      label: 'insumo de capacidade',
      plain: 'Mede algo que sustenta a capacidade.',
      example: 'O gasto em pesquisa é um insumo. Ele não prova que um país lê bem o futuro.',
    },
    O: {
      label: 'resultado posterior',
      plain: 'Mede um resultado que costuma decorrer da capacidade.',
      example: 'Patentes podem mostrar experimentação, mas também registros defensivos.',
    },
    P: {
      label: 'proxy de percepção',
      plain: 'Registra o que pessoas ou especialistas dizem, não o que fizeram.',
      example: 'Os indicadores de governança agregam opiniões de especialistas.',
    },
  },
  sourceTiers: {
    official_statistical: 'estatística oficial',
    international_organization: 'organização internacional',
    academic_survey: 'pesquisa acadêmica',
    composite_index: 'índice composto',
    expert_panel: 'painel de especialistas',
    llm_delphi: 'Delphi de modelos',
  } as Record<string, string>,
  countryReasons: {
    BRA: 'Caso de referência principal, grande democracia diversa de renda média-alta.',
    USA: 'Alta inovação e agência, com grande complexidade institucional.',
    NLD: 'Instituições, coordenação e confiança social fortes.',
    CHE: 'Sistema muito descentralizado e excepcionalmente coordenado.',
    SGP: 'Pequeno Estado de alta capacidade e alta coordenação.',
    KOR: 'Desenvolvimento rápido, adoção tecnológica e capacidade de execução.',
    EST: 'Pequeno Estado conhecido pela experimentação institucional digital.',
    IND: 'Grande economia emergente e diversa, com capacidade significativa de baixo para cima.',
    CHL: 'Comparação latino-americana com instituições relativamente fortes.',
    ZAF: 'Caso de renda média desigual e institucionalmente complexo.',
    MEX: 'Segunda maior economia latino-americana, com base manufatureira ligada à América do Norte.',
    ARG: 'Pesquisa e capital humano fortes diante de repetidas rupturas macroeconômicas.',
    COL: 'Grande economia reconstruindo a capacidade estatal após conflito interno prolongado.',
    PER: 'Crescimento sustentado com instabilidade institucional e informalidade persistentes.',
    URY: 'Pequeno Estado com a maior confiança institucional da região.',
    CRI: 'Pequeno Estado que avançou para manufatura e serviços de maior valor.',
    DEU: 'Grande economia manufatureira coordenada por estados federais e associações industriais.',
    FRA: 'Estado centralizado com tradição de política industrial dirigida.',
    GBR: 'Concentração em serviços e finanças, com baixa produtividade recente.',
    ESP: 'Comparação do sul europeu, com infraestrutura forte e desemprego alto.',
    POL: 'Caso de convergência pós-socialista que reconstruiu instituições e indústria.',
    SWE: 'Estado nórdico de alta confiança, com grandes empresas e startups.',
    FIN: 'Pequeno Estado com prospecção institucionalizada e aprendizagem medida forte.',
    IRL: 'Economia aberta pequena, cujos números de produção são distorcidos por investimento estrangeiro.',
    CAN: 'Democracia federal rica em recursos, com dúvidas persistentes sobre produtividade.',
    AUS: 'Exportador de recursos distante dos mercados, com alta capacidade administrativa.',
    JPN: 'Fabricante de alta capacidade que testa a execução diante do declínio demográfico.',
    CHN: 'Desenvolvimento dirigido pelo Estado em escala continental.',
    IDN: 'Grande arquipélago que coordena ações em uma dispersão geográfica extrema.',
    VNM: 'Industrialização rápida sobre uma base de baixa renda.',
    PHL: 'Economia de serviços e remessas, com pouca profundidade industrial.',
    MYS: 'Fabricante de renda média testando a produção de maior valor.',
    THA: 'Caso de armadilha da renda média, com montagem forte e inovação limitada.',
    TUR: 'Potência industrial média com instabilidade macroeconômica recorrente.',
    ISR: 'Pequeno Estado com alta densidade de capital de risco e divisões civis profundas.',
    ARE: 'Diversificação estatal rápida para além do petróleo, conduzida de cima para baixo.',
    NGA: 'Maior economia africana, com capacidade concentrada fora do Estado.',
    KEN: 'Líder africano em finanças digitais, com uma rede privada em escala populacional.',
    RWA: 'Pequeno Estado com reputação forte de entrega e base política estreita.',
    ETH: 'Grande Estado de baixa renda tentando industrialização dirigida em meio a conflito.',
    BOL: 'Estado dependente de recursos, sem litoral, com movimentos sociais fortes e instituições formais fracas.',
    PRY: 'Exportador agrícola sem litoral, com Estado pequeno e crescimento recente rápido.',
    ECU: 'Exportador de petróleo dolarizado, com redesenho institucional recorrente.',
    VEN: 'Caso de colapso estatal; os dados recentes escassos também são um achado.',
    PAN: 'Polo de serviços e logística construído em torno de um ativo único bem operado.',
    GTM: 'Maior economia centro-americana, com Estado cronicamente subfinanciado.',
    HND: 'Estado de baixa capacidade, onde remessas substituem instituições ausentes.',
    SLV: 'Pequeno Estado em reconstrução institucional centralizada e orientada pela segurança.',
    NIC: 'Caso de consolidação autoritária, com estatísticas independentes em retração.',
    DOM: 'Economia de turismo e serviços em rápido crescimento, com baixa entrega pública.',
    CUB: 'Sistema estatal fora da maioria dos programas estatísticos internacionais, por isso com cobertura baixa.',
    HTI: 'Caso de ruptura estatal, mostrando o piso do quadro comparativo.',
  } as Record<string, string>,
} as const

/**
 * A registry note as a reader sees it. The note cites the decision it rests on
 * for the people who maintain the registry, and the decision log is one link
 * away on the method pages. See D189.
 */
export function withoutDecisionRefs(note: string): string {
  return note
    .replace(/\s*\((?:see )?D\d+(?:(?:,\s*|\s+and\s+)D\d+)*\)/gi, '')
    .replace(/\s*See D\d+(?:(?:,\s*|\s+and\s+)D\d+)*\./g, '')
}
