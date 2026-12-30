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

/** Extrai valores rotulados de um documento (rótulo -> {valor, linha}). */
export function extrairRotulados(texto) {
  const rot = {}
  const defs = [
    ['inss', /\binss\b/i], ['iss', /\biss(?:qn)?\b/i],
    ['pisCofinsCsll', /pis\s*\/?\s*cofins\s*\/?\s*csll|pis\/cofins|contribui[cç][oõ]es\s+sociais/i],
    ['ir', /\b(?:irrf|imposto\s+de\s+renda)\b|\bir\b(?!\s*[-–])/i],
    ['contaVinculada', /conta\s+vinculada/i],
    ['totalRetencoes', /total\s+(?:das\s+)?reten[cç][oõ]es|reten[cç][oõ]es\s+(?:somadas|total)/i],
    ['liquido', /valor\s+l[ií]quido|l[ií]quido\s+a\s+(?:pagar|receber)|\bl[ií]quido\b/i],
    ['bruto', /valor\s+bruto|total\s+bruto|\bbruto\b/i],
    ['glosa', /\bglosa\b/i],
  ]
  for (const linhaBruta of String(texto || '').split('\n')) {
    const linha = linhaBruta.trim(); if (!linha) continue
    const vals = valoresDaLinha(linha); if (!vals.length) continue
    for (const [chave, re] of defs) {
      if (rot[chave] || !re.test(linha)) continue
      // "total retenções" não pode virar componente; componente não vira total
      if (chave !== 'totalRetencoes' && /total\s+(?:das\s+)?reten/i.test(linha)) continue
      rot[chave] = { valor: vals[vals.length - 1], linha: linha.slice(0, 220) }
    }
  }
  return rot
}

