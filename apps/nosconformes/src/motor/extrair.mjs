/**
 * =====================================================================
 *  Núcleo de extração de processo do SEI — importável.
 * =====================================================================
 *  Mesma lógica do CLI `extrair-processo.mjs`, mas em função pura que
 *  recebe buffers em memória. Usado por:
 *    - `extrair-processo.mjs` (linha de comando local)
 *    - `api/analisar.js` (função serverless do Vercel)
 *
 *  Não escreve em disco e não lê token: é só a extração determinística
 *  de texto, valores, árvore de documentos e assinaturas.
 * =====================================================================
 */

// ------------------------------------------------------------- padroes
/** Numero de processo SEI (ex.: 23060.014520/2026-11). */
const RE_PROCESSO   = /\b\d{5}\.\d{5,7}\/\d{4}-\d{2}\b/g
/** Rodapé do SEI: "Despacho 1074963 SEI 23464.000363/2026-31 / pg. 4". */
const RE_RODAPE     = /([^\n]{0,100}?)\s*\(?(\d{6,9})\)?\s+SEI\s+[0-9]{5}\.[0-9/.-]+\s*\/\s*pg\.\s*(\d+)/g
/** Documento SIAFI (ex.: 2026NE000184, 2026NS007619, 2026OB003618). */
const RE_SIAFI      = /\b20[0-9]{2}(?:NE|NS|NL|NP|OB|RO|NC|RP|DF|GP|LF)\d{6}\b/gi
/** Documento do SEI citado com numero (ex.: "Despacho 1035940"). */
const RE_DOC_SEI    = /\b(Despacho|Planilha|Parecer|Termo|Portaria|Nota|Memorando|Oficio|Of[ií]cio|Anexo|Documento|Comprovante|Recibo|Escritura[cç][aã]o|Lista de Compra|Extrato|Contrato|Edital|Proposta|Atesto|Liquida[cç][aã]o|Empenho|Autoriza[cç][aã]o)\s*(?:SEI\s*)?(?:n[ºo°.]?\s*)?(\d{5,9})\b/gi
/** Valor monetario com simbolo explicito (ex.: R$ 1.234,56). */
const RE_DINHEIRO   = /R\$\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/g
/** Número em formato monetário SEM o símbolo (relatórios em tabela). */
const RE_NUMERO_SEM_SIMBOLO = /\b[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}\b/g
/** CNPJ. */
const RE_CNPJ       = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g
/** Assinatura eletronica do SEI. */
const RE_ASSINATURA = /Assinado\s+eletronicamente\s+por[:\s]+([^\n]{3,80})/gi
/** Data dd/mm/aaaa. */
const RE_DATA       = /\b\d{2}\/\d{2}\/\d{4}\b/g

function unicos (re, texto, grupo = 0) {
  const achados = new Map()
  const r = new RegExp(re.source, re.flags)
  let m
  while ((m = r.exec(texto)) !== null) {
    const v = (m[grupo] || m[0]).trim()
    if (v) achados.set(v.toUpperCase(), v)
  }
  return [...achados.values()]
}

function paraNumero (br) {
  return Number(String(br).replace(/\./g, '').replace(',', '.'))
}

/* =====================================================================
 *  Função principal: buffers em memória → estrutura pronta para o motor.
 * =====================================================================
 *  @param entradas  [{ nome: string, buffer: Uint8Array | Buffer }]
 *  @returns { extracao, paginas }
 */
