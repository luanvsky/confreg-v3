# Resumo da Estrutura — CONFREG v3

Este documento resume a organização do repositório unificado CONFREG v3, resultado da fusão dos repositórios `conformidade-sei` (v1) e `confreg-dw-v.0` (v2).

## Árvore de diretórios

```
confreg-v3/
├── .github/                  # CI/CD, templates de issue e PR
│   ├── ISSUE_TEMPLATE/
│   ├── dependabot.yml
│   ├── pull_request_template.md
│   └── workflows/
│       ├── ci.yml
│       └── release.yml
├── apps/                     # Aplicações
│   ├── conformidade-sei/     # Pré-análise SEI (Node.js)
│   │   ├── api/              # Função serverless (Vercel)
│   │   ├── app/              # Motor, servidor e interface
│   │   ├── lib/              # Extração determinística
│   │   ├── normas/           # Checklist normativo
│   │   ├── index.html
│   │   ├── package.json
│   │   └── vercel.json
│   ├── conformidade-streamlit/  # App Python/Streamlit
│   └── conformidade-web/   # Frontend web
├── dashboard/                # Dashboards Power BI
│   ├── pbix/                 # Arquivos .pbix (v5 a v8.4 + legado)
│   ├── README.md
│   └── v8.md
├── dataset/                  # Dados de referência
│   ├── imagens/
│   ├── planilhas/
│   └── README.md
├── docs/                     # Documentação e governança
│   ├── arquitetura.md
│   ├── fontes-de-dados.md
│   ├── governanca-de-dados.md
│   ├── metodologia.md
│   ├── modelo-de-dados-mysql.md
│   ├── normas/
│   │   └── checklist-normativo.md
│   ├── relatorios/
│   ├── termo-referencia-aquisicao-bi.md
│   ├── unidades-gestoras.md
│   ├── manual-da-conformidade-2026/   # Manuais locais (2026)
│   └── nosconformes/               # Materiais NosConformes
├── notebooks/                # Análises Jupyter
├── scripts/                  # CLI de extração e triagem
├── tests/                    # Testes automatizados
├── .gitignore
├── .editorconfig
├── LICENSE                   # MIT
├── README.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
├── CHANGELOG.md
├── CITATION.cff
├── package.json
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
└── mkdocs.yml
```

## Mapeamento de origem

| Componente v3 | Origem |
|---|---|
| `apps/conformidade-sei/` | `luanvsky/conformidade-sei` |
| `apps/conformidade-streamlit/` | `luanvsky/confreg-dw-v.0` |
| `apps/conformidade-web/` | `luanvsky/confreg-dw-v.0` |
| `dashboard/` | `luanvsky/confreg-dw-v.0` |
| `dataset/` | `luanvsky/confreg-dw-v.0` |
| `docs/` (arquitetura, governança, etc.) | `luanvsky/confreg-dw-v.0` |
| `docs/normas/checklist-normativo.md` | `luanvsky/conformidade-sei` |
| `scripts/` | `luanvsky/conformidade-sei` |
| `notebooks/` | `luanvsky/confreg-dw-v.0` |
| `docs/manual-da-conformidade-2026/` | Pasta local `CCRG/Rotina de atividades` |
| `docs/nosconformes/` | Pasta local `CCRG/Rotina de atividades/NosConformes` |

## Versões

- **v1.0.0** — `conformidade-sei`: pré-análise determinística de processos SEI.
- **v2.0.0** — `confreg-dw-v.0`: data warehouse, governança e Power BI.
- **v3.0.0** — `confreg-v3`: unificação profissional dos dois acima.
