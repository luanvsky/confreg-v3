import { analiseDetalhada } from '../src/motor/analise-detalhada.mjs'
const doc = (numero, tipo, papel, texto) => ({ numero, tipo, papel, paginas: [1], texto, valores: [], assinaturas: [], referencia: null, soImagem: false })
let ok = 0, total = 0
const check = (nome, cond) => { total++; console.log(cond ? 'PASS' : 'FAIL', nome); if (cond) ok++ }

// Caso sintético no padrão vigilância: centavos, competência, CNPJ, aglutinação
const nf = doc('1157768', 'Nota Fiscal', 'documento_habil', [
  'NFS-e 2026000260 Contrato 24/2023 Competência 12/2026 referente a NOVEMBRO/2026',
  'CNPJ tomador 10.728.444/0001-00 CNPJ prestador 23.934.050/0001-41',
  'Valor bruto R$ 45.965,11', 'INSS R$ 5.056,16', 'IR R$ 2.206,33',
  'PIS/COFINS/CSLL R$ 2.137,38', 'ISS R$ 2.298,26',
  'Conta Vinculada R$ 2.612,25', 'Conta Vinculada R$ 3.162,13', 'Conta Vinculada total R$ 5.774,36',
  'Fatura CNPJ 10.728.444/0003-63',
].join('\n'))
const ns = doc('1159950', 'Escrituração', 'liquidacao', [
  '2026NS015043 Competência 11/2026 Contrato 24/2023',
  'ISS R$ 2.298,26', 'INSS R$ 5.056,16', 'IR R$ 4.343,71', 'Conta Vinculada R$ 5.774,36',
  'Total das retenções R$ 17.472,49',
].join('\n'))
const r = analiseDetalhada([nf, ns])
const titulos = r.achados.map((a) => a.titulo).join(' | ')
check('centavos conta vinculada', /conta vinculada/i.test(titulos))
check('competência divergente', /Competência divergente/.test(titulos))
check('CNPJ divergente', /CNPJ divergente/.test(titulos))
check('PIS aglutinado no IR', /aglutinado no IR/.test(titulos))
check('inventário com trecho', r.inventario.length === 2 && r.inventario[0].trecho.includes('NFS-e'))
check('percentual INSS confere', r.conferencias.some((c) => /INSS/.test(c.titulo) && c.bate))

// Caso limpo: soma e líquido fecham, sem divergência
const limpo = analiseDetalhada([doc('1', 'Nota Fiscal', 'documento_habil', [
  'Competência 11/2026 Contrato 24/2023', 'Valor bruto R$ 10.000,00',
  'INSS R$ 1.100,00', 'ISS R$ 500,00', 'Total das retenções R$ 1.600,00', 'Valor líquido R$ 8.400,00',
].join('\n'))])
check('caso limpo sem achados', limpo.achados.length === 0)
check('líquido confere', limpo.conferencias.some((c) => /líquido/.test(c.titulo) && c.bate))
console.log(`${ok}/${total}`)
process.exit(ok === total ? 0 : 1)
