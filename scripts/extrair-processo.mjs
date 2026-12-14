#!/usr/bin/env node
/**
 * =====================================================================
 *  Extrator de processo do SEI para analise de conformidade
 *  (Macrofuncao SIAFI 020314)
 * =====================================================================
 *
 *  POR QUE ESTA FERRAMENTA EXISTE
 *  O erro fatal de uma analise automatica e "adivinhar" o valor. O motor
 *  do app web, quando nao tem chave de IA, faz literalmente:
 *      valorBruto = maior numero monetario encontrado no texto
 *  o que numa arvore de processo pega o maior numero de QUALQUER documento
 *  (valor de contrato, licitacao, salario, ano) e nao o valor do documento
 *  habil. Aqui nada e adivinhado: cada valor e extraido COM a pagina e a
 *  linha onde aparece, para ser atribuido ao documento correto.
 *
 *  O que este script NAO faz: julgar. Ele nao diz se ha restricao. Ele
 *  monta o dossie fiel (texto por pagina + inventario com procedencia) e
 *  deixa o julgamento para o analista.
 *
 *  Uso:
 *      node extrair-processo.mjs <arquivo-ou-pasta> [...] [--saida <pasta>]
 *
 *  Saida (na pasta indicada, ou ao lado do primeiro PDF):
 *      inventario.md   - processo, documentos, valores com procedencia, assinaturas
 *      texto-paginas.md- texto integral, pagina a pagina, com numero de pagina
 *      extracao.json   - os mesmos dados em JSON, para uso programatico
 * =====================================================================
 */
import { PDFParse } from 'pdf-parse'
import { readFileSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs'
import { join, dirname, basename, extname, resolve } from 'node:path'

// ------------------------------------------------------------- padroes
/** Numero de processo SEI (ex.: 23060.014520/2026-11). */
const RE_PROCESSO   = /\b\d{5}\.\d{5,7}\/\d{4}-\d{2}\b/g
/**
 * Rodape com que o SEI fecha CADA pagina:
 *   "Despacho 1074963 SEI 23464.000363/2026-31 / pg. 4"
 *   "Nota de empenho (1074961) SEI 23464.000363/2026-31 / pg. 2"
 * Serve para duas coisas: reconstruir a arvore de documentos e descobrir
 * quais paginas tem o CONTEUDO em imagem (sobra so o rodape).
 */
const RE_RODAPE     = /([^\n]{0,100}?)\s*\(?(\d{6,9})\)?\s+SEI\s+[0-9]{5}\.[0-9/.-]+\s*\/\s*pg\.\s*(\d+)/g
/** Documento SIAFI (ex.: 2026NE000184, 2026NS007619, 2026OB003618). */
const RE_SIAFI      = /\b20[0-9]{2}(?:NE|NS|NL|NP|OB|RO|NC|RP|DF|GP|LF)\d{6}\b/gi
/** Documento do SEI citado com numero (ex.: "Despacho 1035940"). */
const RE_DOC_SEI    = /\b(Despacho|Planilha|Parecer|Termo|Portaria|Nota|Memorando|Oficio|Of[ií]cio|Anexo|Documento|Comprovante|Recibo|Escritura[cç][aã]o|Lista de Compra|Extrato|Contrato|Edital|Proposta|Atesto|Liquida[cç][aã]o|Empenho|Autoriza[cç][aã]o)\s*(?:SEI\s*)?(?:n[ºo°.]?\s*)?(\d{5,9})\b/gi
/** Valor monetario com simbolo explicito (ex.: R$ 1.234,56). */
const RE_DINHEIRO   = /R\$\s*([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})/g
/**
 * Numero com decimais SEM o simbolo. Necessario porque processos trazem
 * relatorios em tabela (folha SIAPE, razao contabil) onde o "R$" fica no
 * cabecalho da coluna e o valor vem cru: "28.425.015,84".
 * Sem este padrao, um processo de 629 paginas foi classificado com ZERO
 * valores - o que seria uma analise silenciosamente vazia.
 */
const RE_NUMERO_SEM_SIMBOLO = /\b[0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2}\b/g
/** CNPJ. */
const RE_CNPJ       = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g
/** Assinatura eletronica do SEI. */
const RE_ASSINATURA = /Assinado\s+eletronicamente\s+por[:\s]+([^\n]{3,80})/gi
/** Data dd/mm/aaaa. */
const RE_DATA       = /\b\d{2}\/\d{2}\/\d{4}\b/g

function unicos(re, texto, grupo = 0) {
  const achados = new Map()
  const r = new RegExp(re.source, re.flags)
  let m
  while ((m = r.exec(texto)) !== null) {
    const v = (m[grupo] || m[0]).trim()
    if (v) achados.set(v.toUpperCase(), v)
  }
  return [...achados.values()]
}

function paraNumero(br) {
  return Number(String(br).replace(/\./g, '').replace(',', '.'))
}

/** Junta PDFs recebidos como arquivos ou dentro de pastas. */
function listarPdfs(entradas) {
  const pdfs = []
  for (const e of entradas) {
    const p = resolve(e)
    const st = statSync(p)
    if (st.isDirectory()) {
      for (const f of readdirSync(p)) if (extname(f).toLowerCase() === '.pdf') pdfs.push(join(p, f))
    } else if (extname(p).toLowerCase() === '.pdf') {
      pdfs.push(p)
    }
  }
  return pdfs.sort()
}

// ------------------------------------------------------------------ main
const args = process.argv.slice(2)
let pastaSaida = null
const entradas = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--saida' || args[i] === '-o') { pastaSaida = args[++i] }
  else entradas.push(args[i])
}

