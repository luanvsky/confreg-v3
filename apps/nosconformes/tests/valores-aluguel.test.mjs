import { montarParecer } from '../src/motor/motor-deterministico.mjs'
import { extrairTexto } from '../src/motor/extrair.mjs'
let ok = 0, total = 0
const check = (nome, cond) => { total++; console.log(cond ? 'PASS' : 'FAIL', nome); if (cond) ok++ }

// Padrão que falhou (fictício): aluguel com locador imune, fatura com
// TOTAL solto e líquido igual ao bruto, instrumento estranho de outro
// contrato/fornecedor com Valor Faturado, atesto de outra fatura, CNPJ do
// pagador com dígitos transpostos, certidões vencidas e SICAF com pendência.
const P = '23060.000888/2026-02'
const texto = [
  'Nota de Empenho 2026NE000120 DESPESA COM ALUGUEL CONTRATO 04/2022 CNPJ 10.728.444/0001-00 Valor 10.000,00 processo 23060.000111/2022-21',
  'Nota empenho 2026NE120 (3000020) SEI ' + P + ' / pg. 1', '--- Fim da página 1 de 8 ---',
  'ATESTADO DE LIQUIDAÇÃO DA DESPESA Atesto que a prestação referente à nota fiscal nº 102026 foi executada conforme contrato, artigo 63, da Lei 4.320/64. Documento assinado eletronicamente por FULANO em 16/12/2026',
  'Atesto Liquidação Despesa 3000021 SEI ' + P + ' / pg. 2', '--- Fim da página 2 de 8 ---',
  'FATURA PAGADOR CNPJ: 10.278.444/0001-00 Aluguel do período de 01/11/2026 a 30/11/2026 Conforme contrato N° 04/2022 8.000,00 adaptacoes 2.000,00',
  'TOTAL 10.000,00 RETENÇÕES FEDERAIS IR IMUNE PIS IMUNE VALOR LÍQUIDO 10.000,00 A imunidade está fundada no artigo 150 da constituição.',
  'Nota 112026 (3000022) SEI ' + P + ' / pg. 3', '--- Fim da página 3 de 8 ---',
  'Prefeitura Municipal CERTIDÃO POSITIVA COM EFEITO DE NEGATIVA Secretaria Municipal da Fazenda Esta certidão será válida até 08/12/2026',
  'Certidão Negativa de Débitos Estaduais válida até 14/10/2026 sefaz',
  'Certidão atualizadas (3000023) SEI ' + P + ' / pg. 4', '--- Fim da página 4 de 8 ---',
  'Instrumentos de cobrança Contrato: 01379/2024 Valor Faturado: R$ 3.000,00 Valor Liquido: R$ 3.000,00 Empenhos: 2026NE000160 Situação: Pendente',
  'Anexo Instrumento de Cobrança (3000024) SEI ' + P + ' / pg. 5', '--- Fim da página 5 de 8 ---',
  'Contrato 00004/2022 Número do Documento 112026 Valor R$ 10.000,00 Valor Líquido a pagar R$ 10.000,00 Dt. Liquidação 14/12/2026 Empenhos 2026NE000120 Situacao PEN',
  'Documento Instrumento de Cobrança correto (3000025) SEI ' + P + ' / pg. 6', '--- Fim da página 6 de 8 ---',
  'Escrituração 2026NS014500 FAVORECIDO aluguel mês 11/2026 fatura 11/2026 valor de R$ 10.000,00 contrato 04/2022 proc. ' + P + ' 01 521214 2026NE000120 10.000,00',
  'Escrituração do gasto - 2026NS014500 (3000026) SEI ' + P + ' / pg. 7', '--- Fim da página 7 de 8 ---',
  'Despacho autorizo o pagamento da despesa. Documento assinado eletronicamente por REITOR em 16/12/2026 Consulta sicaf Fornecedor possui pendências em um ou mais níveis de cadastramento. Receita Municipal (Isento) Validade: 31/12/2024 (*)',
  'Despacho 3000027 SEI ' + P + ' / pg. 8', '--- Fim da página 8 de 8 ---',
].join('\n')
const entrada = await extrairTexto(texto, 'processo.pdf')
const pre = montarParecer(entrada.extracao, entrada.paginas)
const titulos = pre.achados.map((a) => a.titulo).join(' | ')
const v = pre.analiseDetalhada.valoresResumo
check('processo principal é o do rodapé', pre.processo === P)
check('bruto da fatura (TOTAL), não do instrumento estranho', v.bruto?.valor === 10000)
check('líquido igual ao bruto', v.liquido?.valor === 10000)
check('conferência bruto×líquido bate', pre.analiseDetalhada.conferencias.some((c) => c.bate && /sem retenções/.test(c.titulo)))
check('observação de imunidade', pre.observacoes.some((o) => /imunidade/.test(o)))
check('atesto de outra fatura', /Atesto refere outra nota/.test(titulos))
check('CNPJ transposto', /CNPJ provavelmente digitado errado/.test(titulos))
check('certidões vencidas municipal+estadual', /Certidões vencidas/.test(titulos) && pre.achados.some((a) => /municipal/.test(a.detalhe) && /estadual/.test(a.detalhe)))
check('instrumento correto Pendente (PEN)', pre.achados.filter((a) => /Instrumento de cobrança inadequado/.test(a.titulo)).length >= 2)
check('parecer COM RESTRIÇÃO', pre.parecer === 'COM RESTRIÇÃO')
console.log(`\n${ok}/${total}`)
process.exit(ok === total ? 0 : 1)
