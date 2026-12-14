#!/usr/bin/env node
/**
 * =====================================================================
 *  Conformidade SEI - servidor local
 * =====================================================================
 *  App simples: você joga os documentos do processo (um a um ou o PDF
 *  inteiro exportado do SEI) e ele devolve o pré-parecer de conformidade
 *  seguindo o Manual da Conformidade do IFS e a Macrofunção SIAFI 020314.
 *
 *  Uso:   node servidor.mjs
 *  Env:   CONFORMIDADE_PORTA (padrão 8100)
 *
 *  Dependências: pdf-parse (extração). PyMuPDF (opcional, para renderizar
 *  páginas que vieram como imagem).
 * =====================================================================
 */
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'

import { montarParecer } from './motor.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = dirname(AQUI)                      // D:\conformidade-sei
const EXTRATOR = join(RAIZ, 'extrair-processo.mjs')
const UI = join(AQUI, 'ui.html')
const PORTA = Number(process.env.CONFORMIDADE_PORT || 8100)
const PYTHON = process.env.CONFORMIDADE_PYTHON || 'D:\\confreg-dw-v.0\\.venv\\Scripts\\python.exe'

/** Limite generoso: processos exportados chegam a dezenas de MB. */
const LIMITE_BYTES = 200 * 1024 * 1024

function json (res, code, obj) {
  const corpo = JSON.stringify(obj)
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(corpo)
}

async function corpo (req) {
  const partes = []
  let total = 0
  for await (const c of req) {
    total += c.length
    if (total > LIMITE_BYTES) throw new Error('Envio acima de ' + Math.round(LIMITE_BYTES / 1048576) + ' MB')
    partes.push(c)
  }
  return Buffer.concat(partes).toString('utf8')
}

/** Extrai um lote de PDFs usando o extrator já validado. */
function extrair(arquivos, pasta) {
  const caminhos = []
  for (const a of arquivos) {
    // Só o nome base: o nome vem do navegador e não pode escapar da pasta.
    const seguro = basename(String(a.nome || 'documento.pdf')).replace(/[^\w.\- ]+/g, '_')
    const destino = join(pasta, seguro)
    writeFileSync(destino, Buffer.from(a.base64, 'base64'))
    caminhos.push(destino)
  }
  const saida = join(pasta, 'extraido')
  mkdirSync(saida, { recursive: true })

  execFileSync(process.execPath, [EXTRATOR, ...caminhos, '--saida', saida], {
    stdio: 'pipe',
    timeout: 15 * 60 * 1000,
  })

  return {
    extracao: JSON.parse(readFileSync(join(saida, 'extracao.json'), 'utf8')),
    paginas: lerPaginas(readFileSync(join(saida, 'texto-paginas.md'), 'utf8')),
    dir: saida,
  }
}

/**
 * O dossiê traz o texto em `### <arquivo> — página N`. O motor precisa do
 * texto por página para dizer o PAPEL de cada despacho (solicita? autoriza?)
 * e para conferir assinatura documento a documento.
 */
function lerPaginas (markdown) {
  const paginas = []
  const blocos = markdown.split(/\n### /)
  for (const b of blocos) {
    const m = b.match(/^(.*?) — página (\d+)\s*\n([\s\S]*)$/)
    if (!m) continue
    paginas.push({ arquivo: m[1].trim(), num: Number(m[2]), texto: m[3].trim() })
  }
  return paginas
}

/** Renderiza uma página de um dos PDFs enviados (para documentos em imagem). */
function renderizarPagina(pasta, arquivo, pagina) {
  const seguro = basename(String(arquivo)).replace(/[^\w.\- ]+/g, '_')
  const pdf = join(pasta, seguro)
  if (!existsSync(pdf)) throw new Error('arquivo não encontrado na sessão')
  if (!existsSync(PYTHON)) throw new Error('PyMuPDF indisponível (python não encontrado em ' + PYTHON + ')')

  const script = join(pasta, '_render.py')
  writeFileSync(script, [
    'import pymupdf, sys',
    'doc = pymupdf.open(sys.argv[1])',
    'n = int(sys.argv[2])',
    'if n < 1 or n > doc.page_count: sys.exit(2)',
    'pix = doc[n-1].get_pixmap(dpi=150)',
    'sys.stdout.buffer.write(pix.tobytes("png"))',
  ].join('\n'), 'utf8')

  return execFileSync(PYTHON, [script, pdf, String(pagina)], { maxBuffer: 64 * 1024 * 1024 })
}

/** Guarda o diretório de trabalho de cada análise, para o /api/pagina achar os PDFs. */
const sessoes = new Map()

const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  const rota = req.method + ' ' + url.pathname

  try {
    if (rota === 'GET /') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      return res.end(readFileSync(UI, 'utf8'))
    }
    if (rota === 'GET /api/health') {
      return json(res, 200, { ok: true, extrator: existsSync(EXTRATOR), python: existsSync(PYTHON) })
    }

    if (rota === 'POST /api/analisar') {
      const dados = JSON.parse(await corpo(req))
      const arquivos = Array.isArray(dados.arquivos) ? dados.arquivos : []
      if (!arquivos.length) return json(res, 400, { ok: false, erro: 'Nenhum documento enviado.' })

      const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
      const pasta = join(tmpdir(), 'conformidade-' + id)
      mkdirSync(pasta, { recursive: true })
      sessoes.set(id, pasta)

      try {
        console.log('[' + id + '] ' + arquivos.length + ' documento(s)')
        const { extracao, paginas } = extrair(arquivos, pasta)
        const parecer = montarParecer(extracao, paginas)
        // O texto integral fica no disco; a interface pede só o que exibir.
        writeFileSync(join(pasta, 'parecer.json'), JSON.stringify(parecer, null, 2), 'utf8')
        return json(res, 200, { ok: true, id, parecer })
      } catch (e) {
        return json(res, 500, { ok: false, erro: e.message })
      }
    }

    if (rota === 'GET /api/pagina') {
      const id = url.searchParams.get('id')
      const pasta = sessoes.get(id)
      if (!pasta) return json(res, 404, { ok: false, erro: 'sessão expirada — analise novamente' })
      const png = renderizarPagina(pasta, url.searchParams.get('arquivo'), url.searchParams.get('pagina'))
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' })
      return res.end(png)
    }

    if (rota === 'POST /api/limpar') {
      const { id } = JSON.parse(await corpo(req))
      const pasta = sessoes.get(id)
      if (pasta) { try { rmSync(pasta, { recursive: true, force: true }) } catch {} ; sessoes.delete(id) }
      return json(res, 200, { ok: true })
    }

    json(res, 404, { ok: false, erro: 'rota desconhecida: ' + rota })
  } catch (e) {
    console.error('[' + rota + '] ' + e.message)
    json(res, 500, { ok: false, erro: e.message })
  }
})

servidor.listen(PORTA, '127.0.0.1', () => {
  console.log('')
  console.log('  Conformidade SEI:  http://127.0.0.1:' + PORTA)
  console.log('  Extrator : ' + (existsSync(EXTRATOR) ? 'ok' : 'AUSENTE'))
  console.log('  PyMuPDF  : ' + (existsSync(PYTHON) ? 'ok (páginas em imagem renderizáveis)' : 'indisponível'))
  console.log('')
})
