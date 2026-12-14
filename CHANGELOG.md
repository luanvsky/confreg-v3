# Changelog — CONFREG

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [3.0.0] — 2026-12-14

### Adicionado
- Unificação dos repositórios `conformidade-sei` e `confreg-dw-v.0` em um único repositório CONFREG v3.
- Estrutura profissional de repositório: `apps/`, `dashboard/`, `dataset/`, `docs/`, `notebooks/`, `scripts/`, `tests/`, `.github/`.
- Documentação de engenharia de software: README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, CHANGELOG, CITATION.cff.
- Templates de issues e pull request no `.github/`.
- Workflow de integração contínua (CI) no `.github/workflows/`.
- Arquivo `.gitignore` abrangente para Node.js, Python, Power BI e sistemas operacionais.
- Licença MIT.

### Alterado
- Código da SEI movido para `apps/conformidade-sei/`.
- Código Streamlit movido para `apps/conformidade-streamlit/`.
- Código Web movido para `apps/conformidade-web/`.
- Dashboards Power BI consolidados em `dashboard/pbix/`.
- Datasets consolidados em `dataset/`.
- Documentação consolidada em `docs/`.
- Scripts CLI consolidados em `scripts/`.
- Manuais locais (2026) incorporados em `docs/manual-da-conformidade-2026/`.
- Materiais NosConformes incorporados em `docs/nosconformes/`.

### Removido
- Duplicação de repositórios (v1 e v2 agora vivem como componentes do v3).

## [2.0.0] — confreg-dw-v.0 (arquivado)

### Adicionado
- Arquitetura de dados e camada de governança.
- Modelo dimensional MySQL.
- Painéis analíticos Power BI.
- Notebooks de exploração (Jupyter).
- Apps Streamlit e Web.

## [1.0.0] — conformidade-sei (arquivado)

### Adicionado
- Pré-análise determinística de processos SEI.
- Conferência de valores com procedência (página + linha).
- Servidor local e função serverless Vercel.
- CLI de extração e triagem em lote.