if (entradas.length === 0) {
  console.error('Uso: node extrair-processo.mjs <arquivo.pdf | pasta> [...] [--saida <pasta>]')
  process.exit(1)
}

const pdfs = listarPdfs(entradas)
if (pdfs.length === 0) {
  console.error('Nenhum PDF encontrado nas entradas informadas.')
  process.exit(1)
}

const saida = pastaSaida ? resolve(pastaSaida) : join(dirname(pdfs[0]), 'analise-sei')
mkdirSync(saida, { recursive: true })

console.log('')
console.log('  Extrator de processo SEI - conformidade (SIAFI 020314)')
console.log('  ' + pdfs.length + ' arquivo(s) de entrada')
console.log('')

const arquivos = []
/** Todas as paginas de todos os arquivos, na ordem. */
const paginas = []

for (const pdf of pdfs) {
  const nome = basename(pdf)
  const buf = readFileSync(pdf)
  let paginasDoArquivo = []
  let erro = null
  try {
    const parser = new PDFParse({ data: buf })
    const r = await parser.getText()
    paginasDoArquivo = (r.pages || []).map((pg) => ({
      num: pg.num,
      texto: (pg.text || '').replace(/\r/g, ''),
    }))
  } catch (e) {
    erro = e.message
  }
  const totalChars = paginasDoArquivo.reduce((s, p) => s + p.texto.length, 0)
  /* Pagina com conteudo em imagem: sobra pouca coisa depois de tirar o rodape.
     O rodape sozinho tem ~60 caracteres, entao um limite cru de 40 nao pega -
     e a Nota de Empenho inteira passaria por "pagina com texto". */
  const escaneadas = paginasDoArquivo.filter((p) => {
    const semRodape = p.texto
      .replace(new RegExp(RE_RODAPE.source, RE_RODAPE.flags), ' ')
      .replace(/\s+/g, ' ').trim()
    return semRodape.length < 80
  }).map((p) => p.num)

  arquivos.push({ nome, bytes: buf.length, paginas: paginasDoArquivo.length, chars: totalChars, escaneadas, erro })
  for (const p of paginasDoArquivo) paginas.push({ arquivo: nome, num: p.num, texto: p.texto })

  const status = erro ? 'ERRO: ' + erro
    : paginasDoArquivo.length + ' pág., ' + totalChars + ' chars' +
      (escaneadas.length ? '  ATENCAO: ' + escaneadas.length + ' pág. sem camada de texto' : '')
  console.log('  ' + nome.padEnd(44).slice(0, 44) + ' ' + status)
}

const textoTotal = paginas.map((p) => p.texto).join('\n')

// ------------------------------------------------------------ inventario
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

/* Cada valor monetario guarda a pagina e a linha onde aparece. Sem isso nao
   ha como atribuir o valor ao documento certo - que e o erro do app.
   Coletamos em duas passadas por linha: primeiro os que tem "R$", depois os
   numeros crus que NAO estejam dentro de um trecho ja capturado. */
const valores = []
const numerosCrus = []
for (const pg of paginas) {
  const linhas = pg.texto.split('\n')
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i]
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

/* Assinaturas: o SEI as emite em bloco no fim do documento, junto com a data
   e o cargo. Guardar a pagina permite casar assinatura com documento. */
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

/* ------------------------------------------------------------------------
   Arvore de documentos.
   O SEI fecha toda pagina com um rodape do tipo:
       "Despacho 1074963 SEI 23464.000363/2026-31 / pg. 4"
       "Nota de empenho (1074961) SEI 23464.000363/2026-31 / pg. 2"
   Reconstruir isso devolve o MAPA do processo - a mesma arvore que o SEI
   mostra. E o que permite analisar um processo de 989 paginas: em vez de
   ler tudo, vai-se direto aos documentos que interessam.
   ------------------------------------------------------------------------ */
/* RE_RODAPE e definido no topo, junto dos outros padroes, porque tambem e
   usado para detectar paginas com conteudo em imagem. */
