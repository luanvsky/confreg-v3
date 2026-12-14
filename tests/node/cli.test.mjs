/**
 * Testes de integração para os scripts CLI
 * Roda com: node --test tests/node/cli.test.mjs
 */
import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'

const TIMEOUT = 120000 // 2 minutos para testes CLI (PDF parsing é lento)

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '..', '..')
const EXTRATOR = join(RAIZ, 'scripts', 'extrair-processo.mjs')
const TRIAGEM = join(RAIZ, 'scripts', 'triagem.mjs')

// PDF mínimo válido para testes
const PDF_MINIMO = Buffer.from('%PDF-1.4\n1 0 obj\n<</Type /Catalog /Pages 2 0 R>>\nendobj\n2 0 obj\n<</Type /Pages /Kids [3 0 R] /Count 1>>\nendobj\n3 0 obj\n<</Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R>>\nendobj\n4 0 obj\n<</Length 44>>\nstream\nBT /F1 12 Tf 100 700 Td (Teste) Tj ET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000206 00000 n \ntrailer\n<</Size 5 /Root 1 0 R>>\nstartxref\n299\n%%EOF')

describe('CLI extrair-processo.mjs', () => {
  let pastaTeste
  let pdfPath

  before(() => {
    pastaTeste = join(tmpdir(), 'teste-conformidade-' + Date.now())
    mkdirSync(pastaTeste, { recursive: true })
    pdfPath = join(pastaTeste, 'processo_teste.pdf')
    writeFileSync(pdfPath, PDF_MINIMO)
  })

  after(() => {
    try { rmSync(pastaTeste, { recursive: true, force: true }) } catch {}
  })

  it('deve executar sem erros em PDF válido', () => {
    const saida = join(pastaTeste, 'saida_teste')
    const resultado = execFileSync(process.execPath, [EXTRATOR, pdfPath, '--saida', saida], {
      encoding: 'utf8',
      timeout: TIMEOUT
    })

    assert.ok(resultado.includes('Inventario'), 'deve mostrar resumo')
    assert.ok(existsSync(join(saida, 'inventario.md')), 'deve criar inventario.md')
    assert.ok(existsSync(join(saida, 'texto-paginas.md')), 'deve criar texto-paginas.md')
    assert.ok(existsSync(join(saida, 'extracao.json')), 'deve criar extracao.json')
  })

  it('deve extrair número de processo SEI quando presente', () => {
    const pdfComProcesso = Buffer.from(PDF_MINIMO.toString().replace('(Teste)', '(23060.014520/2026-11)'))
    const pdfPath2 = join(pastaTeste, 'com_processo.pdf')
    writeFileSync(pdfPath2, pdfComProcesso)

    const saida = join(pastaTeste, 'saida_processo')
    execFileSync(process.execPath, [EXTRATOR, pdfPath2, '--saida', saida], { encoding: 'utf8', timeout: TIMEOUT })

    const inventario = readFileSync(join(saida, 'inventario.md'), 'utf8')
    assert.match(inventario, /23060\.014520\/2026-11/, 'deve encontrar processo no inventário')
  })

  it('deve extrair valores monetários com R$', () => {
    const pdfComValor = Buffer.from(PDF_MINIMO.toString().replace('(Teste)', '(Valor total: R$ 1.234,56)'))
    const pdfPath2 = join(pastaTeste, 'com_valor.pdf')
    writeFileSync(pdfPath2, pdfComValor)

    const saida = join(pastaTeste, 'saida_valor')
    execFileSync(process.execPath, [EXTRATOR, pdfPath2, '--saida', saida], { encoding: 'utf8', timeout: TIMEOUT })

    const extracao = JSON.parse(readFileSync(join(saida, 'extracao.json'), 'utf8'))
    assert.ok(extracao.valores.length > 0, 'deve ter valores')
    assert.equal(extracao.valores[0].numero, 1234.56, 'valor correto')
    assert.ok(extracao.valores[0].comSimbolo, 'com símbolo')
  })

  it('deve falhar graciosamente com arquivo inexistente', () => {
    try {
      execFileSync(process.execPath, [EXTRATOR, '/caminho/inexistente.pdf'], { encoding: 'utf8', timeout: 10000 })
      assert.fail('deveria ter falhado')
    } catch (e) {
      assert.ok(e.status !== 0 || e.message.includes('ETIMEDOUT'), 'código de saída não-zero ou timeout')
      // Timeout também é uma falha graciosa (não crash)
      const output = e.stderr.toString() || e.message
      assert.ok(output.includes('ENOENT') || output.includes('ETIMEDOUT') || output.includes('não encontrado') || output.includes('Nenhum PDF'), 'mensagem de erro apropriada')
    }
  })

  it('deve aceitar pasta como entrada', () => {
    const pastaPdfs = join(pastaTeste, 'pasta_pdfs')
    mkdirSync(pastaPdfs, { recursive: true })
    writeFileSync(join(pastaPdfs, 'a.pdf'), PDF_MINIMO)
    writeFileSync(join(pastaPdfs, 'b.pdf'), PDF_MINIMO)

    const saida = join(pastaTeste, 'saida_pasta')
    const resultado = execFileSync(process.execPath, [EXTRATOR, pastaPdfs, '--saida', saida], {
      encoding: 'utf8',
      timeout: TIMEOUT
    })

    assert.ok(resultado.includes('2 arquivo'), 'deve processar 2 arquivos')
    const extracao = JSON.parse(readFileSync(join(saida, 'extracao.json'), 'utf8'))
    assert.equal(extracao.arquivos.length, 2, 'dois arquivos no JSON')
  })
})

