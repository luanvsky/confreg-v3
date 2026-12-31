import { montarParecer } from '../src/motor/motor-deterministico.mjs'
import { extrairTexto } from '../src/motor/extrair.mjs'
let ok = 0, total = 0
const check = (nome, cond) => { total++; console.log(cond ? 'PASS' : 'FAIL', nome); if (cond) ok++ }

// Padrão que falhou (fictício): NFS-e municipal em colunas embaralhadas,
// INSS zerado, sem total de retenções rotulado, relatório citando contrato
// de outro fornecedor, instrumento com UG do Contrato, NS aglutinada.
const P = '23060.000888/2026-02'
const texto = [
  'PORTARIA Nº 10, DE 16 DE JANEIRO DE 2026',
  'gestores e fiscais do Contrato nº 10/2023- EMPRESA EXEMPLO LTDA, CNPJ: 00.000.000/0001-00',
  'Portaria de fiscalização (3000001) SEI ' + P + ' / pg. 1', 'Fim da página 1',
  'RELATÓRIO MENSAL DE ACOMPANHAMENTO DE CONTRATO',
  'CONTRATO Nº. 01/2022   MÊS/ANO: 11/2026',
  'Não houveram ocorrências. Serviços prestados de forma satisfatória.',
  'Assinado eletronicamente por Fiscal Exemplo',
  'Relatório Mensal de Acompanhamento de Contrato (3000002) SEI ' + P + ' / pg. 2', 'Fim da página 2',
  'PREFEITURA MUNICIPAL DE CIDADE LONGE',
  'NOTA FISCAL DE SERVIÇO ELETRÔNICA - NFS-e', '4321',
  'Competência', 'Município Prestação', 'ISSQN a Reter', 'Valor do Serviço', 'ISSQN',
  '2.000,00', '100,00', '189,00', '12/2026',
  '163,39\t( ) Sim (X) Não',
  'REFERENTE AO CONTRATO Nº 010/2023, RELATIVO À NOVEMBRO/2026.',
  'Valor Líquido 1.811,00',
  'Nota 4321 (3000003) SEI ' + P + ' / pg. 3', 'Fim da página 3',
  'Registro Auxiliar de Nota Fiscal de Serviços - RANFS',
  'Período de Competência', '11/2026', 'Município de Prestação do Serviço', 'Aracaju - SE',
  'INSS (R$)', '0,00', 'IR (R$)', '96,00', 'PIS/COFINS/CSLL Retido (R$)', '93,00',
  'Nota RANFS (3000004) SEI ' + P + ' / pg. 4', 'Fim da página 4',
  'Instrumentos de cobrança',
  'Contrato: \t00010/2023 - 158134 ORGAO EXEMPLO',
  'UG do Contrato: \t158134',
  'Valor Faturado: \tR$ 2.000,00', 'Glosa: \t(R$ 0,00)', 'Valor Liquido: \tR$ 2.000,00',
  'Mês / Ano Referência: 11 / 2026 - R$ 2.000,00', 'Situação: \tPendente',
  'Anexo Instrumento de Cobrança (3000005) SEI ' + P + ' / pg. 5', 'Fim da página 5',
  'Escrituração 2026NS000111',
  'OBSERVACAO Registro contábil da NF 4321, Contrato nº: 00010/2023, mês(es): 11/2026',
  '05 521464 2026NE000111', '189,00', '06 531214 2026NE000111', '189,00',
  'Escrituração 2026NS000111 (3000006) SEI ' + P + ' / pg. 6', 'Fim da página 6',
  'Despacho', 'autorizo o pagamento da despesa',
  'Assinado eletronicamente por Reitor Exemplo',
  'Despacho (3000007) SEI ' + P + ' / pg. 7', 'Fim da página 7',
].join('\n')
const entrada = await extrairTexto(texto, 'processo.pdf')
const pre = montarParecer(entrada.extracao, entrada.paginas)
const titulos = pre.achados.map((a) => a.titulo).join(' | ')
const conf = pre.analiseDetalhada.conferencias
check('valores bruto/retenções/líquido', pre.analiseDetalhada.valoresResumo.bruto?.valor === 2000
  && pre.analiseDetalhada.valoresResumo.totalRetencoes?.valor === 189
  && pre.analiseDetalhada.valoresResumo.liquido?.valor === 1811)
check('soma retenções e bruto-líquido conferem', conf.filter((c) => c.bate).length >= 3)
check('IR 4,8% confere', conf.some((c) => /IR \(4,8%/.test(c.titulo) && c.bate))
check('INSS zerado não é divergência', !/INSS/.test(titulos))
check('competência 12/2026 da nota detectada', /Competência divergente/.test(titulos))
check('contrato 1/2022 do relatório, sem UG 158134', /Contrato divergente/.test(titulos)
  && pre.achados.some((a) => /1\/2022/.test(a.detalhe) && !/158134/.test(a.detalhe)))
check('aglutinação na NS pelo total somado', /aglutinado/.test(titulos))
check('instrumento líquido=bruto + pendente', /Instrumento de cobrança/.test(titulos))
check('ISS não retido × RANFS outro município', /ISS não retido/.test(titulos))
check('certidões ausentes 002', /Certidões/.test(titulos))
check('só relatório e nota marcados problema', pre.documentos.filter((d) => d.resultado === 'COM RESTRIÇÃO')
  .every((d) => ['3000002', '3000003', '3000005', '3000006'].includes(d.numero)))
check('sem pendência estimada espúria', !pre.pendencias.some((p) => /estimado/.test(p)))
console.log(`\n${ok}/${total}`)
process.exit(ok === total ? 0 : 1)
