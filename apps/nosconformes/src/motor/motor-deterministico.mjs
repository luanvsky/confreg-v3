/**
 * =====================================================================
 *  Motor de pré-análise de conformidade (SIAFI 020314 / Manual IFS)
 * =====================================================================
 *  Recebe a extração literal de um processo e devolve o pré-parecer.
 *
 *  PRINCÍPIO: este motor NÃO adivinha valor. Ele atribui cada valor ao
 *  documento de onde ele saiu (página + linha) e compara os valores de
 *  referência entre os documentos do fluxo. Quando não consegue decidir
 *  sozinho, ele diz que não consegue - em vez de chutar.
 *
 *  O que ele NÃO faz: substituir o juízo do conformador. O que sai daqui
 *  é um pré-parecer com a evidência e as citações, para conferência.
 * =====================================================================
 */

import { analiseDetalhada } from './analise-detalhada.mjs'

/* ---------------------------------------------------------------- papéis
   O rodapé do SEI já diz o tipo de cada documento. Aqui traduzimos o tipo
   para o PAPEL que ele cumpre no fluxo de pagamento. */
const PAPEIS = [
  { papel: 'empenho',         re: /nota\s+de\s+empenho|^NE\b|\bempenho\b/i,                              exige: false },
  { papel: 'pesquisa_precos', re: /estimativa\s+de\s+pre[cç]os|pesquisa\s+de\s+pre[cç]os|mapa\s+comparativo|cota[cç][aã]o/i, exige: false },
  { papel: 'certidoes',       re: /certid|sicaf|regularidade\s+fiscal/i, exige: false },
  { papel: 'atesto',          re: /^atesto|atesto\s+liquida/i, exige: false },
  { papel: 'instrumento_cobranca', re: /instrumento\s+de\s+cobran/i, exige: false },
  { papel: 'documento_habil', re: /planilha\s+de\s+pagamento|rela[cç][aã]o\s+de\s+pagamento|nota\s+fiscal|nfs-?e|^nota\s+\d|\bfatura\b|recibo|\bRMA\b|\bRMB\b|folha\s+de\s+pagamento/i, exige: true },
  { papel: 'liquidacao',      re: /escritura|nota\s+de\s+sistema|nota\s+de\s+lan[cç]amento|^NS\b|^NL\b/i, exige: false },
  { papel: 'pagamento',       re: /ordens?\s+banc[aá]rias?|^OB\b|comprovante\s+de\s+pagamento|extrato/i,      exige: false },
  { papel: 'retencao',        re: /\bDARF\b|^DF\b|guia\s+de\s+recolhimento|\bGPS\b|\bGRU\b/i,             exige: false },
  { papel: 'despacho',        re: /despacho|parecer|memorando|of[ií]cio/i,                                exige: true },
]

/** Papel de um documento, pelo texto do seu rodapé. */
function papelDe (tipo) {
  for (const p of PAPEIS) if (p.re.test(tipo || '')) return p
  return { papel: 'outro', re: null, exige: false }
}

/* Papel funcional de um DESPACHO, lido do próprio texto.
   A ORDEM importa: "Solicito autorização" contém a palavra autorização, e
   sem checar o pedido antes o despacho de solicitação passaria por despacho
   de autorização — inflando o fluxo com uma autorização que não existe. */
const PAPEIS_DESPACHO = [
  { papel: 'solicitacao',   re: /\bsolicito\b|solicita[cç][aã]o\s+de\s+pagamento|\bpara\s+an[aá]lise\b/i },
  { papel: 'autorizacao',   re: /\bautorizo\b|\bautorizado\b|\baprovado\b/i },
  { papel: 'liquidacao',    re: /apropria[cç][aã]o\s+e\s+pagamento|registros\s+cont[áa]beis.{0,40}liquida/i },
  { papel: 'encaminhamento', re: /encaminh|segue\s+processo|segue,?\s+em\s+anexo|para\s+conformidade|ci[êe]ncia/i },
]

/* ---------------------------------------------------------------- objetos
   Tipo de despesa, pelos termos que aparecem no processo. */