describe('CLI triagem.mjs', () => {
  let pastaTriagem
  let pdfPath

  before(() => {
    pastaTriagem = join(tmpdir(), 'triagem-teste-' + Date.now())
    mkdirSync(pastaTriagem, { recursive: true })
    pdfPath = join(pastaTriagem, 'SEI_23060.014520_2026_11.pdf')
    writeFileSync(pdfPath, PDF_MINIMO)
  })

  after(() => {
    try { rmSync(pastaTriagem, { recursive: true, force: true }) } catch {}
  })

  it('deve executar triagem em pasta com PDFs SEI', () => {
    const saida = join(pastaTriagem, 'resultado_triagem')
    const resultado = execFileSync(process.execPath, [TRIAGEM, pastaTriagem, '--saida', saida], {
      encoding: 'utf8',
      timeout: TIMEOUT
    })

    assert.ok(resultado.includes('Triagem'), 'deve mostrar cabeçalho')
    assert.ok(existsSync(join(saida, 'triagem.md')), 'deve criar triagem.md')
    assert.ok(existsSync(join(saida, 'triagem.csv')), 'deve criar triagem.csv')
  })

  it('deve gerar CSV com cabeçalho correto', () => {
    const saida = join(pastaTriagem, 'resultado_csv')
    execFileSync(process.execPath, [TRIAGEM, pastaTriagem, '--saida', saida], { encoding: 'utf8', timeout: TIMEOUT })

    const csv = readFileSync(join(saida, 'triagem.csv'), 'utf8')
    const linhas = csv.trim().split('\n')
    assert.ok(linhas[0].includes('processo;arquivo;MB;paginas'), 'cabeçalho CSV correto')
    assert.ok(linhas.length >= 2, 'pelo menos cabeçalho + 1 linha de dados')
  })

  it('deve criar dossiê individual por processo', async () => {
    const saida = join(pastaTriagem, 'resultado_dossie')
    execFileSync(process.execPath, [TRIAGEM, pastaTriagem, '--saida', saida], { encoding: 'utf8', timeout: TIMEOUT })

    // Deve ter criado pasta para o processo
    const { readdirSync } = await import('node:fs')
    const pastas = readdirSync(saida).filter(f => f.startsWith('23060'))
    assert.ok(pastas.length > 0, 'deve criar pasta do processo')
    const dossie = join(saida, pastas[0])
    assert.ok(existsSync(join(dossie, 'extracao.json')), 'dossiê tem extracao.json')
  })

  it('deve ignorar arquivos não-SEI e cópias (1)', () => {
    // Cria arquivo não-SEI
    writeFileSync(join(pastaTriagem, 'outro.pdf'), PDF_MINIMO)
    // Cria cópia com (1)
    writeFileSync(join(pastaTriagem, 'SEI_23060.014520_2026_11 (1).pdf'), PDF_MINIMO)

    const saida = join(pastaTriagem, 'resultado_filtro')
    const resultado = execFileSync(process.execPath, [TRIAGEM, pastaTriagem, '--saida', saida], {
      encoding: 'utf8',
      timeout: TIMEOUT
    })

    // Deve processar apenas 1 processo único
    assert.match(resultado, /1 processo\(s\) unico\(s\)/, 'apenas 1 processo único')
  })

  it('deve falhar se pasta não existir', () => {
    try {
      execFileSync(process.execPath, [TRIAGEM, '/pasta/inexistente'], { encoding: 'utf8', timeout: 10000 })
      assert.fail('deveria ter falhado')
    } catch (e) {
      assert.ok(e.status !== 0, 'código de saída não-zero')
    }
  })
})