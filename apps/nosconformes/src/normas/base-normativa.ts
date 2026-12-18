// Base normativa versionada do NosConformes (Fase 1).
// Fonte única dos trechos normativos citados no prompt da IA e nos pareceres.
// Origem dos trechos: apps/conformidade-sei/normas/checklist-normativo.md,
// que transcreve literalmente o Manual IFS 2026 e a Macrofunção SIAFI 020314.
// Ao atualizar manual ou macrofunção, incremente a versão e revise os trechos.

export const BASE_NORMATIVA = {
  versao: "2026.3",
  vigenciaConfirmadaEm: "2026-12-16",
  fontes: [
    "Manual de Procedimentos para a Conformidade de Registro de Gestão do IFS 2026, aprovado pela Portaria IFS nº 1.633/2026",
    "Macrofunção SIAFI 020314 — Conformidade de Registro de Gestão (versão 2025)",
    "IN RFB nº 1.234/2012 (retenções até 31/12/2026)",
    "IN RFB nº 2.356/2026, Anexo X (retenção só IR/CSLL desde 01/01/2027; Comunica SIAFI 2026/4210042)",
  ],
  trechos: [
    {
      id: "sem-ocorrencia",
      titulo: "SEM OCORRÊNCIA / SEM RESTRIÇÃO",
      citacao: "Manual, item 1.5.1, p. 7; Macrofunção, item 2.6.1, p. 2",
      texto:
        "SEM RESTRIÇÃO – quando a documentação comprovar de forma fidedigna os atos de gestão registrados no SIAFI. Sem ocorrência - quando o documento suporte apresentado comprovar, de forma fidedigna, os atos e fatos de gestão realizados.",
    },
    {
      id: "com-ocorrencia",
      titulo: "COM OCORRÊNCIA / COM RESTRIÇÃO (lista fechada)",
      citacao: "Manual, item 1.5.2, p. 7; Macrofunção, item 2.6.2, p. 2",
      texto:
        "COM RESTRIÇÃO em qualquer das seguintes situações: 1) quando a documentação não comprovar de forma fidedigna os atos e fatos de gestão realizados; 2) quando não existir documentação que dê suporte aos registros efetuados; 3) quando o registro não espelhar os atos e fatos de gestão realizados e não for corrigido pelo responsável a tempo; 4) quando ocorrer registro de documento não autorizado pelos responsáveis por atos e fatos de gestão (alguns registros independem desta autorização, a exemplo dos de ajustes contábeis).",
    },
    {
      id: "saneamento-antes-de-restringir",
      titulo: "Esforço de saneamento antes de restringir",
      citacao: "Manual, item 2.11.2.1, p. 11",
      texto:
        "Na análise devem ser envidados todos os esforços no sentido de eliminar as irregularidades, evitando-se, assim, o registro da conformidade com restrição, sempre que possível. Havendo inconsistência, o processo deve ser encaminhado ao setor responsável pelo registro do documento desconforme, para conhecimento e, se possível, correção — por estorno e emissão de documento substituto ou por complemento (despachos, informações adicionais, correção de pré-doc).",
    },
    {
      id: "regra-matriz-valores",
      titulo: "Regra-matriz da conferência de valores",
      citacao: "Manual, item 2.11, p. 10, e item 1.2.1, p. 7",
      texto:
        "A análise de conformidade dos documentos do SIAFI dar-se-á pela conferência das informações contidas nestes com base nos documentos hábeis e instrumento de cobrança (notas fiscais, recibos etc.) que suportem os registros. O conformador deverá verificar se os documentos hábeis são suficientes para comprovar a operação e condizentes com os campos dos documentos registrados (NS, RO, OB etc.).",
    },
    {
      id: "codigos-ocorrencia",
      titulo: "Códigos de ocorrência",
      citacao: "Macrofunção, itens 3.1.1 e 3.3.9.1, p. 2 e 4",
      texto:
        "Os códigos de ocorrência a serem utilizados quando do registro de conformidade 'com ocorrência' constam cadastrados no módulo de Ocorrência de Conformidade, acessado por meio do SIAFI-Web. O conformista poderá atribuir mais de um código de ocorrência no registro da conformidade. A tabela vigente tem apenas 3 códigos: 001 - Documentação Suporte Inadequada (documentação que não comprova de forma fidedigna os atos e fatos, por erro material, erro formal ou inconsistência entre SIAFI e documentação); 002 - Documentação Suporte Inexistente (inexistência de documentação suporte necessária e suficiente); 003 - Registros Efetuados Sem Autorização. Use somente esses 3 códigos, sem inventar outros.",
    },
    {
      id: "nao-e-restricao",
      titulo: "O que NÃO é restrição (hipóteses expressas)",
      citacao: "Manual, itens 1.5.1.3 (p. 8), 1.2.3 (p. 7) e roteiro I (p. 30)",
      texto:
        "Não cabe restrição quanto ao conteúdo da descrição pré-formatada de NS, OB e RO gerados por outros sistemas (SCDP, ComprasNet/Contratos, SPIUnet etc.). Descrição da NF divergente da NE por descrição padronizada do fornecedor ou CATMAT/CATSER, claramente justificada e comprovada no processo, não gera restrição. Documentos de ajustes contábeis emitidos por contabilistas: a conformidade se restringe à confirmação da descrição do objeto, salvo habilitação técnica compatível do conformador.",
    },
    {
      id: "retencoes-2027",
      titulo: "Retenções federais por data do pagamento",
      citacao: "IN RFB nº 2.356/2026 (DOU 16/12/2026, vigência 01/01/2027), Capítulo III e Anexo X; Comunica SIAFI 2026/4210042",
      texto:
        "Pagamentos até 31/12/2026 seguem a IN RFB nº 1.234/2012 (IR, CSLL, Cofins e PIS/Pasep). Pagamentos a partir de 01/01/2027 seguem a IN RFB nº 2.356/2026: retenção apenas de IR e CSLL pelos percentuais do Anexo X (ex.: bens/serviços com materiais 2,2% = IR 1,2% + CSLL 1%, DARF 6147; demais serviços, limpeza, vigilância e locação de mão de obra 5,8% = IR 4,8% + CSLL 1%, DARF 6190). PIS/Pasep e Cofins são substituídos pela CBS e não sofrem retenção na fonte. Não aplicar alíquota com PIS/Cofins a pagamento de 2027, nem omiti-los em pagamento de 2026.",
    },
    {
      id: "reversao",
      titulo: "Reversão COM → SEM dentro do mês",
      citacao: "Manual, item 2.12, p. 12; Macrofunção, item 5.3, p. 8",
      texto:
        "Dentro do mês do registro e até o encerramento do mês de emissão do documento, a conformidade poderá ser alterada de 'COM RESTRIÇÃO' para 'SEM RESTRIÇÃO' e vice-versa quando: o documento faltoso for apresentado; o documento inadequado for substituído por documento próprio; ou, em reexame, concluir-se que o documento era adequado ou inadequado.",
    },
  ],
} as const;

export function baseNormativaParaPrompt(): string {
  const trechos = BASE_NORMATIVA.trechos
    .map((t) => `- [${t.id}] ${t.titulo} (${t.citacao}): ${t.texto}`)
    .join("\n");
  return [
    `BASE NORMATIVA VERSIONADA v${BASE_NORMATIVA.versao} (vigência confirmada em ${BASE_NORMATIVA.vigenciaConfirmadaEm}). Fontes: ${BASE_NORMATIVA.fontes.join("; ")}.`,
    "Fundamente cada achado exclusivamente nos trechos abaixo e cite o id do trecho e a fonte (ex.: [com-ocorrencia], Manual item 1.5.2). Não invente norma, código ou página fora desta base. Se o caso não estiver coberto, declare a lacuna em vez de concluir.",
    trechos,
  ].join("\n");
}