const OBJETOS = [
  { nome: 'Auxílio financeiro a estudante', re: /aux[ií]lio\s+(financeiro\s+)?(a\s+)?estudante|PRAAE|aux[ií]lio\s+resid[êe]ncia|bolsa\s+de\s+estudo|assist[êe]ncia\s+estudantil/i },
  { nome: 'Diárias', re: /\bdi[áa]rias\b|SCDP/i },
  { nome: 'Suprimento de fundos', re: /suprimento\s+de\s+fundos|cart[ãa]o\s+de\s+pagamento\s+do\s+governo/i },
  { nome: 'Serviços terceirizados / contrato', re: /contrato\s+n[ºo]|termo\s+aditivo|servi[çc]os\s+continuados|terceirizad/i },
  { nome: 'Locação de imóvel / aluguel', re: /aluguel|loca[cç][aã]o\s+de\s+im[oó]ve/i },
  { nome: 'Aquisição de material', re: /material\s+de\s+consumo|aquisi[çc][aã]o\s+de\s+material|nota\s+fiscal/i },
  { nome: 'Movimentação de almoxarifado', re: /\bRMA\b/i },
  { nome: 'Movimentação de bens móveis', re: /\bRMB\b/i },
  { nome: 'Retenções tributárias', re: /IN\s+RFB\s*n?[ºo]?\s*1\.?234|reten[çc][õo]es\s+federais/i },
]

/* Termos que indicam que uma inconsistência já foi tratada nos autos.
   O Manual e o prompt do órgão mandam rebaixar para OBSERVAÇÃO quando a
   falha foi sinalizada e encaminhada para saneamento. */
const RE_JA_TRATADA = /justificad|saneamento|sanead|corrigid|ci[êe]ncia\s+da\s+falha|provid[êe]ncias\s+adotadas|em\s+atendimento\s+ao\s+despacho/i

