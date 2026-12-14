# Conformidade SEI — pré-análise de processos

Análise assistida da conformidade de registro de gestão, seguindo o **Manual da Conformidade do IFS**, a **Macrofunção SIAFI 020314** e a apostila de conformidade. Você envia os documentos do processo (PDF) e recebe um **pré-parecer** com a árvore de documentos, a conferência de valores (com procedência) e as assinaturas — cada achado com a citação da norma.

> **Pré-parecer, não parecer.** A classificação final é ato do conformador. O sistema mostra a evidência e cita a norma para conferência; não substitui o juízo do analista.

## O que ele faz diferente

- **Não adivinha valor.** Cada valor é atribuído ao documento de origem (página + linha), nunca "o maior número do texto".
- **Reconstrói a árvore do processo** pelo rodapé do SEI (`Despacho 1074963 SEI … / pg. 4`).
- **Detecta documento em imagem** e trata como *conferência visual pendente* — a Macrofunção 020314 (item 2.6.1.1) admite o documento em forma física ou eletrônica, então isso não é falha do processo.
- **Declara a lacuna.** Se a despesa não tem roteiro nas normas (ex.: auxílio estudante), ele diz isso em vez de aplicar uma checklist inventada.

## Estrutura

```
lib/extrair.mjs        extração determinística (importável, em memória)
app/motor.mjs          motor de pré-análise (papéis, conferência, parecer)
app/servidor.mjs       servidor local (porta 8100), renderiza páginas em imagem
app/ui.html            interface
api/analisar.js        função serverless (Vercel)
index.html             interface servida pelo Vercel
normas/checklist-normativo.md   checklist extraída das 3 normas, com citação de página
extrair-processo.mjs   CLI de extração (dossiê em markdown/JSON)
triagem.mjs            triagem em lote de vários processos
```

## Uso local

```bash
npm install
node app/servidor.mjs      # → http://127.0.0.1:8100
```

Para páginas em imagem (ex.: Nota de Empenho digitalizada), o servidor local usa PyMuPDF para renderizá-las. Ajuste a variável `CONFORMIDADE_PYTHON` se o Python não estiver no caminho padrão.

## Deploy no Vercel

```bash
npm i -g vercel
vercel                      # primeiro deploy (interativo)
vercel --prod               # produção
```

- `index.html` é servido como estático na raiz.
- `api/analisar.js` vira função serverless (Node).
- **Limite do Vercel: ~4,5 MB por requisição.** Envie **documentos individuais**. O processo inteiro (PDF grande) deve ser analisado na versão local.
- A renderização de página em imagem (`/api/pagina`) **não** existe no Vercel — a interface mostra uma orientação para conferir no PDF original.

## CLI de extração

```bash
node extrair-processo.mjs <arquivo.pdf | pasta> --saida <pasta>
node triagem.mjs <pasta-downloads> --saida <pasta>
```

A triagem extrai todos os `SEI_*.pdf` de uma pasta e monta uma tabela única para decidir o que analisar primeiro.
