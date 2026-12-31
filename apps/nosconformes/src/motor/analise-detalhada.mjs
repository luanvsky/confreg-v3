/**
 * Análise detalhada determinística (sem IA externa, sem acessar SEI).
 * Só enxerga o PDF/texto público enviado: inventário de peças com evidência,
 * conferências aritméticas, divergências cadastrais/de competência,
 * segregação de retenções e parecer estruturado por documento.
 * Não inventa valor: cada número vem de uma linha do documento enviado.
 */
const MESES = { janeiro:1, fevereiro:2, marco:3, abril:4, maio:5, junho:6, julho:7, agosto:8, setembro:9, outubro:10, novembro:11, dezembro:12 }
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const moeda = (n) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const num = (br) => Number(String(br).replace(/\./g, '').replace(',', '.'))
const RE_MOEDA = /R\$\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})|(?<![\d.,])([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})(?![\d])/g

function valoresDaLinha(linha) {
  const out = []; let m; const re = new RegExp(RE_MOEDA.source, 'g')
  while ((m = re.exec(linha)) !== null) out.push(num(m[1] || m[2]))
  return out
}

/**
 * Extrai valores rotulados de um documento (rótulo -> {valor, linha}).
 * Dois layouts reais: "Rótulo R$ 1.234,56" na mesma linha e o DANFSe da
 * NFS-e nacional, em que o rótulo vem numa linha e o valor, sozinho, na
 * linha seguinte ("Valor Líquido da NFS-e\nR$ 5.411,23"). Sem o segundo
 * layout nenhum valor da nota era lido e a tela ficava sem valores.
 * Exclusões evitam o erro clássico: tributo próprio ("COFINS - Débito
 * Apuração Própria") e ISS apenas apurado/não retido NÃO são retenção.
 */
export function extrairRotulados(texto) {
  const rot = {}
  const defs = [
    ['inss', /\binss\b|contribui[cç][aã]o\s+previdenci[aá]ria\s*[-–]?\s*retida/i],
    ['iss', /reten[cç][aã]o\s+do\s+issqn|\biss(?:qn)?\s+retido\b|\biss\b/i],
    ['pisCofinsCsll', /contribui[cç][oõ]es\s+sociais\s*[-–]?\s*retidas|pis\s*\/?\s*cofins\s*\/?\s*csll(?:\s+retidos?)?|pis\/cofins/i],
    ['ir', /\b(?:irrf|imposto\s+de\s+renda)\b|\bir\b(?!\s*[-–])/i],
    ['contaVinculada', /conta\s+vinculada/i],
    ['totalRetencoes', /total\s+(?:das\s+)?reten[cç][oõ]es|reten[cç][oõ]es\s+(?:somadas|total)/i],
    ['liquido', /valor\s+l[ií]quido|l[ií]quido\s+a\s+(?:pagar|receber)|\bl[ií]quido\b/i],
    ['bruto', /valor\s+bruto|total\s+bruto|valor\s+da\s+opera[cç][aã]o|valor\s+total\s+da\s+nfs-?e|total\s+do\s+faturamento|valor\s+faturado|\bbruto\b/i],
    ['glosa', /\bglosa\b/i],
  ]
  const excluir = (chave, linha) => {
    const l = semAcento(linha)
    if (/apurado|apuração propria|apuracao propria|debito apuracao|bc issqn|base de calculo|aliquota|tipo de tributacao|local da prestacao|municipio/.test(l)) return true
    if (chave !== 'totalRetencoes' && /total\s+(?:das\s+)?reten/.test(l)) return true
    if (chave === 'liquido' && /\+\s*ibs/.test(l)) return true // "Líquido + IBS/CBS" não é o líquido
    if ((chave === 'pisCofinsCsll' || chave === 'ir' || chave === 'inss') && /proprio|propria/.test(l)) return true
    return false
  }
  const linhas = String(texto || '').split('\n').map((l) => l.trim())
  if (/issqn\s+a\s+reter/i.test(texto) && /\(\s*x\s*\)\s*n[aã]o/i.test(texto)
      && !/\(\s*x\s*\)\s*sim/i.test(texto)) {
    rot.issNaoRetido = { valor: null, linha: 'ISSQN a Reter: ( ) Sim (X) Não' }
  }
  const valorSozinho = (linha) => {
    // Valor no início da linha seguinte, sozinho ou seguido de coluna
    // vizinha separada por tab ("R$ 286,85\tTRIBUTAÇÃO FEDERAL").
    if (!/^\(?\s*R\$\s*[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}\b/.test(linha || '')
      && !/^\(?\s*[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}\s*\)?$/.test(linha || '')) return null
    const vals = valoresDaLinha(linha); return vals.length ? vals[0] : null
  }
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i]; if (!linha) continue
    // ISS declarado não retido: registra o fato, sem valor de retenção.
    if (!rot.issNaoRetido && /reten[cç][aã]o\s+do\s+issqn|issqn\s+a\s+reter/i.test(linha)) {
      const perto = [linha, linhas[i + 1] || '', linhas[i + 2] || ''].join(' ')
      if (/n[aã]o\s+retido|\(\s*x\s*\)\s*n[aã]o/i.test(perto)) rot.issNaoRetido = { valor: null, linha: perto.slice(0, 220) }
    }
    for (const [chave, re] of defs) {
      if (rot[chave] || !re.test(linha) || excluir(chave, linha)) continue
      const vals = valoresDaLinha(linha)
      if (vals.length) { rot[chave] = { valor: vals[vals.length - 1], linha: linha.slice(0, 220) }; continue }
      // Layout DANFSe: valor sozinho na próxima linha não vazia.
      let j = i + 1; while (j < linhas.length && !linhas[j]) j++
      const v = valorSozinho(linhas[j])
      if (v != null) rot[chave] = { valor: v, linha: `${linha}: R$ ${moeda(v)}`.slice(0, 220) }
    }
  }
  return rot
}