function competencias(texto) {
  const out = new Set(); const t = semAcento(texto)
  let m; const re1 = /competencia[^0-9]{0,30}(0[1-9]|1[0-2])\s*\/\s*(20\d{2})/g
  while ((m = re1.exec(t)) !== null) out.add(`${m[1]}/${m[2]}`)
  const re2 = /(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s*(?:de|\/)\s*(20\d{2})/g
  while ((m = re2.exec(t)) !== null) {
    const ctx = t.slice(Math.max(0, m.index - 60), m.index)
    if (/competencia|referente|periodo|prestacao|servico/.test(ctx)) out.add(`${String(MESES[m[1]]).padStart(2, '0')}/${m[2]}`)
  }
  return [...out]
}
const cnpjs = (texto) => [...new Set(String(texto || '').match(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g) || [])]
function rotuloNumero(texto, re) {
  const m = String(texto || '').match(re); return m ? m[1].replace(/\s+/g, '') : null
}

/** docs: documentos do motor (numero, tipo, papel, paginas, texto, valores, assinaturas, referencia). */
export function analiseDetalhada(docs) {
  const conferencias = [] // {titulo, esperado, encontrado, diferenca, bate, evidencias[], leigo}
  const achados = []      // divergências materiais (código 001)
  const observacoes = []
  const porDoc = docs.map((d) => ({
    doc: d, rot: extrairRotulados(d.texto), competencias: competencias(d.texto), cnpjs: cnpjs(d.texto),
    contrato: rotuloNumero(d.texto, /contrato\s*(?:n[ºo°.]?\s*)?(\d{1,4}\s*\/\s*20\d{2})/i),
    nfse: rotuloNumero(d.texto, /nfs-?e\s*(?:n[ºo°.]?\s*)?(\d{6,})/i),
    empenho: rotuloNumero(d.texto, /\b(20\d{2}NE\d{6})\b/i),
  }))
  const primeiro = (chave) => porDoc.find((p) => p.rot[chave])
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
  // 2) Bruto − retenções × líquido; glosa
  const bruto = primeiro('bruto'), liquido = primeiro('liquido'), totRet = primeiro('totalRetencoes')
  if (bruto && liquido && totRet) {
    conferir('Valor bruto − retenções × valor líquido', liquido.rot.liquido.valor, bruto.rot.bruto.valor - totRet.rot.totalRetencoes.valor,
      [bruto.rot.bruto.linha, totRet.rot.totalRetencoes.linha, liquido.rot.liquido.linha],
      'Bruto menos retenções é igual ao líquido.', 'Bruto menos retenções não fecha com o líquido informado.')
  }
  const glosa = primeiro('glosa')
  if (glosa && bruto) observacoes.push(`Glosa identificada de R$ ${moeda(glosa.rot.glosa.valor)} (“${glosa.rot.glosa.linha}”). Confira se o bruto já está líquido da glosa antes de comparar com liquidação/pagamento.`)
  // 3) Percentuais esperados sobre o bruto (INSS 11%, ISS 5%, PIS/COFINS/CSLL 4,65%)
  if (bruto) {
    for (const [chave, pct, nome] of [['inss', 0.11, 'INSS (11% do bruto)'], ['iss', 0.05, 'ISS (5% do bruto)'], ['pisCofinsCsll', 0.0465, 'PIS/COFINS/CSLL (4,65% do bruto)']]) {
      const achou = primeiro(chave)
      if (achou) conferir(nome, Math.round(bruto.rot.bruto.valor * pct * 100) / 100, achou.rot[chave].valor,
        [bruto.rot.bruto.linha, achou.rot[chave].linha],
        `${nome} confere sobre o valor bruto.`, `${nome} não confere sobre o valor bruto — pode ser base de cálculo diferente; peça a memória.`)
    }
  }
  // 4) Competência divergente entre peças
  const todasComp = [...new Set(porDoc.flatMap((p) => p.competencias))]
  if (todasComp.length > 1) {
    achados.push({ codigo: '001', titulo: 'Competência divergente entre documentos', detalhe: `As peças indicam competências diferentes: ${todasComp.join(' × ')}. ${porDoc.filter((p) => p.competencias.length).map((p) => `${p.doc.tipo} ${p.doc.numero}: ${p.competencias.join(', ')}`).join('; ')}.`, evidencias: [], recomendacao: 'Corrigir o período de competência na peça divergente (NFS-e/RANFS) ou justificar nos autos.' })
  }
  // 5) CNPJ mesma raiz, filial divergente
  const todosCnpj = [...new Set(porDoc.flatMap((p) => p.cnpjs))]
  const porRaiz = {}
  for (const c of todosCnpj) (porRaiz[c.slice(0, 10)] ||= []).push(c)
  for (const [raiz, lista] of Object.entries(porRaiz)) {
    if (lista.length > 1) achados.push({ codigo: '001', titulo: 'CNPJ divergente entre documentos', detalhe: `Mesma raiz ${raiz} com filiais diferentes nas peças: ${lista.join(' × ')}. Confira qual é o tomador/prestador correto.`, evidencias: [], recomendacao: 'Corrigir o CNPJ na fatura/recibo ou na NFS-e, conforme o cadastro oficial.' })
  }
  // 6) Contrato / NFS-e / empenho inconsistentes
  for (const [campo, nome] of [['contrato', 'Contrato'], ['nfse', 'NFS-e'], ['empenho', 'Empenho']]) {
    const vals = [...new Set(porDoc.map((p) => p[campo]).filter(Boolean))]
    if (vals.length > 1) achados.push({ codigo: '001', titulo: `${nome} divergente entre documentos`, detalhe: `As peças citam ${nome.toLowerCase()} diferentes: ${vals.join(' × ')}.`, evidencias: [], recomendacao: `Confirmar o ${nome.toLowerCase()} correto e corrigir a citação divergente.` })
  }
  // 7) Segregação: PIS/COFINS/CSLL aglutinado no IR ou ausente na escrituração
  const escrituracao = porDoc.find((p) => p.doc.papel === 'liquidacao' || /escritura|nota\s+de\s+sistema/i.test(p.doc.tipo || ''))
  const fontePis = porDoc.find((p) => p.rot.pisCofinsCsll && p !== escrituracao)
  const fonteIr = porDoc.find((p) => p.rot.ir && p !== escrituracao)
  if (escrituracao && fontePis && !escrituracao.rot.pisCofinsCsll) {
    const irEsc = escrituracao.rot.ir?.valor
    const aglutinado = irEsc != null && fonteIr && Math.abs(irEsc - (fonteIr.rot.ir.valor + fontePis.rot.pisCofinsCsll.valor)) < 0.005
    achados.push({ codigo: '001', titulo: aglutinado ? 'PIS/COFINS/CSLL aglutinado no IR na escrituração' : 'PIS/COFINS/CSLL ausente na escrituração',
      detalhe: aglutinado
        ? `Na escrituração (${escrituracao.doc.tipo} ${escrituracao.doc.numero}) o IR é R$ ${moeda(irEsc)}, exatamente IR (R$ ${moeda(fonteIr.rot.ir.valor)}) + PIS/COFINS/CSLL (R$ ${moeda(fontePis.rot.pisCofinsCsll.valor)}) da nota, sem destaque separado das contribuições.`
        : `A nota destaca PIS/COFINS/CSLL de R$ ${moeda(fontePis.rot.pisCofinsCsll.valor)}, mas a escrituração (${escrituracao.doc.tipo} ${escrituracao.doc.numero}) não destaca esse valor.`,
      evidencias: [fontePis.rot.pisCofinsCsll.linha, escrituracao.rot.ir?.linha].filter(Boolean),
      recomendacao: 'Verificar o enquadramento contábil/evento e segregar IR de PIS/COFINS/CSLL, ou justificar nos autos.' })
  }

  // Inventário clicável com evidência (trecho do próprio documento enviado)
  const inventario = porDoc.map((p) => ({
    numero: p.doc.numero, tipo: p.doc.tipo, papel: p.doc.papel, paginas: p.doc.paginas,
    valorReferencia: p.doc.referencia ?? null,
    assinaturas: (p.doc.assinaturas || []).map((a) => a.quem),
    competencias: p.competencias, cnpjs: p.cnpjs,
    rotulados: Object.fromEntries(Object.entries(p.rot).map(([k, v]) => [k, v.valor])),
    trecho: String(p.doc.texto || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 14).join('\n').slice(0, 1600),
    emImagem: !!p.doc.soImagem,
  }))
  return { inventario, conferencias, achados, observacoes }
}
