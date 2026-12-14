# Testes Automatizados — CONFREG v3

Este diretório contém todos os testes automatizados do projeto, organizados por tecnologia.

## Estrutura

```
tests/
├── node/                    # Testes Node.js (conformidade-sei)
│   ├── extrair.test.mjs     # Testes da extração de PDF (lib/extrair.mjs)
│   ├── motor.test.mjs       # Testes do motor de parecer (app/motor.mjs)
│   ├── cli.test.mjs         # Testes de integração dos scripts CLI
│   └── jest.config.js       # Configuração alternativa com Jest
├── python/                  # Testes Python (conformidade-streamlit)
│   ├── test_app.py          # Testes da lógica de checklist e relatórios
│   └── conftest.py          # Configuração do pytest
└── README.md                # Este arquivo
```

## Como rodar os testes

### Testes Node.js (nativo — sem dependências extras)

```bash
# Todos os testes Node.js
node --test tests/node/*.test.mjs

# Apenas extração
node --test tests/node/extrair.test.mjs

# Apenas motor
node --test tests/node/motor.test.mjs

# Apenas CLI (integração)
node --test tests/node/cli.test.mjs

# Com cobertura (Node 20+)
node --test --experimental-test-coverage tests/node/*.test.mjs
```

### Testes Node.js (com Jest — opcional)

```bash
# Instala Jest se não tiver
npm install --save-dev jest @types/jest

# Roda com Jest
npx jest --config tests/node/jest.config.js
```

### Testes Python

```bash
# Instala dependências de teste
pip install pytest pytest-cov

# Todos os testes Python
python -m pytest tests/python/ -v

# Com cobertura
python -m pytest tests/python/ --cov=apps/conformidade-streamlit --cov-report=term-missing

# Apenas testes unitários rápidos
python -m pytest tests/python/ -m unit -v
```

### Todos os testes (CI/CD)

```bash
# Node.js
node --test tests/node/*.test.mjs

# Python
python -m pytest tests/python/ -v
```

## O que cada teste verifica

### `extrair.test.mjs` — Extração de PDF (lib/extrair.mjs)
- ✅ Estrutura básica de retorno
- ✅ Detecção de número de processo SEI (`23060.014520/2026-11`)
- ✅ Detecção de documentos SIAFI (NE, NS, OB, NP, etc.)
- ✅ Extração de valores com `R$` (ex.: `R$ 1.234,56` → `1234.56`)
- ✅ Extração de números monetários SEM símbolo (tabelas)
- ✅ Detecção de assinaturas eletrônicas
- ✅ Reconstrução da árvore de documentos (rodapé do SEI)
- ✅ Detecção de CNPJ
- ✅ Detecção e conversão de datas para ISO
- ✅ Múltiplos arquivos na mesma chamada
- ✅ Remoção de duplicatas (case-insensitive)
- ✅ Conversão correta de formato brasileiro (1.234.567,89 → 1234567.89)

### `motor.test.mjs` — Motor de Parecer (app/motor.mjs)
- ✅ Estrutura completa do parecer
- ✅ Identificação do processo SEI no resumo
- ✅ Listagem de documentos SIAFI
- ✅ Reconstrução da árvore de documentos
- ✅ **Associação de valores aos documentos corretos pela página** (crítico!)
- ✅ Listagem de assinaturas com documento de origem
- ✅ Verificação de conformidade: processo + SIAFI + assinatura + valor
- ✅ Detecção de restrição: falta assinatura → código `FALTA_ASSINATURA`
- ✅ Detecção de restrição: falta SIAFI → código `FALTA_SIAFI`
- ✅ Detecção de restrição: falta valor → código `FALTA_VALOR`
- ✅ Alerta sobre páginas digitalizadas (sem camada de texto)
- ✅ Ordenação de valores (maior para menor)
- ✅ Tratamento gracioso de extração vazia

### `cli.test.mjs` — Scripts CLI (integração real)
- ✅ `extrair-processo.mjs` roda em PDF válido e gera 3 arquivos
- ✅ Extrai processo SEI quando presente no PDF
- ✅ Extrai valores monetários com R$
- ✅ Falha graciosamente com arquivo inexistente
- ✅ Aceita pasta como entrada (processa múltiplos PDFs)
- ✅ `triagem.mjs` roda em pasta com PDFs SEI
- ✅ Gera CSV com cabeçalho correto
- ✅ Cria dossiê individual por processo
- ✅ Ignora arquivos não-SEI e cópias `(1)`
- ✅ Falha se pasta não existir

### `test_app.py` — Lógica do Streamlit (conformidade-streamlit)
- ✅ Checklist Nota Fiscal: todos obrigatórios → SEM RESTRIÇÃO
- ✅ Checklist Nota Fiscal: falta atesto → código 910
- ✅ Checklist Nota Fiscal: falta validade NF-e → código 118
- ✅ Checklist Nota Fiscal: múltiplos campos faltando
- ✅ Checklist Almoxarifado: todos obrigatórios → SEM RESTRIÇÃO
- ✅ Checklist Almoxarifado: falta assinatura → código 910
- ✅ Checklist Almoxarifado: falta compatível SIAFI → código 011
- ✅ Geração de texto relatório: SEM RESTRIÇÃO → texto padrão
- ✅ Geração de texto relatório: COM RESTRIÇÃO → inclui códigos e observação
- ✅ Validação de entrada: processo e usuário obrigatórios
- ✅ Fluxo completo: Nota Fiscal conforme
- ✅ Fluxo completo: Nota Fiscal com restrição
- ✅ Fluxo completo: Almoxarifado conforme

## Cobertura de código alvo

| Componente | Meta de cobertura |
|------------|-------------------|
| `lib/extrair.mjs` | ≥ 80% |
| `app/motor.mjs` | ≥ 85% |
| `scripts/extrair-processo.mjs` | ≥ 70% (integração) |
| `scripts/triagem.mjs` | ≥ 70% (integração) |
| Lógica checklist (Python) | ≥ 90% |

## Adicionando novos testes

1. **Node.js**: Crie arquivo `tests/node/nome.test.mjs` usando `node:test` (nativo)
2. **Python**: Crie arquivo `tests/python/test_nome.py` usando `pytest`
3. Siga o padrão: `describe`/`it` (Node) ou `class TestX`/`def test_y` (Python)
4. Teste **comportamento**, não implementação
5. Use dados de teste mínimos e realistas (PDFs com texto conhecido)

## Integração Contínua (GitHub Actions)

Os testes rodam automaticamente no workflow `.github/workflows/ci.yml` a cada push/PR:

```yaml
- name: Testes Node.js
  run: node --test tests/node/*.test.mjs

- name: Testes Python
  run: python -m pytest tests/python/ -v
```

## Troubleshooting

### "PDFParse não encontrado"
```bash
cd apps/conformidade-sei && npm install
```

### "streamlit não encontrado nos testes Python"
Os testes **não** importam o streamlit diretamente — testam funções puras extraídas da lógica. Se precisar testar componentes Streamlit, use `streamlit.testing.v1` (requer instalação).

### Testes CLI demoram muito
Os testes CLI criam PDFs temporários e rodam os scripts reais. Isso é intencional (teste de integração). Para rodar só unitários:
```bash
node --test tests/node/extrair.test.mjs tests/node/motor.test.mjs
python -m pytest tests/python/test_app.py -v
```