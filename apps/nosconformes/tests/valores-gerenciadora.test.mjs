import { montarParecer } from '../src/motor/motor-deterministico.mjs'
import { extrairTexto } from '../src/motor/extrair.mjs'
let ok = 0, total = 0
const check = (nome, cond) => { total++; console.log(cond ? 'PASS' : 'FAIL', nome); if (cond) ok++ }

// Padrão que falhou (fictício): gerenciadora com desconto contratual.
// Bruto/desconto/líquido na mesma linha, totalizadores de retenções dos
// credenciados em colunas, chave de acesso de 44 dígitos, inscrição da OB
// com NE+fonte, instrumento líquido=faturado, NS com IR+PCC aglutinados
// e ISS segregado, autorização só na assinatura do ordenador na OB.
const P = '23060.000999/2026-01'
const texto = [
  'NOTA FISCAL ELETRONICA DE SERVICOS - NFE 0001234',
  'FATURA 999 - PERIODO DE 01/11/2026 A 30/11/2026 - CONTRATO 031/2023 - COMISSAO ZERO',
  'CREDITO ELETRONICO - VL BRUTO R$ 2.000,00 - VL DESCONTO R$ 560,00 - VL LIQUIDO R$ 1.440,00 VENCIMENTO 31/12/2026',
  'VALORES DE REPASSE A TERCEIROS R$ 1.439,99',
  'IRRF PIS/PASEP COFINS CSLL',
  '0,00 0,00 0,00 0,00',
  'VALOR TOTAL DA NOTA 1.440,00',
  'Nota Fiscal (3000010) SEI ' + P + ' / pg. 1', 'Fim da página 1',
  'Relatório de Retenções de Consumo',
  'Total Valor Bruto Total Valor Líquido Total Valor Retido PCC Total Valor Retido IR Total Valor Retido ISS Valor Total Retido',
  'R$ 2.000,00 R$ 1.965,75 R$ 18,60 R$ 8,21 R$ 7,44 R$ 34,25',
  'Relatório de Retenções de Consumo (3000011) SEI ' + P + ' / pg. 2', 'Fim da página 2',
  'CHAVE DE ACESSO DA NFS-E',
  '28003082262156509000185000000000003026115011287707',
  'NÚMERO DA NFS-E COMPETÊNCIA DA NFS-E',
  '30 09/11/2026',
  'BC ISSQN Alíquota Aplicada Retenção do ISSQN ISSQN Apurado',
  'R$ 300,00 % 0,00 Não Retido R$ 0,00',
  "Anexo OS's e NF's (3000012) SEI " + P + ' / pg. 3', 'Fim da página 3',
  'Instrumentos de cobrança',
  'Contrato: 00031/2023',
  'Valor Faturado: R$ 1.440,00',
  'Valor Liquido: R$ 1.440,00',
  'Mês / Ano Referência: 11 / 2026 - R$ 1.440,00',
  'Situação: Pendente',
  'Documento Instrumento de Cobrança (3000013) SEI ' + P + ' / pg. 4', 'Fim da página 4',
  'Escrituração 2026NS000222',
  'OBSERVACAO nota fiscal: 0001234, Contrato nº: 00031/2023, mês: 11/2026, empenho 2026NE000111',
  '01 521214 2026NE000111 1.440,00',
  '05 521464 2026NE000111 26,81',
  '06 531214 2026NE000111 34,25',
  '07 521472 2026NE000111 7,44',
  'Escrituração 2026NS000222 (3000014) SEI ' + P + ' / pg. 5', 'Fim da página 5',
  'Comprovante ordens bancarias',
  'NUMERO : 2026OB000333 VALOR : 1.405,75',
  '01 401003 2026NE000111400 1.405,75',
  'ASS. ORDENADOR DESPESA : 000.000.000-00 DATA: 21Dez26',
  'ASS. GESTOR FINANCEIRO : 000.000.000-00 DATA: 21Dez26',
  'Comprovante ordens bancarias (3000015) SEI ' + P + ' / pg. 6', 'Fim da página 6',
  'Certidão SICAF',
  'Ocorrências Impeditivas indiretas: Consta. Verificar no Relatório.',
  'Receita Federal Validade: 29/05/2027',
  'Certidão SICAF (3000016) SEI ' + P + ' / pg. 7', 'Fim da página 7',
].join('\n')
const entrada = await extrairTexto(texto, 'processo.pdf')
const pre = montarParecer(entrada.extracao, entrada.paginas)
const titulos = pre.achados.map((a) => a.titulo).join(' | ')
const v = pre.analiseDetalhada.valoresResumo
check('bruto/desconto/líquido da mesma linha', v.bruto?.valor === 2000 && v.liquido?.valor === 1440)
check('total retenções dos totalizadores', v.totalRetencoes?.valor === 34.25)
check('componentes IR/PCC/ISS dos totalizadores',
  v.componentes.ir?.valor === 8.21 && v.componentes.pisCofinsCsll?.valor === 18.6 && v.componentes.iss?.valor === 7.44)
check('bruto − desconto confere', pre.analiseDetalhada.conferencias.some((c) => /desconto/.test(c.titulo) && c.bate))
check('soma retenções confere', pre.analiseDetalhada.conferencias.some((c) => /Soma das retenções × total/.test(c.titulo) && c.bate))
check('sem divergência aritmética falsa', !/Divergência:/.test(titulos))
check('chave de acesso não vira NFS-e divergente', !/NFS-e divergente/.test(titulos))
check('NE+fonte não vira empenho divergente', !/Empenho divergente/.test(titulos))
check('aglutinação IR+PCC com ISS segregado', /aglutinado/.test(titulos)
  && pre.achados.some((a) => /26,81/.test(a.detalhe)))
check('instrumento líquido=faturado + pendente', /Instrumento de cobrança/.test(titulos))
check('autorização na OB afasta 003', !/autorização/.test(titulos))
check('ISS não retido vira observação, não achado', !/ISS não retido e local/.test(titulos))
check('veredito COM RESTRIÇÃO', pre.parecer === 'COM RESTRIÇÃO')
console.log(`${ok}/${total}`)
process.exit(ok === total ? 0 : 1)
