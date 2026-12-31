import { montarParecer } from '../src/motor/motor-deterministico.mjs'
import { extrairTexto } from '../src/motor/extrair.mjs'
let ok = 0, total = 0
const check = (nome, cond) => { total++; console.log(cond ? 'PASS' : 'FAIL', nome); if (cond) ok++ }

// Processo fictício no padrão que falhou: DANFSe com rótulo numa linha e
// valor sozinho na seguinte, tributo próprio, ISS não retido, RANFS
// ausente declarada, sem certidões, NS aglutinada, instrumento pendente.
const P = '23060.000777/2026-01'
const texto = [
  'Sumário de Faturamento',
  'Nº do Contrato: 99887',
  'Período de Faturamento: 01/11/2026 a 30/11/2026',
  'Competência: Nov/26',
  'Resumo faturamento (2000001) SEI ' + P + ' / pg. 1',
  'Fim da página 1',
  'Documento Auxiliar da NFS-e',
  'COMPETÊNCIA DA NFS-e',
  '02/12/2026',
  'NÚMERO DA NFS-e',
  '123456',
  'Descrição do Serviço',
  'PRESTAÇÃO DE SERVIÇOS TOTAL R$ 10.000,00 REF. CONTRATO 99887',
  'COFINS - Débito Apuração Própria',
  'R$ 760,00',
  'Contribuições Sociais - Retidas',
  'R$ 465,00',
  'IRRF',
  'R$ 480,00',
  'ISSQN Apurado',
  'R$ 200,00',
  'Retenção do ISSQN',
  'Não Retido',
  'Local da Prestação / Sigla UF / País',
  'Cidade Longe / SP / -',
  'Município Incidência / Sigla UF',
  'Aracaju / SE',
  'Valor da Operação / Serviço',
  'R$ 10.000,00',
  'Total das Retenções (ISSQN / Federais)',
  'R$ 945,00',
  'Valor Líquido da NFS-e',
  'R$ 9.055,00',
  'Nota 123456 (2000002) SEI ' + P + ' / pg. 2',
  'Fim da página 2',
  'Instrumentos de cobrança',
  'Contrato: \t00007/2022',
  'Número: \t123456',
  'Valor Faturado: \tR$ 10.000,00',
  'Valor Liquido: \tR$ 10.000,00',
  'Atestado Por: \t-',
  'Situação: \tPendente',
  'Anexo Instrumento de Cobrança (2000003) SEI ' + P + ' / pg. 3',
  'Fim da página 3',
  'Despacho',
  'embora tenha feito cobrança da Nota Ranfs, ainda nao a recebi, comprometo-me a acostar a nota assim que recebe-la.',
  'Assinado eletronicamente por Fulana',
  'Despacho (2000004) SEI ' + P + ' / pg. 4',
  'Fim da página 4',
  'Escrituração 2026NS000999',
  'mes(es): 11/2026 Contrato nº: 00007/2022',
  '01 521214 2026NE000111',
  '10.000,00',
  '05 521464 2026NE000111',
  '945,00',
  'Escrituração 2026NS000999 (2000005) SEI ' + P + ' / pg. 5',
  'Fim da página 5',
  'Despacho',
  'Autorizo o pagamento.',
  'Assinado eletronicamente por Fulano Diretor',
  'Despacho (2000006) SEI ' + P + ' / pg. 6',
  'Fim da página 6',
].join('\n')

const entrada = await extrairTexto(texto, 'ficticio.txt')
const pre = montarParecer(entrada.extracao, entrada.paginas)
const resumo = pre.analiseDetalhada.valoresResumo
const titulos = pre.achados.map((a) => a.titulo).join(' | ')
const codigos = pre.achados.map((a) => a.codigo)

check('bruto lido do DANFSe (rótulo e valor em linhas separadas)', resumo.bruto?.valor === 10000)
check('IR lido (IRRF, linha seguinte)', resumo.componentes.ir?.valor === 480)
check('PIS/COFINS/CSLL retido lido, não o próprio', resumo.componentes.pisCofinsCsll?.valor === 465)
check('ISS apurado/não retido não vira retenção', !resumo.componentes.iss)
check('total das retenções lido', resumo.totalRetencoes?.valor === 945)
check('líquido lido', resumo.liquido?.valor === 9055)
check('soma componentes bate', pre.analiseDetalhada.conferencias.some((c) => /Soma das retenções/.test(c.titulo) && c.bate))
check('bruto - retenções = líquido bate', pre.analiseDetalhada.conferencias.some((c) => /líquido/.test(c.titulo) && c.bate))
check('competência divergente 11/2026 x 12/2026', /Competência divergente/.test(titulos))
check('contrato divergente 99887 x 7/2022', /Contrato divergente/.test(titulos))
check('RANFS ausente 002', /RANFS ausente/.test(titulos) && codigos.includes('002'))
check('certidões ausentes 002', /Certidões/.test(titulos))
check('aglutinação na NS sem rótulos', /aglutinado/.test(titulos))
check('instrumento de cobrança líquido=bruto/pendente', /Instrumento de cobrança/.test(titulos))
check('ISS não retido com local divergente', /ISS não retido/.test(titulos))
check('veredito COM RESTRIÇÃO', pre.parecer === 'COM RESTRIÇÃO')
console.log(`${ok}/${total}`)
process.exit(ok === total ? 0 : 1)
