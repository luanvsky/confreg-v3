// Extração de texto do PDF no navegador (pdf.js).
// Motivo: a Vercel limita o corpo da requisição a ~4,5 MB; enviar o PDF em
// base64 estoura esse limite em processos grandes. O texto extraído é ordens
// de magnitude menor e é o que o motor determinístico e a IA consomem.
export async function extrairTextoPdf(file: File): Promise<{ texto: string; paginas: number }> {
  const pdfjs = await import('pdfjs-dist');
  // @ts-ignore - worker empacotado pelo Vite via ?url
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const partes: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let linha = '';
    let ultimoY: number | null = null;
    for (const item of content.items as any[]) {
      if (!('str' in item)) continue;
      const y = item.transform?.[5];
      if (ultimoY !== null && y !== undefined && Math.abs(y - ultimoY) > 2) {
        partes.push(linha);
        linha = '';
      }
      linha += item.str + ' ';
      if (y !== undefined) ultimoY = y;
    }
    if (linha.trim()) partes.push(linha);
    partes.push(`\n--- Fim da página ${i} de ${doc.numPages} ---\n`);
  }
  return { texto: partes.join('\n'), paginas: doc.numPages };
}
