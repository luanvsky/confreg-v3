/**
 * Exemplos fictícios pelo MESMO pipeline do upload:
 * texto fictício estruturado como processo do SEI -> extrairTexto ->
 * montarParecer (motor determinístico + análise detalhada).
 * Sem isso o exemplo era um objeto fixo sem preParecerDeterministico
 * e a Análise detalhada nunca aparecia para quem testava pelo exemplo.
 */
import { extrairTexto } from '../motor/extrair.mjs'
import { montarParecer } from '../motor/motor-deterministico.mjs'

function textoExemplo(caso) {
  const problema = caso === 'com_restricao'
  const processo = problema ? '23060.001452/2026-89' : '23060.000980/2026-12'
  // Com problema: INSS retido R$ 4.000,00, esperado 11% de 45.200 = 4.972,00.
  const inss = problema ? '4.000,00' : '4.972,00'
  const totalRet = problema ? '10.531,40' : '11.503,40'
  const liquido = problema ? '34.668,60' : '33.696,60'
  return [
    'Nota Fiscal Eletrônica 10458',
    'Competência 02/2026 Contrato 10/2025',
    'CNPJ prestador 14.882.910/0001-44',
    'Valor bruto R$ 45.200,00',
    `INSS R$ ${inss}`,
    'IR R$ 2.169,60',
    'PIS/COFINS/CSLL R$ 2.101,80',
    'ISS R$ 2.260,00',
    `Retenções somadas R$ ${totalRet}`,
    `Valor líquido R$ ${liquido}`,
    `Nota Fiscal 1000001 SEI ${processo} / pg. 1`,
    'Fim da página 1',
    'Escrituração do gasto 2026NS000123',
    'Competência 02/2026',
    `INSS R$ ${inss}`,
    'IR R$ 2.169,60',
    'PIS/COFINS/CSLL R$ 2.101,80',
    'ISS R$ 2.260,00',
    'Valor bruto R$ 45.200,00',
    `Escrituração 1000002 SEI ${processo} / pg. 2`,
    'Fim da página 2',
    'Despacho',
    'Autorizo o pagamento.',
    'Assinado eletronicamente por Fulano Diretor',
    `Despacho 1000003 SEI ${processo} / pg. 3`,
    'Fim da página 3',
    'Certidões de regularidade fiscal e trabalhista vigentes',
    `Certidões 1000004 SEI ${processo} / pg. 4`,
    'Fim da página 4',
  ].join('\n')
}

export async function rodarPipelineExemplo(caso) {
  const entrada = await extrairTexto(textoExemplo(caso), 'exemplo-ficticio.txt')
  return montarParecer(entrada.extracao, entrada.paginas)
}

/**
 * Achado aritmético derruba o item correspondente do checklist:
 * resumo nunca pode dizer "Certo" em retenções/valores enquanto a
 * conferência detalhada aponta divergência (ex.: INSS).
 */
export function reconciliarChecklist(audit, pre) {
  const conferencias = pre?.analiseDetalhada?.conferencias || []
  const divergentes = conferencias.filter((c) => !c.bate)
  const checklist = (audit.checklistAvaliado || []).map((item) => {
    if (!/reten|calcul|valor|confronto/i.test(item.item)) return item
    if (divergentes.length) {
      return {
        ...item,
        status: 'NÃO CONFORME',
        observacao: 'Divergência na conferência de valores: ' +
          divergentes.map((c) => c.titulo).join('; ') + '. Veja a Análise detalhada.',
      }
    }
    if (conferencias.length) {
      return { ...item, status: 'CONFORME', observacao: 'Conferências aritméticas da Análise detalhada batem.' }
    }
    return item
  })
  const titulos = new Set((audit.restricoesDetectadas || []).map((r) => r.titulo))
  const novas = (pre?.achados || [])
    .filter((a) => !titulos.has(a.titulo))
    .map((a) => ({
      codigo: `${a.codigo || '001'} - Documentação Suporte Inadequada`,
      titulo: a.titulo,
      descricao: a.detalhe,
      severidade: 'Grave',
      trechoEvidencia: (a.evidencias || []).join(' | '),
      acaoRecomendada: a.recomendacao || 'Sanear ou justificar nos autos antes do registro.',
    }))
  const resumo = pre?.analiseDetalhada?.valoresResumo
  const valores = resumo?.bruto?.valor != null ? {
    valorBruto: resumo.bruto.valor,
    retencoes: resumo.totalRetencoes?.valor ?? 0,
    valorLiquido: resumo.liquido?.valor ?? 0,
    detalheRetencoes: Object.entries(resumo.componentes || {})
      .map(([k, c]) => `${{ ir: 'IR', pisCofinsCsll: 'PIS/COFINS/CSLL', inss: 'INSS', iss: 'ISS', contaVinculada: 'Conta Vinculada' }[k] || k} R$ ${Number(c.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`)
      .join(' + '),
  } : audit.valores
  return {
    ...audit,
    valores,
    checklistAvaliado: checklist,
    restricoesDetectadas: [...(audit.restricoesDetectadas || []), ...novas],
    preParecerDeterministico: pre,
  }
}
