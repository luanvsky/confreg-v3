#!/usr/bin/env node
/**
 * =====================================================================
 *  Triagem em lote dos processos do SEI baixados
 * =====================================================================
 *  Roda o extrator em cada SEI_*.pdf de uma pasta e monta uma tabela
 *  unica, para ver de relance o que cada processo contem ANTES de
 *  gastar tempo analisando um por um.
 *
 *  Nao julga nada: so mostra o que existe no PDF. O julgamento e do
 *  analista, documento a documento.
 *
 *  Uso: node triagem.mjs <pasta> [--saida <pasta>]
 * =====================================================================
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { join, basename, resolve, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const EXTRATOR = join(AQUI, 'extrair-processo.mjs')

const args = process.argv.slice(2)
let pastaSaida = null
const pasta = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--saida')
const iSaida = args.indexOf('--saida')
if (iSaida >= 0) pastaSaida = args[iSaida + 1]
if (!pasta) { console.error('Uso: node triagem.mjs <pasta> [--saida <pasta>]'); process.exit(1) }

const raiz = resolve(pasta)
const saida = resolve(pastaSaida || join(raiz, 'triagem-sei'))
mkdirSync(saida, { recursive: true })

/** Aceita SEI_<processo>.pdf e descarta copias "(1)" e downloads incompletos. */
const todos = readdirSync(raiz).filter((f) => /\.pdf$/i.test(f) && /^SEI_/i.test(f))
const porProcesso = new Map()
for (const f of todos) {
  const chave = f.replace(/\s*\(\d+\)(?=\.pdf$)/i, '').toUpperCase()
  const atual = porProcesso.get(chave)
  const tamanho = statSync(join(raiz, f)).size
  if (!atual || tamanho > atual.tamanho) porProcesso.set(chave, { arquivo: f, tamanho })
}
const lista = [...porProcesso.values()].sort((a, b) => a.arquivo.localeCompare(b.arquivo))

console.log('')
console.log('  Triagem de processos do SEI')
console.log('  ' + todos.length + ' arquivo(s) encontrados, ' + lista.length + ' processo(s) unico(s)')
if (todos.length !== lista.length) console.log('  (' + (todos.length - lista.length) + ' copia(s) duplicada(s) descartada(s))')
console.log('')

const resultados = []

for (const item of lista) {
  const nome = item.arquivo
  const processo = (nome.match(/SEI_([\d.]+)_(\d{4})_(\d{2})/i) || [])
  const rotulo = processo.length ? processo[1] + '/' + processo[2] + '-' + processo[3] : basename(nome, '.pdf')
  const pastaDoProcesso = join(saida, rotulo.replace(/[\/\\.]/g, '-'))
  process.stdout.write('  ' + rotulo.padEnd(24) + ' ')

  try {
    execFileSync(process.execPath, [EXTRATOR, join(raiz, nome), '--saida', pastaDoProcesso], { stdio: 'ignore' })
    const j = JSON.parse(readFileSync(join(pastaDoProcesso, 'extracao.json'), 'utf8'))
    const paginas = j.arquivos.reduce((s, a) => s + a.paginas, 0)
    const chars = j.arquivos.reduce((s, a) => s + a.chars, 0)
    const semTexto = j.arquivos.reduce((s, a) => s + a.escaneadas.length, 0)
    const distintos = [...new Set(j.valores.map((v) => v.numero))].sort((a, b) => b - a)
    const crus = j.numerosCrus || []
    const distintosCrus = [...new Set(crus.map((v) => v.numero))].sort((a, b) => b - a)

    const r = {
      rotulo,
      arquivo: nome,
      mb: Math.round(item.tamanho / 1048576 * 10) / 10,
      paginas,
      chars,
      semTexto,
      valores: j.valores.length,
      distintos,
      maior: distintos[0] || 0,
      soma: distintos.reduce((s, n) => s + n, 0),
      crus: crus.length,
      distintosCrus,
      maiorCrus: distintosCrus[0] || 0,
      siafi: j.siafi,
      docsSei: j.documentosSei.length,
      assinaturas: j.assinaturas.length,
      assinantes: [...new Set(j.assinaturas.map((a) => a.quem.replace(/,\s*em$/, '').trim()))],
      cnpjs: j.cnpjs,
      pasta: pastaDoProcesso,
    }
    resultados.push(r)
    console.log(paginas + ' pág · ' + distintos.length + ' c/R$ · ' + distintosCrus.length + ' sem R$ · ' +
      j.siafi.length + ' SIAFI · ' + j.assinaturas.length + ' assin.' + (semTexto ? ' · ' + semTexto + ' SEM TEXTO' : ''))
  } catch (e) {
    resultados.push({ rotulo, arquivo: nome, erro: e.message, mb: Math.round(item.tamanho / 1048576 * 10) / 10 })
    console.log('ERRO: ' + e.message.split('\n')[0])
  }
}

