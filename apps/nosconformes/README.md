# NosConformes — Conformidade de Registro de Gestão (web)

Aplicativo web de pré-análise de conformidade de registro de gestão do IFS:
checklist por tipo de documento SIAFI, análise de PDF de processo SEI,
calculadora de retenções (IN RFB nº 1.234/2012), parecer/minuta para o SEI
e histórico de análises.

- **Publicado:** https://nosconformes.vercel.app/
- **Deploy:** projeto `nosconformes` na Vercel ligado ao repositório
  `luanvsky/confreg-v3`, pasta raiz `apps/nosconformes`. Push na branch
  `main` publica automaticamente quando esta pasta muda
  (`ignoreCommand` em `vercel.json` evita build em alterações só de
  manuais, dataset ou Power BI). Outras branches e pull requests geram
  endereço de prévia.
- **Origem:** incorporado em 16/12/2026 do antigo repositório
  `luanvsky/GoogleAI`, com o histórico de commits preservado.
- **Normas e motor:** manuais em `../../docs/manual-da-conformidade-2026/`,
  checklist normativo em `../conformidade-sei/normas/checklist-normativo.md`
  e motor determinístico em `../conformidade-sei/app/motor.mjs`.

> Ambiente de demonstração/protótipo: não inserir dados reais de processos
> enquanto não houver login, persistência adequada e governança da IA.

## Executar localmente

Pré-requisito: Node.js ≥ 18.

```bash
npm install
cp .env.example .env.local   # ajuste as chaves localmente; nunca versione .env
npm run dev
```

## Verificar

```bash
npm run lint    # tsc --noEmit
npm run build   # vite build + bundle do servidor
```

## Base normativa citada

- Macrofunção SIAFI 020314.
- Manual de Procedimentos para a Conformidade de Registro de Gestão 2026,
  aprovado pela **Portaria IFS nº 1.633/2026** (vigência confirmada por
  Victor em 16/12/2026).
- IN RFB nº 1.234/2012 para retenções tributárias.
