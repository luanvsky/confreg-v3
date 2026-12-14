# Guia de Contribuição — CONFREG v3

Obrigado por se interessar em contribuir com o CONFREG v3! Este é um projeto de pesquisa acadêmica vinculado ao mestrado em Ciência da Computação (PROCC/UFS), focado em conformidade de registro de gestão no setor público federal.

## 📋 Como contribuir

### 1. Antes de começar

- Leia o [README.md](./README.md) para entender o escopo e a arquitetura.
- Leia o [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).
- Abra uma issue discutindo a mudança proposta antes de enviar um pull request, especialmente para funcionalidades novas.

### 2. Fluxo de trabalho

1. Faça um fork do repositório.
2. Crie uma branch a partir de `main`: `git checkout -b feature/sua-feature`
3. Faça suas alterações e commit mensagens descritivas (veja abaixo).
4. Envie a branch: `git push origin feature/sua-feature`
5. Abra um pull request para a branch `main`.

### 3. Padrões de commit

Utilize mensagens de commit no formato convencional:

```
tipo(escopo): descrição curta

Corpo opcional com detalhes.
```

Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`.

Exemplo:
```
feat(sei): adiciona extração de valores com procedência de página
```

### 4. Estrutura de pastas

Respeite a organização do repositório:

- Código da SEI → `apps/conformidade-sei/`
- Código Streamlit → `apps/conformidade-streamlit/`
- Dashboards → `dashboard/`
- Dados → `dataset/`
- Documentação → `docs/`
- Notebooks → `notebooks/`
- Scripts CLI → `scripts/`

Não coloque arquivos pessoais, certificados, planilhas de despesa operacional ou dados sensíveis no repositório.

### 5. Revisão de pull requests

Todos os PRs devem:

- Passar na integração contínua (CI).
- Ser revisados por pelo menos um mantenedor.
- Incluir atualização de documentação quando afetar comportamento do usuário.

---

## 📄 Licença

Ao contribuir, você concorda que suas contribuições sejam licenciadas sob a [Licença MIT](./LICENSE).