export async function extrairBuffers (entradas) {
  const arquivos = []
  const paginas = []

  for (const e of entradas) {
    const nome = String(e.nome || 'documento.pdf')
    const buf = Buffer.from(e.buffer)
    let paginasDoArquivo = []
    let erro = null
    try {
      const { PDFParse } = await import('pdf-parse')
      const parser = new PDFParse({ data: buf })
      const r = await parser.getText()
      paginasDoArquivo = (r.pages || []).map((pg) => ({
        num: pg.num,
        texto: (pg.text || '').replace(/\r/g, ''),
      }))
    } catch (err) {
      erro = err.message
    }

    const totalChars = paginasDoArquivo.reduce((s, p) => s + p.texto.length, 0)
    /* Página com conteúdo em imagem: sobra pouco depois de tirar o rodapé. */
    const escaneadas = paginasDoArquivo.filter((p) => {
      const semRodape = p.texto
        .replace(new RegExp(RE_RODAPE.source, RE_RODAPE.flags), ' ')
        .replace(/\s+/g, ' ').trim()
      return semRodape.length < 80
    }).map((p) => p.num)

    arquivos.push({ nome, bytes: buf.length, paginas: paginasDoArquivo.length, chars: totalChars, escaneadas, erro })
    for (const p of paginasDoArquivo) paginas.push({ arquivo: nome, num: p.num, texto: p.texto })
  }

  const textoTotal = paginas.map((p) => p.texto).join('\n')

  const processos = unicos(RE_PROCESSO, textoTotal)
  const siafi = unicos(RE_SIAFI, textoTotal)

  const docsSei = []
  {
    const r = new RegExp(RE_DOC_SEI.source, RE_DOC_SEI.flags)
    let m
    const vistos = new Set()
    while ((m = r.exec(textoTotal)) !== null) {
      const chave = m[1].toUpperCase() + ' ' + m[2]
      if (!vistos.has(chave)) { vistos.add(chave); docsSei.push({ tipo: m[1], numero: m[2] }) }
    }
  }
  const cnpjs = unicos(RE_CNPJ, textoTotal)

  /* Valores: duas passadas por linha — com R$ primeiro, depois números crus. */
  const valores = []
  const numerosCrus = []
  for (const pg of paginas) {
    const linhas = pg.texto.split('\n')
    for (const linha of linhas) {
      const ocupado = []
      const re = new RegExp(RE_DINHEIRO.source, RE_DINHEIRO.flags)
      let m
      while ((m = re.exec(linha)) !== null) {
        ocupado.push([m.index, m.index + m[0].length])
        valores.push({
          bruto: m[1],
          numero: paraNumero(m[1]),
          comSimbolo: true,
          pagina: pg.num,
          arquivo: pg.arquivo,
          linha: linha.trim().slice(0, 220),
        })
      }
      const re2 = new RegExp(RE_NUMERO_SEM_SIMBOLO.source, RE_NUMERO_SEM_SIMBOLO.flags)
      while ((m = re2.exec(linha)) !== null) {
        const dentro = ocupado.some(([a, b]) => m.index >= a && m.index < b)
        if (dentro) continue
        numerosCrus.push({
          bruto: m[0],
          numero: paraNumero(m[0]),
          comSimbolo: false,
          pagina: pg.num,
          arquivo: pg.arquivo,
          linha: linha.trim().slice(0, 220),
        })
      }
    }
  }

  const assinaturas = []
  for (const pg of paginas) {
    const r = new RegExp(RE_ASSINATURA.source, RE_ASSINATURA.flags)
    let m
    while ((m = r.exec(pg.texto)) !== null) {
      const contexto = pg.texto.slice(Math.max(0, m.index), m.index + 320).split('\n').slice(0, 4).join(' | ')
      assinaturas.push({ quem: m[1].trim(), pagina: pg.num, arquivo: pg.arquivo, contexto })
    }
  }

  const datas = unicos(RE_DATA, textoTotal)
    .map((d) => ({ br: d, iso: d.slice(6) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2) }))
    .sort((a, b) => a.iso.localeCompare(b.iso))

  /* Árvore de documentos, reconstruída do rodapé. */
  const mapaArvore = new Map()
  for (const pg of paginas) {
    const r = new RegExp(RE_RODAPE.source, RE_RODAPE.flags)
    let m
    let ultimo = null
    while ((m = r.exec(pg.texto)) !== null) ultimo = m
    if (!ultimo) continue
    const numero = ultimo[2]
    const tipo = ultimo[1].replace(/[(\s-]+$/, '').trim()
    if (!mapaArvore.has(numero)) mapaArvore.set(numero, { numero, tipo: '', paginas: [] })
    const d = mapaArvore.get(numero)
    d.paginas.push(pg.num)
    if (tipo.length > d.tipo.length) d.tipo = tipo
  }
  const arvore = [...mapaArvore.values()].sort((a, b) => a.paginas[0] - b.paginas[0])
  const paginasSemRodape = paginas.filter((p) => {
    const r = new RegExp(RE_RODAPE.source, RE_RODAPE.flags)
    return !r.test(p.texto)
  }).map((p) => p.num)

  const extracao = {
    geradoEm: new Date().toISOString(),
    arquivos,
    processos,
    siafi,
    documentosSei: docsSei,
    cnpjs,
    arvore,
    paginasSemRodape,
    valores,
    numerosCrus,
    assinaturas,
    datas,
  }

  return { extracao, paginas }
}