function re (fonte, flags) { return new RegExp(fonte.source, flags || fonte.flags) }
function semAcento (s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}
function moeda (n) {
  return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/* =====================================================================
   Etapa 1 - árvore: cada documento com páginas, papel e valores
   ===================================================================== */
function montarDocumentos (extracao, paginas) {
  const porPagina = new Map()
  const arquivoDaPagina = new Map()
  for (const p of paginas) {
    porPagina.set(p.num, p.texto)
    if (!arquivoDaPagina.has(p.num)) arquivoDaPagina.set(p.num, p.arquivo)
  }
  const textoDoc = (doc) => doc.paginas.map((n) => porPagina.get(n) || '').join('\n')

  /* Páginas sem camada de texto vêm do extrator, que as detecta pelo rodapé
     solitário. É sinal confiável — não usar heurística de tamanho de texto:
     um documento curto e legítimo (a planilha) seria classificado como imagem. */
  const paginasImagem = new Set()
  for (const a of extracao.arquivos || []) for (const n of a.escaneadas || []) paginasImagem.add(n)

  return extracao.arvore.map((d) => {
    const texto = textoDoc(d)
    /* Com documentos soltos (um PDF por documento), saber de qual arquivo veio
       a página é o que permite renderizá-la para conferência visual. */
    const arquivosDoc = [...new Set(d.paginas.map((n) => arquivoDaPagina.get(n)).filter(Boolean))]
    const base = papelDe(d.tipo)
    let papel = base.papel
    let papelDespacho = null

    if (papel === 'despacho') {
      for (const c of PAPEIS_DESPACHO) {
        if (c.re.test(texto)) { papelDespacho = c.papel; break }
      }
      if (papelDespacho) papel = 'despacho_' + papelDespacho
    }

    const valores = extracao.valores.filter((v) => d.paginas.includes(v.pagina))
    const numerosCrus = (extracao.numerosCrus || []).filter((v) => d.paginas.includes(v.pagina))
    const assinaturas = extracao.assinaturas.filter((a) => d.paginas.includes(a.pagina))

    /* Valor de referência.
       Candidatos = valores com R$ + números em formato monetário sem R$
       (relatórios em tabela trazem o valor cru, com o símbolo só no
       cabeçalho da coluna — foi assim que um processo de 629 páginas passou
       por "sem valores").
       A escolha segue uma ordem explícita, e a confiança fica registrada:
         linha com "total" > linha com "valor" > valor único > estimado. */
    const candidatos = [
      ...valores.map((v) => ({ ...v, comSimbolo: true })),
      ...numerosCrus.map((v) => ({ ...v, comSimbolo: false })),
    ]
    const distintos = [...new Set(candidatos.map((v) => v.numero))]

    let referencia = null
    let origemReferencia = ''
    let confianca = null

    const linhaTotal = candidatos.filter((v) => /\btotal\b/i.test(v.linha))
    const linhaValor = candidatos.filter((v) => /\bvalor\b/i.test(v.linha))

    if (linhaTotal.length) {
      const escolhido = linhaTotal.reduce((a, b) => (b.numero > a.numero ? b : a))
      referencia = escolhido.numero; origemReferencia = escolhido.linha; confianca = 'total'
    } else if (linhaValor.length) {
      const escolhido = linhaValor.reduce((a, b) => (b.numero > a.numero ? b : a))
      referencia = escolhido.numero; origemReferencia = escolhido.linha; confianca = 'valor'
    } else if (distintos.length === 1) {
      const escolhido = candidatos.find((v) => v.numero === distintos[0])
      referencia = distintos[0]; origemReferencia = escolhido.linha; confianca = 'unico'
    } else if (distintos.length > 1) {
      // Estimativa: o maior. Marcada como estimada de propósito, para não
      // repetir o erro de tratar "o maior número" como se fosse o valor.
      const escolhido = candidatos.reduce((a, b) => (b.numero > a.numero ? b : a))
      referencia = escolhido.numero; origemReferencia = escolhido.linha; confianca = 'estimado'
    }

    return {
      ...d,
      arquivo: arquivosDoc[0] || '',
      arquivos: arquivosDoc,
      papel,
      papelBase: base.papel,
      papelDespacho,
      exigeAssinatura: base.exige,
      texto,
      valores,
      numerosCrus,
      assinaturas,
      referencia,
      origemReferencia,
      confianca,
      distintos,
      // Documento cujo conteúdo está todo em imagem não é verificável por texto.
      soImagem: d.paginas.every((n) => paginasImagem.has(n)),
      paginasImagem: d.paginas.filter((n) => paginasImagem.has(n)),
    }
  })
}

/* =====================================================================
   Etapa 2 - conferência de valores
   ===================================================================== */
function conferirValores (docs, totalRetencoesConhecido = 0) {
  /* Agrupa os valores de referência por papel. Documentos do mesmo papel com
     valores diferentes entre si já são, por si, um achado. */
  const porPapel = new Map()
  for (const d of docs) {
    if (d.referencia === null) continue
    if (!porPapel.has(d.papel)) porPapel.set(d.papel, [])
    porPapel.get(d.papel).push(d)
  }

  const divergencias = []
  const conferencias = []

  /* O confronto que a Macrofunção exige: documento hábil x liquidação x
     pagamento têm de bater. */
  const papelDoHabil = docs.filter((d) => d.papel === 'documento_habil' && d.referencia !== null)
  const liquidacao = docs.filter((d) => d.papel === 'liquidacao' && d.referencia !== null)
  const pagamento = docs.filter((d) => d.papel === 'pagamento' && d.referencia !== null)

  if (papelDoHabil.length) {
    // Preferência: nota fiscal/fatura/recibo são o hábil típico; planilha e
    // relação só viram base quando não há documento fiscal com valor.
    const base = papelDoHabil.find((d) => /nota\s+fiscal|fatura|recibo/i.test(d.tipo || '')) || papelDoHabil[0]
    const retencoes = docs.filter((d) => d.papel === 'retencao' && d.referencia !== null)
    const totalRetencoes = Math.max(retencoes.reduce((acc, d) => acc + d.referencia, 0), totalRetencoesConhecido || 0)
    for (const outro of [...liquidacao, ...pagamento]) {
      if (outro.referencia === null) continue
      // Pagamento líquido + deduções (DARF/GRU/GPS) = valor do hábil:
      // diferença explicada por retenção não é divergência.
      const bate = Math.abs(outro.referencia - base.referencia) < 0.005 ||
        (outro.papel === 'pagamento' && totalRetencoes > 0 &&
         Math.abs(outro.referencia + totalRetencoes - base.referencia) < 0.005)
      /* Se algum dos lados foi ESTIMADO (documento sem linha de total/valor e
         com vários números), a divergência não é conclusiva: vira observação,
         não restrição. Foi o erro do app tratar estimativa como certeza. */
      const estimado = base.confianca === 'estimado' || outro.confianca === 'estimado'
      conferencias.push({
        de: base.numero + ' (' + base.tipo + ')',
        deValor: base.referencia,
        deConfianca: base.confianca,
        para: outro.numero + ' (' + outro.tipo + ')',
        paraValor: outro.referencia,
        paraConfianca: outro.confianca,
        bate,
        estimado,
      })
      if (!bate && !estimado) {
        divergencias.push({
          codigo: '001',
          titulo: 'Divergência de valores entre documento hábil e ' +
            (outro.papel === 'pagamento' ? 'pagamento' : 'liquidação'),
          detalhe: 'O documento hábil (' + base.tipo + ' ' + base.numero + ') registra R$ ' +
            moeda(base.referencia) + ', enquanto ' + outro.tipo + ' ' + outro.numero +
            ' registra R$ ' + moeda(outro.referencia) + '. Diferença de R$ ' +
            moeda(Math.abs(outro.referencia - base.referencia)) + '.',
          evidencias: [base.origemReferencia, outro.origemReferencia].filter(Boolean),
        })
      }
    }
  }

  return { conferencias, divergencias, porPapel }
}

/* =====================================================================
   Etapa 3 - conferência de autos (documentos e assinaturas)
   ===================================================================== */
function conferirInstrucao (docs, extracao) {
  const achados = []   // restrições
  const observacoes = []

  const temHabil = docs.some((d) => d.papel === 'documento_habil')
  if (!temHabil) {
    achados.push({
      codigo: '002',
      titulo: 'Ausência de documento hábil',
      norma: 'Manual da Conformidade IFS, item 1.5.2.2 (p. 7) e Macrofunção SIAFI 020314, item 2.6.2.2 (p. 2)',
      detalhe: 'Não foi identificada planilha de pagamento, nota fiscal, fatura, recibo, RMA ou RMB ' +
        'no processo. Sem o documento de origem não há como aferir a origem dos valores liquidados.',
      evidencias: [],
    })
  }

  const temAutorizacao = docs.some((d) => d.papel === 'despacho_autorizacao')
    || docs.some((d) => d.papel === 'pagamento' && /ass\.?\s*ordenador|assinatura do ordenador/i.test(d.texto || ''))
  if (!temAutorizacao && docs.length) {
    achados.push({
      codigo: '003',
      titulo: 'Ausência de despacho de autorização',
      norma: 'Manual, item 1.5.2.4 (p. 7): "registro de documento não autorizado pelos responsáveis por atos e fatos de gestão"',
      detalhe: 'Não foi localizado despacho com autorização expressa ("autorizo") da despesa. ' +
        'A autorização da instância competente é exigida no fluxo. Ressalva: alguns registros ' +
        'independem de autorização (ajustes contábeis) — confirme se é o caso.',
      evidencias: [],
    })
  }

  const liquida = docs.some((d) => d.papel === 'liquidacao')
  const pago = docs.some((d) => d.papel === 'pagamento')
  if (pago && !liquida) {
    achados.push({
      codigo: '001',
      titulo: 'Pagamento sem liquidação identificada',
      norma: 'Manual, item 1.5.2.3 (p. 7) e Macrofunção, item 2.6.2.3 (p. 2): registro que não espelha os atos e fatos de gestão',
      detalhe: 'Há registro de pagamento (Ordem Bancária/comprovante) sem a correspondente ' +
        'escrituração de liquidação (NS/NL) no processo.',
      evidencias: [],
    })
  }

  /* Assinaturas: um despacho sem assinatura eletrônica é achado material. */
  const despachosSemAssinatura = docs.filter((d) =>
    d.papelBase === 'despacho' && !d.soImagem && d.assinaturas.length === 0)
  for (const d of despachosSemAssinatura) {
    achados.push({
      codigo: '003',
      titulo: 'Despacho sem assinatura eletrônica',
      norma: 'Manual, item 1.5.1.1 (p. 7): documentação sob forma eletrônica com certificação digital ICP-Brasil',
      detalhe: 'O ' + d.tipo + ' ' + d.numero + ' (páginas ' + d.paginas.join(', ') +
        ') não apresenta o bloco "Documento assinado eletronicamente por".',
      evidencias: [],
    })
  }

  /* Autoridade: a autorização precisa vir de quem tem competência. */
  const autorizacoes = docs.filter((d) => d.papel === 'despacho_autorizacao')
  for (const a of autorizacoes) {
    const cargos = a.assinaturas.map((x) => x.quem).join(' | ')
    const competente = /ordenador|diretor|reitor|pr[óo]-reitor|coordenador|gerente|chefe/i.test(cargos)
    if (a.assinaturas.length && !competente) {
      observacoes.push('A autorização no ' + a.tipo + ' ' + a.numero +
        ' foi assinada por cargo não tipicamente competente para ordenar despesa: ' + cargos + '. Confirme a delegação.')
    }
  }

  /* NE com valor diferente do pago não é restrição: empenho costuma ser
     global/estimativo. Vira observação com a explicação. */
  const empenhos = docs.filter((d) => d.papel === 'empenho' && d.referencia !== null)
  const habils = docs.filter((d) => d.papel === 'documento_habil' && d.referencia !== null)
  if (empenhos.length && habils.length) {
    for (const e of empenhos) {
      const hab = habils[0]
      if (Math.abs(e.referencia - hab.referencia) >= 0.005) {
        observacoes.push('A Nota de Empenho ' + e.numero + ' registra R$ ' + moeda(e.referencia) +
          ', valor diferente do liquidado (R$ ' + moeda(hab.referencia) + '). Empenhos globais ou ' +
          'estimativos são comuns: o valor do empenho não precisa coincidir com o de cada ' +
          'liquidação. Não é divergência — mas confirme a vinculação e o saldo.')
      }
    }
  }

  /* Páginas em imagem NÃO são defeito: a Macrofunção admite o documento suporte
     em forma física ou eletrônica (item 2.6.1.1, p. 2), e o Manual ressalva o
     processo eletrônico do SEI (item 1.5.1.1, p. 7). O que ocorre é que o
     conteúdo não é verificável por texto — a conferência tem de ser visual. */
  const emImagem = docs.filter((d) => d.soImagem)
  for (const d of emImagem) {
    observacoes.push('O documento "' + d.tipo + '" (' + d.numero + ', páginas ' +
      d.paginas.join(', ') + ') está integralmente em imagem e não é verificável por texto. ' +
      'A forma física ou digitalizada é admitida pela Macrofunção 020314, item 2.6.1.1 (p. 2) — ' +
      'não é falha do processo. Mas o CONTEÚDO precisa ser conferido visualmente: nada do que ' +
      'está nessas páginas entrou nas conferências de valor ou de assinatura acima.')
  }

  /* Afastamentos expressos previstos nas normas (lista fechada). */
  const textoCompleto = docs.map((d) => d.texto).join('\n')

  const temNSouOB = docs.some((d) => d.papel === 'liquidacao' || d.papel === 'pagamento')
  if (temNSouOB) {
    observacoes.push('Descrições dos campos "Observação" de NS, OB e RO são pré-formatadas por ' +
      'sistemas de origem (SCDP, ComprasNet/Contratos, SPIUnet), sem possibilidade de edição pelo ' +
      'operador. Não cabe restrição quanto ao conteúdo dessas descrições — Manual, item 1.5.1.3 (p. 8).')
  }

  /* Empenho estimativo com favorecido diferente do pagamento: afastamento
     expresso (apostila, p. 311). Este caso apareceu no processo real. */
  const empenhoEstimativo = /estimativ/i.test(textoCompleto)
  if (empenhoEstimativo && empenhos.length && habils.length) {
    observacoes.push('O empenho é do tipo ESTIMATIVO. Nessa hipótese, favorecido do empenho ' +
      'diferente do favorecido do pagamento é situação normal (ex.: empenho global de edital, ' +
      'pago a cada beneficiário) e não é hipótese de restrição — Apostila, p. 311. Confirme, ' +
      'ainda assim, a vinculação entre o pagamento e o empenho.')
  }

  /* Inconsistência já sinalizada e encaminhada no próprio processo. */
  const texto = docs.map((d) => d.texto).join('\n')
  if (achados.length && RE_JA_TRATADA.test(texto)) {
    observacoes.push('O processo contém registro de justificativa/saneamento. Pelo critério do órgão, ' +
      'falha já sinalizada e encaminhada para correção nos autos NÃO deve ser classificada como ' +
      'restrição — confirme se o registro cobre especificamente cada achado abaixo.')
  }

  return { achados, observacoes, despachosSemAssinatura, emImagem }
}

/* =====================================================================
   Montagem do parecer
   ===================================================================== */
export function montarParecer (extracao, paginas) {
  paginas = paginas || []

  if (!extracao.arvore || extracao.arvore.length === 0) {
    return {
      processo: extracao.processos[0] || 'não identificado',
      objeto: 'não identificado',
      valorTotal: null,
      documentos: [],
      achados: [{
        codigo: '002',
        titulo: 'Árvore do processo não reconstruída',
        detalhe: 'Nenhuma página traz o rodapé padrão do SEI. O PDF pode ser uma digitalização ' +
          'integral ou um documento avulso. Sem a árvore não há análise possível — envie o ' +
          'processo exportado do SEI ("Gerar Arquivo PDF do Processo").',
        evidencias: [],
      }],
      observacoes: [],
      conferencias: [],
      parecer: 'PENDENTE DE INSTRUÇÃO',
      motivo: 'Não foi possível reconstruir a árvore de documentos do processo.',
    }
  }

  const docs = montarDocumentos(extracao, paginas)
  /* Camada detalhada determinística: inventário com evidência, aritmética
     de retenções, divergências cadastrais/competência e segregação. Roda
     antes do confronto hábil × pagamento para a diferença explicada pelas
     retenções não virar divergência. */
  const detalhada = analiseDetalhada(docs)
  const { conferencias, divergencias } = conferirValores(docs, detalhada.valoresResumo?.totalRetencoes?.valor || 0)
  const { achados: achadosInstrucao, observacoes, emImagem } = conferirInstrucao(docs, extracao)

  const textoTotal = docs.map((d) => d.texto).join('\n')
  observacoes.push(...detalhada.observacoes)
  const achados = [...achadosInstrucao, ...divergencias, ...detalhada.achados]

  /* Objeto e valor total */
  let objeto = 'não identificado no processo'
  for (const o of OBJETOS) {
    if (o.re.test(textoTotal)) { objeto = o.nome; break }
  }

  /* Os roteiros do Manual cobrem NF, RMA e RMB; a apostila acrescenta diárias,
     suprimento de fundos, inexigibilidade, dispensa e DEA. Despesa fora desse
     conjunto é conferida pelas regras gerais — e o analisador deve DIZER isso
     em vez de aplicar silenciosamente uma checklist que não existe. */
  const OBJETO_COM_ROTEIRO = /nota fiscal|material|almoxarifado|bens m[óo]veis|di[áa]rias|suprimento de fundos|contrato|servi[çc]os|inexigibilidade|dispensa|exerc[íi]cios anteriores/i
  if (!OBJETO_COM_ROTEIRO.test(objeto)) {
    observacoes.push('Nenhuma das três normas traz roteiro de análise específico para "' + objeto +
      '". A conferência acima se limita às regras gerais (Manual, item 2.11, p. 10, e Macrofunção, ' +
      'item 2.4.2, p. 2). Se o órgão tiver roteiro próprio para esta despesa, ele deve ser aplicado ' +
      'por fora — este pré-parecer não o substitui.')
  }

  const habils = docs.filter((d) => d.papel === 'documento_habil' && d.referencia !== null)
  const valorTotal = detalhada.valoresResumo?.bruto?.valor ?? (habils.length ? habils[0].referencia : null)

  /* Resultado por documento */
  const documentos = docs.map((d) => {
    const meusAchados = achados.filter((a) =>
      d.numero && (Array.isArray(a.documentos)
        ? a.documentos.includes(d.numero)
        : (String(a.detalhe).includes(d.numero) || String(a.titulo).includes(d.tipo || '@@'))))
    const minhasObs = observacoes.filter((o) => o.includes(d.numero))
    const conferido = d.referencia !== null
    return {
      numero: d.numero,
      tipo: d.tipo,
      arquivo: d.arquivo,
      paginas: d.paginas,
      papel: d.papel,
      resultado: meusAchados.length ? 'COM RESTRIÇÃO' : (d.soImagem ? 'PENDENTE' : 'SEM RESTRIÇÃO'),
      ocorrencia: meusAchados.map((a) => a.titulo + ' — ' + a.detalhe).join(' '),
      observacoes: minhasObs.join(' '),
      valorReferencia: conferido ? d.referencia : null,
      confianca: d.confianca,
      origemValor: d.origemReferencia || '',
      distintos: d.distintos,
      assinaturas: d.assinaturas.map((a) => ({ quem: a.quem, quando: a.quando || '', pagina: a.pagina })),
      emImagem: d.soImagem,
    }
  })

  /* P0: SEM só com evidência positiva. Ausência de evidência = PENDENTE. */
  const pendencias = []
  const habilComValor = docs.filter((d) => d.papel === 'documento_habil' && d.referencia !== null)
  const autorizacaoAssinada = docs.some((d) => d.papel === 'despacho_autorizacao' && d.assinaturas.length > 0)
    || docs.some((d) => d.papel === 'pagamento' && /ass\.?\s*ordenador|assinatura do ordenador/i.test(d.texto || ''))
  const conferenciaPositiva = conferencias.some((c) => c.bate && !c.estimado)
  if (extracao.textoSemPaginas) pendencias.push('Texto sem páginas estruturadas: não é possível atribuir valores e assinaturas a cada documento. Envie o PDF do processo gerado no SEI.')
  if (!habilComValor.length && docs.some((d) => d.papel === 'documento_habil')) pendencias.push('Documento hábil sem valor de referência legível: conferência de valores não realizada.')
  if (habilComValor.length && !conferencias.length) pendencias.push('Sem liquidação/pagamento com valor para confrontar com o documento hábil: conferência não realizada.')
  // Divergência estimada hábil(líquido) × NS(bruto) já explicada pelas
  // retenções conferidas na camada detalhada não é pendência.
  const explicadoPorRetencoes = detalhada.conferencias.some((c) => c.bate && /bruto − retenções|soma das retenções/i.test(c.titulo))
  if (conferencias.some((c) => !c.bate && c.estimado) && !explicadoPorRetencoes) pendencias.push('Divergência com valor estimado (sem linha de total/valor): não conclusiva, exige conferência manual dos valores.')
  if (docs.some((d) => d.papel === 'despacho_autorizacao') && !autorizacaoAssinada) pendencias.push('Despacho de autorização sem assinatura eletrônica localizada.')
  for (const d of emImagem) pendencias.push(`Falta conferir visualmente: ${d.tipo} ${d.numero} (páginas ${d.paginas.join(', ')}) veio em imagem, sem texto legível — valores dessa peça não foram conferidos.`)
  const evidenciaPositiva = habilComValor.length > 0 && conferenciaPositiva && autorizacaoAssinada && !extracao.textoSemPaginas

  /* Parecer final */
  let parecer = 'SEM RESTRIÇÃO'
  let motivo = 'Os valores conferem entre documento hábil, liquidação e pagamento, e o fluxo de ' +
    'autorização está instruído e assinado.'

  const impedimento = emImagem.length > 0
  if (achados.length > 0 && !extracao.textoSemPaginas) {
    parecer = 'COM RESTRIÇÃO'
    motivo = achados.length + ' achado(s) material(is): ' + achados.map((a) => a.titulo).join('; ') + '.'
  } else if (pendencias.length > 0 || !evidenciaPositiva) {
    parecer = 'PENDENTE DE INSTRUÇÃO'
    motivo = 'Não há evidência positiva suficiente para SEM RESTRIÇÃO: ' +
      (pendencias.length ? pendencias.join(' ') : 'conferências essenciais não realizadas.') +
      ' Não registre SEM OCORRÊNCIA enquanto houver pendência.'
  } else if (impedimento) {
    parecer = 'PENDENTE DE INSTRUÇÃO'
    motivo = 'As verificações por texto passaram, mas ' +
      emImagem.map((d) => d.tipo + ' ' + d.numero).join(', ') +
      ' vieram como imagem e o conteúdo não pôde ser lido. Isso NÃO é falha do processo — a ' +
      'Macrofunção 020314, item 2.6.1.1 (p. 2), admite o documento suporte em forma física ou ' +
      'eletrônica. É conferência visual pendente: abra as páginas indicadas abaixo e confirme.'
  }

  return {
    processo: (() => {
      const cont = {}
      for (const d of docs) for (const pr of extracao.processos)
        cont[pr] = (cont[pr] || 0) + (String(d.texto || '').split(pr).length - 1)
      return [...extracao.processos].sort((a, b) => (cont[b] || 0) - (cont[a] || 0))[0]
        || (docs[0] && docs[0].tipo) || 'não identificado'
    })(),
    processosEncontrados: extracao.processos,
    objeto,
    valorTotal,
    valorTotalOrigem: habils.length ? habils[0].origemReferencia : '',
    documentos,
    arvore: docs.map((d) => ({ numero: d.numero, tipo: d.tipo, paginas: d.paginas, papel: d.papel })),
    conferencias,
    analiseDetalhada: {
      inventario: detalhada.inventario,
      conferencias: detalhada.conferencias,
      divergencias: detalhada.achados,
      valoresResumo: detalhada.valoresResumo,
      limite: 'Esta análise enxerga só o PDF/texto público enviado. Documentos internos ou restritos do SEI não entram: o que depender deles aparece como “falta conferir”.',
    },
    parecerEstruturado: {
      resultado: parecer,
      porDocumento: documentos.map((d) => ({
        numero: d.numero, tipo: d.tipo,
        resultado: d.resultado === 'COM RESTRIÇÃO' ? 'problema' : (d.emImagem ? 'falta conferir' : 'certo'),
        ocorrencia: d.ocorrencia || '', observacoes: d.observacoes || '',
      })),
      recomendacao: achados.length
        ? 'Diligência/ajuste antes de concluir o registro: ' + achados.map((a) => a.recomendacao || a.titulo).join(' ')
        : (parecer === 'SEM RESTRIÇÃO' ? 'Pode registrar sem ocorrência.' : 'Conferir as pendências nomeadas antes de registrar.'),
    },
    pendencias,
    evidenciaPositiva,
    achados,
    observacoes,
    siafi: extracao.siafi,
    totalValores: extracao.valores.length,
    totalNumerosCrus: (extracao.numerosCrus || []).length,
    paginasEmImagem: emImagem.reduce((s, d) => s + d.paginas.length, 0),
    parecer,
    motivo,
    // Aviso que acompanha TODO parecer: é pré-análise, não substitui o conformador.
    ressalva: 'Pré-parecer gerado por análise automática da extração do PDF. As conferências de ' +
      'valor e de assinatura são verificáveis nas evidências citadas, mas a classificação final ' +
      'é ato do conformador — confira especialmente documentos que vieram como imagem.',
  }
}
