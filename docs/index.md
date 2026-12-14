# CONFREG v3 — Documentação Oficial

Bem-vindo à documentação do **CONFREG v3**, a versão unificada e profissional do projeto de **Conformidade de Registro de Gestão** (SEI + SIAFI 020314).

## Sobre o Projeto

O CONFREG é uma pesquisa de mestrado do **PROCC/UFS** (Programa de Pós-Graduação em Ciência da Computação, Universidade Federal de Sergipe) que desenvolve ferramentas para:

- **Pré-análise determinística** de conformidade de processos SEI
- **Conferência de valores** entre SEI e SIAFI (código 020314)
- **Arquitetura de dados** e camada de governança
- **Painéis analíticos** (Power BI) para acompanhamento

## Versões

| Versão | Repositório Original | Descrição |
|--------|---------------------|-----------|
| **v1** | `conformidade-sei` | Pré-análise SEI (Node.js, CLI, API serverless) |
| **v2** | `confreg-dw-v.0` | Data Warehouse, Governança, Power BI, Streamlit |
| **v3** | `confreg-v3` (este) | **Unificação profissional** de v1 + v2 |

## Início Rápido

### Pré-requisitos
- Node.js 18+ (para `apps/conformidade-sei/`)
- Python 3.11+ (para `apps/conformidade-streamlit/`)
- Docker (opcional, para containerização)

### Executar localmente

```bash
# 1. Clone o repositório
git clone https://github.com/luanvsky/confreg-v3.git
cd confreg-v3

# 2. App SEI (Node.js)
cd apps/conformidade-sei
npm install
npm start  # Servidor na porta 8100

# 3. App Streamlit (Python) - em outro terminal
cd apps/conformidade-streamlit
pip install -r requirements.txt
streamlit run app.py  # Interface na porta 8501

# 4. Ou use Docker Compose (sobe ambos)
docker-compose up -d
```

## Estrutura do Repositório

```
confreg-v3/
├── apps/                    # Aplicações
│   ├── conformidade-sei/    # Node.js - Pré-análise SEI
│   ├── conformidade-streamlit/  # Python/Streamlit
│   └── conformidade-web/    # Frontend web
├── dashboard/               # Dashboards Power BI (.pbix)
├── dataset/                 # Dados de referência (TSV, CSV, XLSX)
├── docs/                    # Documentação (este site)
├── notebooks/               # Análises Jupyter
├── scripts/                 # CLI extração/triagem
├── tests/                   # Testes automatizados
└── .github/                 # CI/CD, templates
```

## Documentação Técnica

- [Arquitetura](arquitetura.md) — Visão geral da arquitetura de software
- [Governança de Dados](governanca-de-dados.md) — Políticas e práticas de governança
- [Metodologia](metodologia.md) — Metodologia de pesquisa e desenvolvimento
- [Modelo de Dados MySQL](modelo-de-dados-mysql.md) — Esquema do banco de dados
- [Fontes de Dados](fontes-de-dados.md) — Origens e dicionários de dados
- [Normas e Checklist](normas/checklist-normativo.md) — Checklist normativo SEI/SIAFI

## Documentos de Referência

- [Manuais 2026](manual-da-conformidade-2026/index.md) — Manuais operacionais do IFS
- [NosConformes](nosconformes/index.md) — Materiais de não conformidades
- [Relatórios](relatorios/analise-documental-2025.md) — Análises documentais
- [Histórico v1](historico/README-v1.md) — Documentação da versão 1

## Contribuição

Veja [CONTRIBUTING.md](../CONTRIBUTING.md) para diretrizes de contribuição.

## Licença

Este projeto está licenciado sob a **Licença MIT** — veja [LICENSE](../LICENSE) para detalhes.

## Citação Acadêmica

Se usar este trabalho em sua pesquisa, cite conforme [CITATION.cff](../CITATION.cff).

## Contato

- **Autor:** luanvsky (mestrando PROCC/UFS)
- **GitHub:** [@luanvsky](https://github.com/luanvsky)
- **Repositório:** [confreg-v3](https://github.com/luanvsky/confreg-v3)