/** Extração a partir de texto já extraído (sem PDF).
 *  P0: respeita marcadores "Fim da página N" da extração no navegador;
 *  sem marcadores, marca textoSemPaginas para o motor declarar PENDENTE
 *  em vez de decidir sobre uma página sintética única. */
export async function extrairTexto (texto, nome = 'processo.txt') {
  const bruto = String(texto || '')
  const partes = bruto.split(/Fim da p[aá]gina\s+(\d+)/i)
  let paginas
  let textoSemPaginas = false
  if (partes.length > 2) {
    paginas = []
    for (let i = 1; i < partes.length; i += 2) {
      paginas.push({ arquivo: nome, num: Number(partes[i]), texto: partes[i - 1] || '' })
    }
    const resto = partes[partes.length - 1]
    if (resto && resto.trim()) paginas.push({ arquivo: nome, num: paginas.length + 1, texto: resto })
  } else {
    textoSemPaginas = true
    paginas = [{ arquivo: nome, num: 1, texto: bruto }]
  }
  const textoTotal = paginas.map((p) => p.texto).join('\n')
  const valores = []
  const numerosCrus = []
  const assinaturas = []
  for (const pg of paginas) {
    for (const linha of pg.texto.split('\n')) {
      const ocupado = []
      const re = new RegExp(RE_DINHEIRO.source, RE_DINHEIRO.flags)
      let m
      while ((m = re.exec(linha)) !== null) {
        ocupado.push([m.index, m.index + m[0].length])
        valores.push({ bruto: m[1], numero: paraNumero(m[1]), comSimbolo: true, pagina: pg.num, arquivo: nome, linha: linha.trim().slice(0, 220) })
      }
      const re2 = new RegExp(RE_NUMERO_SEM_SIMBOLO.source, RE_NUMERO_SEM_SIMBOLO.flags)
      while ((m = re2.exec(linha)) !== null) {
        if (ocupado.some(([a, b]) => m.index >= a && m.index < b)) continue
        numerosCrus.push({ bruto: m[0], numero: paraNumero(m[0]), comSimbolo: false, pagina: pg.num, arquivo: nome, linha: linha.trim().slice(0, 220) })
      }
    }
    const ra = new RegExp(RE_ASSINATURA.source, RE_ASSINATURA.flags)
    let ma
    while ((ma = ra.exec(pg.texto)) !== null) assinaturas.push({ quem: ma[1].trim(), pagina: pg.num, arquivo: nome, contexto: '' })
  }
  const mapaArvore = new Map()
  for (const pg of paginas) {
    const r = new RegExp(RE_RODAPE.source, RE_RODAPE.flags)
    let m; let ultimo = null
    while ((m = r.exec(pg.texto)) !== null) ultimo = m
    if (!ultimo) continue
    const numero = ultimo[2]
    const tipo = ultimo[1].replace(/[(\s-]+$/, '').trim()
    if (!mapaArvore.has(numero)) mapaArvore.set(numero, { numero, tipo: '', paginas: [] })
    const d = mapaArvore.get(numero)
    d.paginas.push(pg.num)
    if (tipo.length > d.tipo.length) d.tipo = tipo
  }
  return {
    extracao: {
      geradoEm: new Date().toISOString(),
      arquivos: [{ nome, bytes: textoTotal.length, paginas: paginas.length, chars: textoTotal.length, escaneadas: [], erro: null }],
      processos: unicos(RE_PROCESSO, textoTotal),
      siafi: unicos(RE_SIAFI, textoTotal),
      documentosSei: [],
      cnpjs: unicos(RE_CNPJ, textoTotal),
      arvore: [...mapaArvore.values()].sort((a, b) => a.paginas[0] - b.paginas[0]),
      paginasSemRodape: paginas.filter((pg) => !new RegExp(RE_RODAPE.source, RE_RODAPE.flags).test(pg.texto)).map((pg) => pg.num),
      valores,
      numerosCrus,
      assinaturas,
      datas: unicos(RE_DATA, textoTotal).map((d) => ({ br: d, iso: d.slice(6) + '-' + d.slice(3, 5) + '-' + d.slice(0, 2) })),
      textoSemPaginas,
    },
    paginas,
  }
}