function competencias(texto) {
  const out = new Set(); const t = semAcento(texto).replace(/\s+/g, ' ')
  const add = (mes, ano) => { if (mes >= 1 && mes <= 12) out.add(`${String(mes).padStart(2, '0')}/${ano}`) }
  let m
  // Competência em data cheia (DANFSe: "COMPETÊNCIA DA NFS-e 02/12/2026")
  const reData = /competencia[^0-9]{0,40}(\d{2})\/(0[1-9]|1[0-2])\/(20\d{2})/g
  while ((m = reData.exec(t)) !== null) add(Number(m[2]), m[3])
  // Competência mm/aaaa e mês/ano de referência ("11 / 2026", "mês(es): 11/2026")
  const re1 = /(?:competencia|mes\s*\/?\s*ano\s+referencia|mes\(es\))[^0-9]{0,30}(0[1-9]|1[0-2])\s*\/\s*(20\d{2})/g
  while ((m = re1.exec(t)) !== null) add(Number(m[1]), m[2])
  // Competência abreviada ("Competência: Nov/26")
  const reAbrev = /competencia[^a-z]{0,20}(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\s*\/\s*(\d{2})\b/g
  const ABREV = { jan:1, fev:2, mar:3, abr:4, mai:5, jun:6, jul:7, ago:8, set:9, out:10, nov:11, dez:12 }
  while ((m = reAbrev.exec(t)) !== null) add(ABREV[m[1]], `20${m[2]}`)
  // Período de faturamento/prestação ("01/11/2026 a 30/11/2026")
  const rePeriodo = /(?:periodo|prestacao)[^0-9]{0,40}\d{2}\/(0[1-9]|1[0-2])\/(20\d{2})\s*a\s*\d{2}\/(0[1-9]|1[0-2])\/(20\d{2})/g
  while ((m = rePeriodo.exec(t)) !== null) { add(Number(m[1]), m[2]); add(Number(m[3]), m[4]) }
  // Layout em colunas (NFS-e municipal): rótulos vêm antes dos valores e a
  // competência cai sozinha numa linha "12/2026", longe do rótulo.
  if (/competencia/.test(t)) {
    for (const linha of String(texto || '').split('\n')) {
      const mm = linha.trim().match(/^(0[1-9]|1[0-2])\/(20\d{2})$/)
      if (mm) add(Number(mm[1]), mm[2])
    }
  }
  const re2 = /(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s*(?:de|\/)\s*(20\d{2})/g
  while ((m = re2.exec(t)) !== null) {
    const ctx = t.slice(Math.max(0, m.index - 60), m.index)
    if (/competencia|referente|periodo|prestacao|servico|mes de/.test(ctx)) add(MESES[m[1]], m[2])
  }
  return [...out]
}
const cnpjs = (texto) => [...new Set(String(texto || '').match(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g) || [])]
function rotuloNumero(texto, re) {
  const m = String(texto || '').match(re); return m ? m[1].replace(/\s+/g, '') : null
}
/** Contratos citados, normalizados: "00001/2022" = "01/2022"; contrato sem
 *  ano do faturamento ("Contrato: 11272") também conta como citação. */
function contratosDe(texto) {
  const t = String(texto || '').replace(/\s+/g, ' ')
  const out = new Set(); let m
  const reAno = /contrato[\s.:ºo°n-]*0*(\d{1,5})\s*\/\s*(20\d{2})/gi
  while ((m = reAno.exec(t)) !== null) out.add(`${Number(m[1])}/${m[2]}`)
  // Sem ano ("Contrato: 11272"): não vale se seguido de "/ano" (é o mesmo
  // contrato com ano), nem "UG do Contrato: 158134" (é a unidade gestora).
  const reSemAno = /(?<!ug\s)(?:n[ºo°.]?\s*do\s+contrato|ref\.?\s*contrato|contrato)\s*:\s*0*(\d{4,6})\b(?!\s*\/)/gi
  while ((m = reSemAno.exec(t)) !== null) {
    if (/ug\s+do\s+$/i.test(t.slice(Math.max(0, m.index - 12), m.index))) continue
    const v = String(Number(m[1]))
    if (![...out].some((c) => c.split('/')[0] === v)) out.add(v)
  }
  return [...out]
}
function nfseDe(texto, tipo) {
  const t = String(texto || '')
  return rotuloNumero(t, /n[uú]mero\s+da\s+nfs-?e\s*\n?\s*(\d{5,})/i)
    || rotuloNumero(t, /nfs-?e\s*(?:n[ºo°.]?\s*)?(\d{6,})/i)
    || rotuloNumero(t, /nota\s+fiscal\s*(?:n[ºo°.]?\s*)?(\d{5,})/i)
    || (/^nota\s+\d/i.test(tipo || '') ? rotuloNumero(tipo, /^nota\s+(\d{5,})/i) : null)
}
function empenhoDe(texto) {
  const m = String(texto || '').match(/\b(20\d{2})NE0*(\d{1,6})\b/i)
  return m ? `${m[1]}NE${m[2].padStart(6, '0')}` : null
}

/** docs: documentos do motor (numero, tipo, papel, paginas, texto, valores, assinaturas, referencia). */
export function analiseDetalhada(docs) {
  const conferencias = [] // {titulo, esperado, encontrado, diferenca, bate, evidencias[], leigo}
  const achados = []      // divergências materiais (código 001)
  const observacoes = []
  const porDoc = docs.map((d) => ({
    doc: d, rot: extrairRotulados(d.texto), competencias: competencias(d.texto), cnpjs: cnpjs(d.texto),
    contratos: contratosDe(d.texto),
    nfse: nfseDe(d.texto, d.tipo),
    empenho: empenhoDe(d.texto),
  }))
  const primeiro = (chave) => porDoc.find((p) => p.rot[chave])
  // Valores de referência vêm da nota/fatura, não do instrumento de cobrança.
  const preferir = (chave) => porDoc.find((p) => p.rot[chave] && p.doc.papel === 'documento_habil')
    || porDoc.find((p) => p.rot[chave] && /nota|fatura/i.test(p.doc.tipo || ''))
    || primeiro(chave)
  const conferir = (titulo, esperado, encontrado, evidencias, leigoOk, leigoErro) => {
    const diferenca = Math.round((encontrado - esperado) * 100) / 100
    const bate = Math.abs(diferenca) < 0.005
    conferencias.push({ titulo, esperado, encontrado, diferenca, bate, evidencias: evidencias.filter(Boolean), leigo: bate ? leigoOk : leigoErro })
    if (!bate) achados.push({ codigo: '001', titulo: `Divergência: ${titulo}`, detalhe: `${leigoErro} Esperado R$ ${moeda(esperado)}, encontrado R$ ${moeda(encontrado)} (diferença de R$ ${moeda(Math.abs(diferenca))}).`, evidencias: evidencias.filter(Boolean), recomendacao: 'Pedir memória de cálculo e corrigir a peça divergente antes de registrar sem ocorrência.' })
    return bate
  }

  // 1) Soma dos componentes de retenção × total informado (por documento e no conjunto)
  for (const p of porDoc) {
    const comp = ['inss', 'ir', 'pisCofinsCsll', 'iss', 'contaVinculada'].filter((k) => p.rot[k])
    if (p.rot.totalRetencoes && comp.length >= 2) {
      const soma = comp.reduce((s, k) => s + p.rot[k].valor, 0)
      conferir(`Soma das retenções × total informado (${p.doc.tipo} ${p.doc.numero})`, p.rot.totalRetencoes.valor, soma,
        [p.rot.totalRetencoes.linha, ...comp.map((k) => p.rot[k].linha)],
        'A soma das retenções bate com o total informado.', 'A soma das parcelas de retenção não bate com o total informado, nem que seja por centavos.')
    }
  }
  // Conta vinculada: parcelas × total da conta vinculada
  for (const p of porDoc) {
    const linhas = String(p.doc.texto || '').split('\n').filter((l) => /conta\s+vinculada/i.test(l))
    const parcelas = linhas.flatMap(valoresDaLinha)
    if (p.rot.contaVinculada && parcelas.length >= 3) {
      const total = p.rot.contaVinculada.valor
      const somaParcelas = parcelas.filter((v) => Math.abs(v - total) >= 0.005).reduce((s, v) => s + v, 0)
      if (somaParcelas > 0) conferir(`Parcelas da conta vinculada × total (${p.doc.tipo} ${p.doc.numero})`, total, somaParcelas, linhas.map((l) => l.trim().slice(0, 220)),
        'As parcelas da conta vinculada somam o total informado.', 'As parcelas da conta vinculada não somam o total informado.')
    }
  }
  // 2) Bruto − retenções × líquido; glosa. Sem total rotulado legível, o
  // total é a soma dos componentes destacados na nota/RANFS (declarado).
  const bruto = preferir('bruto'), liquido = preferir('liquido')
  const somaComp = ['ir', 'pisCofinsCsll', 'inss', 'iss', 'contaVinculada']
    .reduce((soma, k) => { const p = preferir(k); return p ? soma + p.rot[k].valor : soma }, 0)
  const totRetRot = preferir('totalRetencoes')
  const totRetValor = totRetRot ? totRetRot.rot.totalRetencoes.valor
    : (somaComp > 0 ? Math.round(somaComp * 100) / 100 : null)
  const totRet = totRetValor != null ? { rot: { totalRetencoes: { valor: totRetValor, linha: totRetRot ? totRetRot.rot.totalRetencoes.linha : 'Soma dos componentes de retenção identificados na nota.' } } } : null
  if (bruto && liquido && totRet) {
    conferir('Soma das retenções × bruto − líquido', bruto.rot.bruto.valor - liquido.rot.liquido.valor, totRetValor,
      [bruto.rot.bruto.linha, liquido.rot.liquido.linha],
      'A soma das retenções bate com a diferença entre bruto e líquido.', 'A soma das retenções não bate com a diferença entre bruto e líquido.')
    conferir('Valor bruto − retenções × valor líquido', liquido.rot.liquido.valor, bruto.rot.bruto.valor - totRetValor,
      [bruto.rot.bruto.linha, totRet.rot.totalRetencoes.linha, liquido.rot.liquido.linha],
      'Bruto menos retenções é igual ao líquido.', 'Bruto menos retenções não fecha com o líquido informado.')
  }
  const glosa = primeiro('glosa')
  if (glosa && bruto && glosa.rot.glosa.valor > 0) observacoes.push(`Glosa identificada de R$ ${moeda(glosa.rot.glosa.valor)} (“${glosa.rot.glosa.linha}”). Confira se o bruto já está líquido da glosa antes de comparar com liquidação/pagamento.`)
  // 3) Percentuais esperados sobre o bruto (INSS 11%, ISS 5%, PIS/COFINS/CSLL 4,65%)
  if (bruto) {
    for (const [chave, pct, nome] of [['inss', 0.11, 'INSS (11% do bruto)'], ['iss', 0.05, 'ISS (5% do bruto)'], ['pisCofinsCsll', 0.0465, 'PIS/COFINS/CSLL (4,65% do bruto)']]) {
      const achou = primeiro(chave)
      if (achou && achou.rot[chave].valor === 0) {
        observacoes.push(`${nome.split(' (')[0]} consta zerado na nota (${achou.doc.tipo} ${achou.doc.numero}): sem retenção destacada, não há percentual a conferir. Confira se a não retenção tem suporte (ex.: locação sem mão de obra).`)
      } else if (achou) conferir(nome, Math.round(bruto.rot.bruto.valor * pct * 100) / 100, achou.rot[chave].valor,
        [bruto.rot.bruto.linha, achou.rot[chave].linha],
        `${nome} confere sobre o valor bruto.`, `${nome} não confere sobre o valor bruto — pode ser base de cálculo diferente; peça a memória.`)
    }
  }
    // IR: alíquota varia por serviço (1,5% a 4,8% na IN 1.234/2012);
    // confere contra a alíquota conhecida mais próxima, sem inventar.
    const irAchou = primeiro('ir')
    if (irAchou && irAchou.rot.ir.valor > 0) {
      const aliquotas = [0.015, 0.024, 0.036, 0.048]
      const melhor = aliquotas.reduce((a, b) =>
        Math.abs(bruto.rot.bruto.valor * b - irAchou.rot.ir.valor) < Math.abs(bruto.rot.bruto.valor * a - irAchou.rot.ir.valor) ? b : a)
      const esperado = Math.round(bruto.rot.bruto.valor * melhor * 100) / 100
      if (Math.abs(esperado - irAchou.rot.ir.valor) < 0.02) {
        conferir(`IR (${String(melhor * 100).replace('.', ',')}% do bruto)`, esperado, irAchou.rot.ir.valor,
          [bruto.rot.bruto.linha, irAchou.rot.ir.linha],
          'IR confere sobre o valor bruto.', 'IR não confere sobre o valor bruto.')
      } else {
        observacoes.push(`IR de R$ ${moeda(irAchou.rot.ir.valor)} não corresponde a alíquota usual (1,5%–4,8%) sobre o bruto: peça a memória de cálculo.`)
      }
    }
  // 4) Competência divergente entre peças
  const todasComp = [...new Set(porDoc.flatMap((p) => p.competencias))]
  if (todasComp.length > 1) {
    const contComp = {}; porDoc.forEach((p) => p.competencias.forEach((c) => contComp[c] = (contComp[c] || 0) + 1))
    const compMaioria = Object.entries(contComp).sort((a, b) => b[1] - a[1])[0][0]
    achados.push({ codigo: '001', titulo: 'Competência divergente entre documentos',
      documentos: porDoc.filter((p) => p.competencias.some((c) => c !== compMaioria)).map((p) => p.doc.numero), detalhe: `As peças indicam competências diferentes: ${todasComp.join(' × ')}. ${porDoc.filter((p) => p.competencias.length).map((p) => `${p.doc.tipo} ${p.doc.numero}: ${p.competencias.join(', ')}`).join('; ')}.`, evidencias: [], recomendacao: 'Corrigir o período de competência na peça divergente (NFS-e/RANFS) ou justificar nos autos.' })
  }
  // 5) CNPJ mesma raiz, filial divergente
  const todosCnpj = [...new Set(porDoc.flatMap((p) => p.cnpjs))]
  const porRaiz = {}
  for (const c of todosCnpj) (porRaiz[c.slice(0, 10)] ||= []).push(c)
  for (const [raiz, lista] of Object.entries(porRaiz)) {
    if (lista.length > 1) achados.push({ codigo: '001', titulo: 'CNPJ divergente entre documentos', detalhe: `Mesma raiz ${raiz} com filiais diferentes nas peças: ${lista.join(' × ')}. Confira qual é o tomador/prestador correto.`, evidencias: [], recomendacao: 'Corrigir o CNPJ na fatura/recibo ou na NFS-e, conforme o cadastro oficial.' })
  }
  // 6) Contrato / NFS-e / empenho inconsistentes
  {
    const vals = [...new Set(porDoc.flatMap((p) => p.contratos))]
    if (vals.length > 1) {
      const contC = {}; porDoc.forEach((p) => p.contratos.forEach((c) => contC[c] = (contC[c] || 0) + 1))
      const maioria = Object.entries(contC).sort((a, b) => b[1] - a[1])[0][0]
      achados.push({ codigo: '001', titulo: 'Contrato divergente entre documentos',
        documentos: porDoc.filter((p) => p.contratos.some((c) => c !== maioria)).map((p) => p.doc.numero), detalhe: `As peças citam contratos diferentes: ${vals.join(' × ')} (${porDoc.filter((p) => p.contratos.length).map((p) => `${p.doc.tipo} ${p.doc.numero}: ${p.contratos.join(', ')}`).join('; ')}).`, evidencias: [], recomendacao: 'Confirmar o contrato correto e corrigir a citação divergente.' })
    }
  }
  for (const [campo, nome] of [['nfse', 'NFS-e'], ['empenho', 'Empenho']]) {
    const vals = [...new Set(porDoc.map((p) => p[campo]).filter(Boolean))]
    if (vals.length > 1) achados.push({ codigo: '001', titulo: `${nome} divergente entre documentos`, detalhe: `As peças citam ${nome.toLowerCase()} diferentes: ${vals.join(' × ')}.`, evidencias: [], recomendacao: `Confirmar o ${nome.toLowerCase()} correto e corrigir a citação divergente.` })
  }
  // 7) Segregação: PIS/COFINS/CSLL aglutinado no IR ou ausente na escrituração
  const escrituracao = porDoc.find((p) => p.doc.papel === 'liquidacao' || /escritura|nota\s+de\s+sistema/i.test(p.doc.tipo || ''))
  const fontePis = porDoc.find((p) => p.rot.pisCofinsCsll && p !== escrituracao)
  const fonteIr = porDoc.find((p) => p.rot.ir && p !== escrituracao)
  if (escrituracao && fontePis && !escrituracao.rot.pisCofinsCsll) {
    const irEsc = escrituracao.rot.ir?.valor
    // NS sem rótulos: o total das retenções aparece num evento só, sem
    // segregar IR × PIS/COFINS/CSLL — também é aglutinação.
    const totFonte = porDoc.find((p) => p.rot.totalRetencoes && p !== escrituracao)
    const totalEsperado = totFonte ? totFonte.rot.totalRetencoes.valor
      : (fonteIr ? Math.round((fonteIr.rot.ir.valor + fontePis.rot.pisCofinsCsll.valor) * 100) / 100 : null)
    const totalNaEsc = totalEsperado != null && String(escrituracao.doc.texto || '').split('\n')
      .some((l) => valoresDaLinha(l).some((v) => Math.abs(v - totalEsperado) < 0.005))
    const aglutinado = (irEsc != null && fonteIr && Math.abs(irEsc - (fonteIr.rot.ir.valor + fontePis.rot.pisCofinsCsll.valor)) < 0.005)
      || (totalNaEsc && !escrituracao.rot.ir && fonteIr)
    achados.push({ codigo: '001', titulo: aglutinado ? 'PIS/COFINS/CSLL aglutinado no IR na escrituração' : 'PIS/COFINS/CSLL ausente na escrituração',
      detalhe: aglutinado
        ? `Na escrituração (${escrituracao.doc.tipo} ${escrituracao.doc.numero}) as retenções estão num valor só de R$ ${moeda(irEsc ?? totalEsperado)}, exatamente IR (R$ ${moeda(fonteIr.rot.ir.valor)}) + PIS/COFINS/CSLL (R$ ${moeda(fontePis.rot.pisCofinsCsll.valor)}) da nota, sem destaque separado das contribuições.`
        : `A nota destaca PIS/COFINS/CSLL de R$ ${moeda(fontePis.rot.pisCofinsCsll.valor)}, mas a escrituração (${escrituracao.doc.tipo} ${escrituracao.doc.numero}) não destaca esse valor.`,
      evidencias: [fontePis.rot.pisCofinsCsll.linha, escrituracao.rot.ir?.linha].filter(Boolean),
      recomendacao: 'Verificar o enquadramento contábil/evento e segregar IR de PIS/COFINS/CSLL, ou justificar nos autos.' })
  }

  // 8) RANFS ausente declarada nos autos (juntada posterior anunciada)
  const temPecaRanfs = porDoc.some((p) => /ranfs/i.test(p.doc.tipo || ''))
  if (!temPecaRanfs) {
    for (const p of porDoc) {
      const t = semAcento(p.doc.texto)
      if (/ranfs/.test(t) && /(ainda nao|nao) (a |o )?recebi|sera anexad|anexado posteriormente|acostar a nota|juntada posterior/.test(t)) {
        achados.push({ codigo: '002', titulo: 'RANFS ausente no processo', detalhe: `O ${p.doc.tipo} ${p.doc.numero} registra que a RANFS ainda não foi recebida e será juntada depois. Sem a RANFS a instrução está incompleta.`, evidencias: [String(p.doc.texto).split('\n').find((l) => /ranfs/i.test(l))?.trim().slice(0, 220)].filter(Boolean), recomendacao: 'Acostar a RANFS antes de concluir o registro, ou registrar a ocorrência 002.' })
        break
      }
    }
  }
  // 9) Certidões/regularidade ausentes em pagamento de serviço contratado
  const textoConjunto = porDoc.map((p) => `${p.doc.tipo} ${p.doc.texto}`).join('\n')
  const ehServicoContratado = /contrato|prestacao de servico|servicos terceirizados|outsourcing/i.test(semAcento(textoConjunto))
  const temCertidao = porDoc.some((p) => /certid|sicaf|regularidade fiscal|cndt|crf/i.test(p.doc.tipo || ''))
  if (ehServicoContratado && !temCertidao && porDoc.some((p) => p.doc.papel === 'liquidacao')) {
    achados.push({ codigo: '002', titulo: 'Certidões de regularidade ausentes', detalhe: 'Pagamento de serviço contratado sem peça de certidões/SICAF no arquivo enviado. Não dá para confirmar a regularidade fiscal/trabalhista do prestador.', evidencias: [], recomendacao: 'Acostar as certidões vigentes (federal, FGTS/CRF, CNDT, estadual/municipal) ou registrar a ocorrência 002.' })
  }
  // 10) Instrumento de cobrança (Contratos.gov): líquido = bruto, pendente
  for (const p of porDoc) {
    if (!/instrumento de cobran/i.test(semAcento(p.doc.tipo || ''))) continue
    const t = semAcento(p.doc.texto)
    const problemas = []
    if (p.rot.liquido && bruto && totRet && totRet.rot.totalRetencoes.valor > 0
      && Math.abs(p.rot.liquido.valor - bruto.rot.bruto.valor) < 0.005)
      problemas.push(`valor líquido lançado igual ao bruto (R$ ${moeda(p.rot.liquido.valor)}), sem abater as retenções de R$ ${moeda(totRet.rot.totalRetencoes.valor)}`)
    if (/situacao:\s*pendente/.test(t)) problemas.push('situação Pendente')
    if (/atestado por:\s*-/.test(t)) problemas.push('campo “Atestado Por” vazio')
    if (problemas.length) achados.push({ codigo: '001', titulo: 'Instrumento de cobrança inadequado', detalhe: `No ${p.doc.tipo} ${p.doc.numero}: ${problemas.join('; ')}.`, evidencias: [p.rot.liquido?.linha].filter(Boolean), recomendacao: 'Ajustar o líquido no Contratos.gov, concluir o atesto e a situação do instrumento.' })
  }
  // 11) ISS não retido com local da prestação divergente da incidência
  for (const p of porDoc) {
    if (!p.rot.issNaoRetido) continue
    const t = String(p.doc.texto || '').replace(/\s+/g, ' ')
    const local = t.match(/Local da Presta[cç][aã]o[^:]*:?\s*([A-Za-zÀ-ÿ' ]+?)\s*\/\s*([A-Z]{2})\b/i)
    const incid = t.match(/Munic[ií]pio Incid[eê]ncia[^/]*\/\s*([A-Za-zÀ-ÿ' ]+?)\s*\/\s*([A-Z]{2})\b/i)
      || t.match(/Munic[ií]pio \/ Sigla UF\s+([A-Za-zÀ-ÿ' ]+?)\s*\/\s*([A-Z]{2})\b/i)
    if (local && incid && semAcento(local[1].trim()) !== semAcento(incid[1].trim())) {
      achados.push({ codigo: '001', titulo: 'ISS não retido e local da prestação divergente', detalhe: `Na nota (${p.doc.tipo} ${p.doc.numero}) o ISS consta “Não Retido”, o local da prestação é ${local[1].trim()}/${local[2]} e o município de incidência/tomador é ${incid[1].trim()}/${incid[2]}. Falta suporte para a não retenção.`, evidencias: [p.rot.issNaoRetido.linha], recomendacao: 'Justificar a não retenção do ISS e corrigir o local da prestação, se for o caso.' })
    } else {
      // NFS-e emitida em outro município + RANFS com prestação no município
      // do tomador e ISS exigível fora: falta suporte para a não retenção.
      const emissor = String(p.doc.texto || '').match(/PREFEITURA MUNICIPAL DE\s+([A-Za-zÀ-ÿ ]+?)(?:\n|\s{2,})/i)
      const ranfs = porDoc.find((q) => /ranfs/i.test(q.doc.tipo || ''))
      const localRanfs = ranfs && String(ranfs.doc.texto || '').match(/Munic[ií]pio de Presta[cç][aã]o do Servi[cç]o\s+([A-Za-zÀ-ÿ ]+?)\s*-\s*([A-Z]{2})/i)
      if (emissor && localRanfs && semAcento(emissor[1].trim()) !== semAcento(localRanfs[1].trim())) {
        achados.push({ codigo: '001', titulo: 'ISS não retido e local da prestação divergente',
          documentos: [p.doc.numero],
          detalhe: `Na nota (${p.doc.tipo} ${p.doc.numero}), emitida em ${emissor[1].trim()}, o ISS consta não retido; a RANFS (${ranfs.doc.tipo} ${ranfs.doc.numero}) indica prestação em ${localRanfs[1].trim()}/${localRanfs[2]}. Falta suporte para a não retenção e para o município de incidência.`,
          evidencias: [p.rot.issNaoRetido.linha],
          recomendacao: 'Justificar a não retenção do ISS e o município de incidência, ou recolher/retificar.' })
      } else {
        observacoes.push(`ISS declarado não retido na nota (${p.doc.tipo} ${p.doc.numero}). Confira o suporte legal da não retenção.`)
      }
    }
  }

  // Resumo de valores para o cartão: bruto, retenções (total e componentes)
  // e líquido, cada um com a linha de evidência e a peça de origem.
  const itemResumo = (chave) => {
    const p = preferir(chave); if (!p) return null
    return { valor: p.rot[chave].valor, evidencia: p.rot[chave].linha, documento: `${p.doc.tipo} ${p.doc.numero}`, paginas: p.doc.paginas }
  }
  const valoresResumo = {
    bruto: itemResumo('bruto'),
    totalRetencoes: itemResumo('totalRetencoes'),
    liquido: itemResumo('liquido'),
    componentes: Object.fromEntries(['ir', 'pisCofinsCsll', 'inss', 'iss', 'contaVinculada']
      .map((k) => [k, itemResumo(k)]).filter(([, v]) => v)),
  }
  // Sem total informado, o total é a soma dos componentes (declarado como soma).
  if (!valoresResumo.totalRetencoes && Object.keys(valoresResumo.componentes).length) {
    const soma = Object.values(valoresResumo.componentes).reduce((s, c) => s + c.valor, 0)
    valoresResumo.totalRetencoes = { valor: Math.round(soma * 100) / 100, evidencia: 'Soma dos componentes de retenção identificados na nota.', documento: null, paginas: [] }
  }

  // Inventário clicável com evidência (trecho do próprio documento enviado)
  const inventario = porDoc.map((p) => ({
    numero: p.doc.numero, tipo: p.doc.tipo, papel: p.doc.papel, paginas: p.doc.paginas,
    valorReferencia: p.doc.referencia ?? null,
    assinaturas: (p.doc.assinaturas || []).map((a) => a.quem),
    competencias: p.competencias, cnpjs: p.cnpjs,
    rotulados: Object.fromEntries(Object.entries(p.rot).filter(([, v]) => v.valor != null).map(([k, v]) => [k, v.valor])),
    trecho: String(p.doc.texto || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 14).join('\n').slice(0, 1600),
    emImagem: !!p.doc.soImagem,
  }))
  return { inventario, conferencias, achados, observacoes, valoresResumo }
}
