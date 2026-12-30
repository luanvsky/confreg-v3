import { rodarPipelineExemplo, reconciliarChecklist } from '../src/data/exemplosFicticios.mjs'
let ok = 0, total = 0
const check = (nome, cond) => { total++; console.log(cond ? 'PASS' : 'FAIL', nome); if (cond) ok++ }

const pre = await rodarPipelineExemplo('com_restricao')
check('exemplo com problema: análise detalhada presente', !!pre.analiseDetalhada)
check('inventário clicável com trecho', pre.analiseDetalhada.inventario.length >= 3 && pre.analiseDetalhada.inventario[0].trecho.includes('Nota Fiscal'))
check('parecer por documento', pre.parecerEstruturado.porDocumento.length >= 3)
check('divergência INSS detectada', pre.analiseDetalhada.conferencias.some((c) => /INSS/.test(c.titulo) && !c.bate))

const audit = reconciliarChecklist({
  checklistAvaliado: [{ item: 'Cálculo de retenções federais nos termos da IN RFB 1234/2012', status: 'CONFORME', observacao: 'ok' }],
  restricoesDetectadas: [],
}, pre)
check('achado aritmético derruba item de retenções', audit.checklistAvaliado[0].status === 'NÃO CONFORME')
check('achado vira restrição visível', audit.restricoesDetectadas.some((r) => /INSS/.test(r.titulo)))

const limpo = await rodarPipelineExemplo('sem_restricao')
check('exemplo limpo: sem divergência aritmética', limpo.analiseDetalhada.conferencias.every((c) => c.bate))
console.log(`${ok}/${total}`)
process.exit(ok === total ? 0 : 1)