const mapaArvore = new Map()
for (const pg of paginas) {
  const r = new RegExp(RE_RODAPE.source, RE_RODAPE.flags)
  let m
  let ultimo = null
  while ((m = r.exec(pg.texto)) !== null) ultimo = m   // o rodape e o ultimo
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

// -------------------------------------------------------------- relatorio
const L = []
L.push('# Dossiê de extração — processo SEI')
L.push('')
L.push('> Extração **literal** do PDF. Nenhum valor foi inferido, somado ou escolhido.')
L.push('> Cada valor abaixo traz a página e a linha de onde saiu, para atribuição ao documento correto.')
L.push('')
L.push('## Arquivos de entrada')
L.push('')
L.push('| Arquivo | Bytes | Páginas | Caracteres | Páginas sem texto |')
L.push('| --- | ---: | ---: | ---: | --- |')
for (const a of arquivos) {
  L.push('| ' + a.nome + ' | ' + a.bytes + ' | ' + a.paginas + ' | ' + a.chars + ' | ' +
    (a.erro ? 'ERRO: ' + a.erro : (a.escaneadas.length ? a.escaneadas.join(', ') : '—')) + ' |')
}
L.push('')

const escaneadasTotal = arquivos.reduce((s, a) => s + a.escaneadas.length, 0)
if (escaneadasTotal > 0) {
  L.push('> **ATENÇÃO — ' + escaneadasTotal + ' página(s) sem camada de texto.**')
  L.push('> Essas páginas são imagem (documento digitalizado) e o texto não pode ser')
  L.push('> extraído. Elas precisam ser conferidas visualmente: o conteúdo delas NÃO')
  L.push('> entra em nenhuma tabela abaixo, e afirmar qualquer coisa sobre esses')
  L.push('> documentos a partir desta extração seria adivinhação.')
  L.push('')
}

L.push('## Identificadores encontrados')
L.push('')
L.push('**Nº de processo SEI:** ' + (processos.length ? processos.join(' · ') : '_nenhum encontrado_'))
L.push('')
L.push('**Documentos SIAFI (NE / NS / OB / NP / …):**')
L.push('')
if (siafi.length) for (const s of siafi) L.push('- `' + s + '`')
else L.push('_nenhum encontrado_')
L.push('')
L.push('**Documentos do SEI citados com número:**')
L.push('')
if (docsSei.length) for (const d of docsSei) L.push('- ' + d.tipo + ' **' + d.numero + '**')
else L.push('_nenhum encontrado_')
L.push('')
L.push('**CNPJ:** ' + (cnpjs.length ? cnpjs.join(' · ') : '_nenhum_'))
L.push('')
L.push('**Datas no processo:** ' + datas.length + ' ocorrência(s)')
if (datas.length) {
  const unicas = [...new Set(datas.map((d) => d.br))]
  L.push('')
  L.push('`' + unicas.join('` · `') + '`')
}
L.push('')

L.push('## Árvore de documentos (reconstruída do rodapé do SEI)')
L.push('')
if (arvore.length === 0) {
  L.push('_Não foi possível reconstruir a árvore: nenhuma página traz o rodapé padrão do SEI')
  L.push('(`<documento> <nº> SEI <processo> / pg. N`). Processo provavelmente digitalizado._')
} else {
  L.push('**' + arvore.length + ' documento(s)** na ordem em que aparecem no PDF:')
  L.push('')
  L.push('| # | Documento | Nº SEI | Páginas |')
  L.push('| ---: | --- | ---: | --- |')
  arvore.forEach((d, i) => {
    const faixa = d.paginas.length === 1 ? String(d.paginas[0])
      : d.paginas[0] + '–' + d.paginas[d.paginas.length - 1]
    L.push('| ' + (i + 1) + ' | ' + (d.tipo || '_(sem tipo no rodapé)_') + ' | ' + d.numero + ' | ' + faixa + ' |')
  })
  L.push('')
  if (paginasSemRodape.length) {
    L.push('_Páginas sem rodapé reconhecível: ' + paginasSemRodape.join(', ') + '_')
    L.push('')
  }
  const tipos = new Map()
  for (const d of arvore) tipos.set(d.tipo || '(sem tipo)', (tipos.get(d.tipo || '(sem tipo)') || 0) + 1)
  L.push('**Por tipo:** ' + [...tipos.entries()].sort((a, b) => b[1] - a[1])
    .map(([t, n]) => t + ' (' + n + ')').join(' · '))
  L.push('')
  L.push('> Esta é a árvore do processo. A análise de conformidade parte dela, documento a')
  L.push('> documento — não do texto corrido.')
  L.push('')
}

L.push('## Valores monetários — com procedência')
L.push('')
L.push('Todos os ' + valores.length + ' valores com `R$` explícito, na ordem em que aparecem.')
L.push('')
if (valores.length) {
  L.push('| # | Valor (R$) | Pág. | Linha onde aparece |')
  L.push('| ---: | ---: | ---: | --- |')
  valores.forEach((v, i) => {
    L.push('| ' + (i + 1) + ' | ' + v.numero.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) +
      ' | ' + v.pagina + ' | ' + v.linha.replace(/\|/g, '\\|') + ' |')
  })
  const distintos = [...new Set(valores.map((v) => v.numero))].sort((a, b) => b - a)
  L.push('')
  L.push('**Valores distintos, do maior para o menor** (para você localizar qual é o documento hábil):')
  L.push('')
  L.push('`' + distintos.slice(0, 25).map((n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })).join('` · `') + '`')
  if (distintos.length > 25) {
    L.push('')
    L.push('_… e mais ' + (distintos.length - 25) + ' valores distintos._')
  }
  L.push('')
  L.push('> O maior valor acima **não é** necessariamente o valor do documento hábil.')
  L.push('> É exatamente esse salto que a análise precisa dar — e que a extração não dá por você.')
} else {
  L.push('_Nenhum valor com `R$` explícito._')
}
L.push('')

