/**
 * Função serverless (Vercel): recebe os PDFs em base64 e devolve o
 * pré-parecer de conformidade. Não escreve em disco, não spawna processo —
 * a extração e o motor rodam em memória, no mesmo processo.
 *
 * Limite do Vercel: corpo de requisição de ~4,5 MB. Portanto esta função é
 * para DOCUMENTOS INDIVIDUAIS. O processo inteiro (PDF grande) deve ser
 * analisado na versão local (`node app/servidor.mjs`).
 */
import { extrairBuffers } from '../lib/extrair.mjs'
import { montarParecer } from '../app/motor.mjs'

const LIMITE_BYTES = 4 * 1024 * 1024

function json (res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(obj))
}

export default async function handler (req, res) {
  if (req.method !== 'POST') {
    return json(res, 405, { ok: false, erro: 'Use POST.' })
  }

  try {
    const partes = []
    let total = 0
    for await (const c of req) {
      total += c.length
      if (total > LIMITE_BYTES) {
        return json(res, 413, {
          ok: false,
          erro: 'Envio acima de 4 MB. No Vercel o limite por requisição é ~4,5 MB. ' +
            'Envie documentos individuais, ou analise o processo inteiro na versão local.',
        })
      }
      partes.push(c)
    }

    const dados = JSON.parse(Buffer.concat(partes).toString('utf8'))
    const arquivos = (Array.isArray(dados.arquivos) ? dados.arquivos : [])
      .map((a) => ({ nome: String(a.nome || 'documento.pdf'), buffer: Buffer.from(a.base64 || '', 'base64') }))
      .filter((a) => a.buffer.length > 0)

    if (!arquivos.length) return json(res, 400, { ok: false, erro: 'Nenhum documento enviado.' })

    const { extracao, paginas } = await extrairBuffers(arquivos)
    const parecer = montarParecer(extracao, paginas)

    return json(res, 200, { ok: true, parecer })
  } catch (e) {
    return json(res, 500, { ok: false, erro: e.message || 'Falha na análise.' })
  }
}
