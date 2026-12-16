# CONFREG v3 — Conformidade de Registro de Gestão

> Plataforma unificada de pré-análise de conformidade de registro de gestão (SEI + SIAFI 020314) com camada de governança de dados, modelo dimensional e painel analítico Power BI. Pesquisa de mestrado — PROCC/UFS.

[![Status](https://img.shields.io/badge/status-em%20evolu%C3%A7%C3%A3o-yellowgreen)](#roadmap)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)](./LICENSE)
[![Node.js](https://img.shields.io/badge/node.js-%3E%3D18-green)](./apps/conformidade-sei)
[![Python](https://img.shields.io/badge/python-%3E%3D3.10-blue)](./apps/conformidade-streamlit)
[![Power BI](https://img.shields.io/badge/Power%20BI-dashboard-purple)](./dashboard)

---

## 🎯 Sobre o projeto

O **CONFREG v3** é a versão unificada e profissional de dois repositórios anteriores:

1. **conformidade-sei** — pré-análise determinística de processos do SEI com conferência de valores (Macrofunção SIAFI 020314).
2. **confreg-dw-v.0** — arquitetura de dados, camada de governança e painel analítico para conformidade de registro de gestão.

Este repositório reúne, em um único lugar, todo o ecossistema CONFREG:

| Componente | Localização | Descrição |
|---|---|---|
| **Conformidade SEI** | `apps/conformidade-sei/` | Pré-análise de processos SEI, extração determinística de valores, servidor local e função serverless Vercel. |
| **Conformidade Streamlit** | `apps/conformidade-streamlit/` | Aplicativo Python/Streamlit para análise de conformidade. |
| **NosConformes (web)** | `apps/nosconformes/` | Aplicativo web de pré-análise de conformidade publicado em https://nosconformes.vercel.app/ (checklist, análise de PDF, calculadora de retenções, parecer/minuta e histórico). Incorporado em 16/12/2026 do antigo repositório `luanvsky/GoogleAI`, com histórico preservado. |
| **Conformidade Web (documentação)** | `apps/conformidade-web/` | Documentação de uso e domínio da aplicação web. |
| **Dashboard Power BI** | `dashboard/` | Painéis analíticos (.pbix) para acompanhamento da conformidade. |
| **Dataset** | `dataset/` | Planilhas e imagens de referência (SIAFI / Tesouro Gerencial). |
| **Documentação** | `docs/` | Arquitetura, governança de dados, metodologia, modelo de dados, normas e manuais. |
| **Notebooks** | `notebooks/` | Análises exploratórias em Jupyter. |
| **Scripts CLI** | `scripts/` | Extração de processos e triagem em lote. |

---

## 🏗️ Arquitetura

O projeto segue uma arquitetura em camadas, separando preocupações de extração, análise, governança e apresentação:

```
apps/nosconformes/          Aplicativo web publicado na Vercel (React + Vite + funções em api/)
apps/conformidade-sei/      Camada de extração e pré-análise (Node.js)
apps/conformidade-streamlit/ Camada de análise interativa (Python + Streamlit)
dashboard/                  Camada de apresentação (Power BI)
dataset/                    Camada de dados (fontes SIAFI / Tesouro)
docs/                       Camada de documentação e governança
notebooks/                  Camada de exploração e pesquisa (Jupyter)
scripts/                    Camada de automação (CLI)
```

### Fluxo de dados

1. **Entrada**: documentos do processo SEI (PDF) e planilhas de dados orçamentários/financeiros.
2. **Extração**: `scripts/extrair-processo.mjs` e `apps/conformidade-sei/lib/extrair.mjs` extraem valores com procedência (página + linha).
3. **Análise**: `apps/conformidade-sei/app/motor.mjs` executa a pré-análise de conformidade com base nas normas (checklist normativo).
4. **Governança**: `docs/governanca-de-dados.md` define regras de qualidade, rastreabilidade e LGPD.
5. **Apresentação**: `dashboard/` consolida os indicadores no Power BI para acompanhamento estratégico.

---

## 🚀 Início rápido

### Pré-requisitos

- [Node.js](https://nodejs.org/) ≥ 18
- [Python](https://python.org/) ≥ 3.10 (para Streamlit e PyMuPDF)
- [Power BI Desktop](https://powerbi.microsoft.com/) (para abrir os dashboards .pbix)

### 1. Clonar o repositório

```bash
git clone https://github.com/luanvsky/confreg-v3.git
cd confreg-v3
```

### 2. NosConformes (aplicativo web)

```bash
cd apps/nosconformes
npm install
npm run dev
```

Publicado em https://nosconformes.vercel.app/ — o projeto `nosconformes` na Vercel aponta para este repositório com pasta raiz `apps/nosconformes`; push na branch `main` publica automaticamente quando o aplicativo muda.

### 3. Conformidade SEI (Node.js)

```bash
cd apps/conformidade-sei
npm install
node app/servidor.mjs          # → http://127.0.0.1:8100
```

Acesse a interface em `http://127.0.0.1:8100` e envie os documentos do processo SEI para receber o pré-parecer de conformidade.

### 4. Extração via CLI

```bash
node scripts/extrair-processo.mjs <arquivo.pdf | pasta> --saida <pasta>
node scripts/triagem.mjs <pasta-downloads> --saida <pasta>
```

### 5. Conformidade Streamlit (Python)

```bash
cd apps/conformidade-streamlit
pip install -r requirements.txt
streamlit run app.py
```

### 6. Dashboard Power BI

Abra qualquer arquivo `.pbix` em `dashboard/pbix/` com o Power BI Desktop. As versões mais recentes são `cgconfreg_v8.4.pbix` e `impconfreg_csv_v4.pbix`.

---

## 📚 Documentação

Todos os documentos estão em `docs/`:

| Documento | Caminho | Conteúdo |
|---|---|---|
| Arquitetura | `docs/arquitetura.md` | Visão geral da arquitetura do sistema |
| Fontes de dados | `docs/fontes-de-dados.md` | SIAFI, Tesouro Gerencial e outras fontes |
| Governança de dados | `docs/governanca-de-dados.md` | Regras de qualidade, rastreabilidade, LGPD |
| Metodologia | `docs/metodologia.md` | Metodologia de pré-análise de conformidade |
| Modelo de dados | `docs/modelo-de-dados-mysql.md` | Modelo dimensional (MySQL) |
| Normas | `docs/normas/checklist-normativo.md` | Checklist extraído das normas com citação de página |
| Manuais | `docs/manual-da-conformidade-2026/` | Manuais do conformista e procedimentos (2026) |
| NosConformes | `docs/nosconformes/` | Scripts e painel de apoio à conformidade |
| Relatórios | `docs/relatorios/` | Análises documentais |
| Histórico | `docs/historico/README-v1.md` | Evolução das versões v1 e v2 |

---

## 🧪 Testes

```bash
# Testes da camada Node.js (quando implementados)
cd apps/conformidade-sei
npm test

# Testes Python (quando implementados)
cd apps/conformidade-streamlit
pytest
```

---

## 🤝 Contribuição

Este é um projeto de pesquisa acadêmica (mestrado PROCC/UFS). Contribuições são bem-vindas. Leia antes:

- [CONTRIBUTING.md](./CONTRIBUTING.md) — guia de contribuição
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — código de conduta
- [SECURITY.md](./SECURITY.md) — política de segurança

---

## 📄 Licença

Distribuído sob a licença MIT. Veja [LICENSE](./LICENSE) para mais informações.

---

## 🎓 Citação acadêmica

Se utilizar este projeto em pesquisa acadêmica, cite conforme:

```bibtex
@software{confreg_v3,
  author = {Luan V. Sky},
  title = {CONFREG v3 — Conformidade de Registro de Gestão},
  year = {2026},
  version = {3.0.0},
  url = {https://github.com/luanvsky/confreg-v3}
}
```

Veja também [CITATION.cff](./CITATION.cff).

---

## 🗺️ Roadmap (v3)

- [x] Unificação dos repositórios conformidade-sei e confreg-dw-v.0
- [x] Estrutura profissional de repositório (docs, CI/CD, testes, licença)
- [ ] Testes automatizados (unitários e de integração)
- [ ] Pipeline CI/CD com GitHub Actions
- [ ] Dockerização dos componentes
- [ ] Publicação do dashboard no Power BI Service
- [ ] Integração com SEI via API oficial

---

**Autor:** Luan V. Sky — Aluno de mestrado, PROCC/UFS  
**Propósito:** Acompanhamento da evolução do setor e suporte à dissertação de mestrado (conclusão prevista para 2027).