/* Numeros crus: relatorios em tabela (folha SIAPE, razao contabil) trazem o
   valor sem o simbolo, com o "R$" apenas no cabecalho da coluna. Sem esta
   secao, um processo inteiro passaria por "sem valores". */
const distintosCrus = [...new Set(numerosCrus.map((v) => v.numero))].sort((a, b) => b - a)
L.push('## Números com decimais, sem o símbolo R$')
L.push('')
if (numerosCrus.length === 0) {
  L.push('_Nenhum. Todos os valores deste processo vêm com `R$`._')
} else {
  L.push('Foram encontrados **' + numerosCrus.length + '** números no formato monetário')
  L.push('(`1.234,56`) **sem** o símbolo `R$` — típico de relatórios em tabela, onde o')
  L.push('símbolo fica só no cabeçalho da coluna.')
  L.push('')
  L.push('> **Isto não é uma lista de valores a pagar.** São candidatos: podem incluir')
  L.push('> totais de folha, códigos de rubrica, quantitativos e subtotais. Cabe à análise')
  L.push('> dizer qual deles é o valor do documento hábil. A lista completa, com página e')
  L.push('> linha de cada um, está em `extracao.json`.')
  L.push('')
  L.push('**Distintos, do maior para o menor** (' + distintosCrus.length + ' no total):')
  L.push('')
  L.push('`' + distintosCrus.slice(0, 40).map((n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })).join('` · `') + '`')
  if (distintosCrus.length > 40) {
    L.push('')
    L.push('_… e mais ' + (distintosCrus.length - 40) + ' distintos._')
  }
}
L.push('')

L.push('## Assinaturas eletrônicas')
L.push('')
if (assinaturas.length) {
  L.push('| Pág. | Assinado eletronicamente por | Contexto |')
  L.push('| ---: | --- | --- |')
  for (const a of assinaturas) L.push('| ' + a.pagina + ' | ' + a.quem + ' | ' + a.contexto.replace(/\|/g, '\\|').slice(0, 180) + ' |')
} else {
  L.push('_Nenhuma ocorrência de "Assinado eletronicamente por". Confirme visualmente:_')
  L.push('_processo sem assinatura é uma das hipóteses de restrição._')
}
L.push('')

writeFileSync(join(saida, 'inventario.md'), L.join('\n'), 'utf8')

const T = ['# Texto integral, página a página', '']
for (const a of arquivos) {
  T.push('## ' + a.nome)
  T.push('')
  if (a.erro) { T.push('_Falha ao ler: ' + a.erro + '_'); T.push(''); continue }
  for (const pg of paginas.filter((p) => p.arquivo === a.nome)) {
    T.push('### ' + a.nome + ' — página ' + pg.num)
    T.push('')
    T.push(pg.texto.trim() || '_(página sem camada de texto — provavelmente digitalizada)_')
    T.push('')
  }
}
writeFileSync(join(saida, 'texto-paginas.md'), T.join('\n'), 'utf8')

writeFileSync(join(saida, 'extracao.json'), JSON.stringify({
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
}, null, 2), 'utf8')

console.log('')
console.log('  Inventario : ' + valores.length + ' valores com R$, ' + numerosCrus.length +
  ' numeros sem R$, ' + siafi.length + ' docs SIAFI, ' + docsSei.length + ' docs SEI, ' +
  assinaturas.length + ' assinaturas')
if (escaneadasTotal) console.log('  ATENCAO    : ' + escaneadasTotal + ' pagina(s) sem texto (digitalizadas)')
console.log('')
console.log('  Saida em: ' + saida)
console.log('    inventario.md')
console.log('    texto-paginas.md')
console.log('    extracao.json')
console.log('')
