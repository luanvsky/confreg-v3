# Status do projeto — 21/12/2026

CONFREG v3 — conformidade de registro de gestão, com o aplicativo NosConformes em `apps/nosconformes/` (publicado em https://nosconformes.vercel.app/).

## Realizado até 21/12/2026
- Unificação em 14/12/2026 dos projetos anteriores (v1 conformidade-sei e v2 confreg-dw) neste repositório, com documentação, Docker e CI/CD no GitHub Actions.
- NosConformes Fases 0 e 1 publicadas em 16/12/2026: fluxo guiado em 3 passos, linguagem simples para leigos, pendência sinalizada de forma clara, checklist em 4 estados com travas e apenas os 3 códigos de restrição da Macrofunção 020314 (001, 002, 003).
- Portaria IFS nº 1.633/2026 confirmada como vigente e usada como base do checklist.
- Calculadoras de retenção atualizadas e publicadas em 17/12/2026 (base normativa 2026.3): a data do pagamento define a norma — até 31/12/2026, IN RFB nº 1.234/2012 (IR + CSLL + Cofins + PIS); desde 01/01/2027, IN RFB nº 2.356/2026, Anexo X, só IR + CSLL, sem retenção de PIS/Cofins. Demais serviços: 9,45% → 5,8% (DARF 6190); bens/materiais: 5,85% → 2,2% (DARF 6147). Testado nos dois regimes.

## Decisões
- Motor determinístico apenas, **sem IA externa** para análise de processos, por sensibilidade dos dados.
- Testes e demonstração ao setor somente com dados públicos/não sensíveis; folha de testes com gabarito preparada.
- Papel na dissertação: artefato/caso brasileiro que liga a evidência XBRL e o risco de cloud na arquitetura de governança de dados contábeis proposta.

## Pendências
- Fase 2 (login/banco) codificada, aguardando definição de senha do aplicativo e banco Neon por Victor.
- Fluxo de saneamento e execução dos testes com gabarito.
- Conferir os demais códigos DARF no Anexo X da IN RFB nº 2.356/2026 quando circular no setor.
- Decidir: ferramenta interna do IFS × vitrine acadêmica.
- Mostrar ao Prof. Fábio como artefato da dissertação.