// ------------------------------------------------------------- relatorio
const L = []
L.push('# Triagem dos processos do SEI')
L.push('')
L.push('> Extração automática, **sem julgamento**. Serve para decidir o que analisar primeiro.')
L.push('> Onde a coluna de valores mostra mais de um valor distinto, é ali que mora o risco de')
L.push('> pegar o número errado — a análise tem de atribuir cada valor ao seu documento.')
L.push('')
L.push('**' + resultados.filter((r) => !r.erro).length + ' processos extraídos** em ' + saida)
L.push('')
L.push('## Panorama')
L.push('')
L.push('| Processo | MB | Pág. | Valores c/ R$ | Números sem R$ | Maior valor c/ R$ | Docs SIAFI | Assin. | Pág. sem texto |')
L.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
for (const r of resultados) {
  if (r.erro) { L.push('| ' + r.rotulo + ' | ' + r.mb + ' | — | — | — | — | — | — | ERRO |'); continue }
  L.push('| ' + r.rotulo + ' | ' + r.mb + ' | ' + r.paginas + ' | ' + r.distintos.length + ' | ' +
    r.distintosCrus.length + ' | ' +
    r.maior.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) + ' | ' + r.siafi.length + ' | ' +
    r.assinaturas + ' | ' + (r.semTexto || '—') + ' |')
}
L.push('')

const comAlerta = resultados.filter((r) => !r.erro &&
  (r.semTexto > 0 || r.assinaturas === 0 || (r.distintos.length === 0 && r.distintosCrus.length === 0)))
L.push('## Pontos de atenção')
L.push('')
if (comAlerta.length === 0) {
  L.push('Nenhum processo com página sem texto, sem assinatura ou sem valor identificado.')
} else {
  for (const r of comAlerta) {
    const motivos = []
    if (r.semTexto > 0) motivos.push('**' + r.semTexto + ' página(s) digitalizada(s)** — conteúdo não extraível, exige conferência visual')
    if (r.assinaturas === 0) motivos.push('**nenhuma assinatura eletrônica detectada**')
    if (r.distintos.length === 0 && r.distintosCrus.length === 0) motivos.push('**nenhum valor identificado, nem com nem sem `R$`**')
    L.push('- **' + r.rotulo + '** — ' + motivos.join('; '))
  }
}
L.push('')
if (resultados.some((r) => !r.erro && r.distintos.length === 0 && r.distintosCrus.length > 0)) {
  L.push('> Processos sem nenhum `R$` mas com números em formato monetário são relatórios em')
  L.push('> tabela (folha SIAPE, razão contábil). O símbolo fica no cabeçalho da coluna. Esses')
  L.push('> números estão listados como **candidatos** no dossiê — não como valores a pagar.')
  L.push('')
}

L.push('## Detalhe por processo')
L.push('')
for (const r of resultados) {
  L.push('### ' + r.rotulo)
  L.push('')
  if (r.erro) { L.push('_Falha na extração: ' + r.erro + '_'); L.push(''); continue }
  L.push('- Arquivo: `' + r.arquivo + '` (' + r.mb + ' MB, ' + r.paginas + ' páginas, ' + r.chars + ' caracteres)')
  L.push('- Documentos SIAFI: ' + (r.siafi.length ? r.siafi.map((s) => '`' + s + '`').join(' · ') : '_nenhum_'))
  L.push('- Documentos SEI citados: ' + r.docsSei)
  L.push('- Valores distintos com `R$`: ' + (r.distintos.length
    ? r.distintos.map((n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })).join(' · ')
    : '_nenhum_'))
  if (r.distintosCrus.length) {
    L.push('- Números distintos sem `R$` (candidatos, ' + r.distintosCrus.length + '): ' +
      r.distintosCrus.slice(0, 12).map((n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2 })).join(' · ') +
      (r.distintosCrus.length > 12 ? ' …' : ''))
  }
  L.push('- Assinaturas: ' + r.assinaturas + (r.assinantes.length ? ' — ' + r.assinantes.join('; ') : ''))
  if (r.cnpjs.length) L.push('- CNPJ: ' + r.cnpjs.join(' · '))
  if (r.semTexto) L.push('- **Páginas sem camada de texto:** ' + r.semTexto)
  L.push('- Dossiê: `' + r.pasta.replace(/\\/g, '/') + '`')
  L.push('')
}
writeFileSync(join(saida, 'triagem.md'), L.join('\n'), 'utf8')

// CSV para planilha
const C = ['processo;arquivo;MB;paginas;valores_com_R$;numeros_sem_R$;maior_valor_com_R$;docs_siafi;assinaturas;paginas_sem_texto']
for (const r of resultados) {
  if (r.erro) { C.push([r.rotulo, r.arquivo, r.mb, '', '', '', '', '', '', 'ERRO'].join(';')); continue }
  C.push([
    r.rotulo, r.arquivo, String(r.mb).replace('.', ','), r.paginas, r.distintos.length,
    r.distintosCrus.length,
    r.maior.toFixed(2).replace('.', ','),
    r.siafi.join(' '), r.assinaturas, r.semTexto,
  ].join(';'))
}
writeFileSync(join(saida, 'triagem.csv'), C.join('\n'), 'utf8')

console.log('')
console.log('  Triagem  : ' + join(saida, 'triagem.md'))
console.log('  Planilha : ' + join(saida, 'triagem.csv'))
console.log('  Dossies  : ' + resultados.filter((r) => !r.erro).length + ' pasta(s) em ' + saida)
console.log('')
