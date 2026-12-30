// Mapa único de linguagem leiga (v1 simples, 30/12/2026).
// Valor interno/oficial não muda: só a frase grande que a pessoa lê.
// Regras: códigos só 001-003 (Macrofunção 020314); SEM só com evidência positiva.
export type Veredito = 'SEM' | 'COM' | 'PENDENTE';

export const VEREDITO_LEIGO: Record<Veredito, { titulo: string; oficial: string; oQueFazer: string }> = {
  SEM: {
    titulo: 'Está tudo certo ✓',
    oficial: 'SEM OCORRÊNCIA',
    oQueFazer: 'Pode registrar sem ocorrência.',
  },
  COM: {
    titulo: 'Tem um problema ✗',
    oficial: 'COM OCORRÊNCIA',
    oQueFazer: 'Registre com a ocorrência indicada abaixo e peça a correção ao setor responsável.',
  },
  PENDENTE: {
    titulo: 'Falta conferir ?',
    oficial: 'PENDENTE DE INSTRUÇÃO',
    oQueFazer: "Não registre como 'tudo certo' ainda. Confira o item indicado e analise de novo.",
  },
};

export const ESTADO_LEIGO: Record<string, { titulo: string; oficial: string }> = {
  CONFORME: { titulo: 'Certo ✓', oficial: 'CONFORME' },
  'NÃO CONFORME': { titulo: 'Problema ✗', oficial: 'NÃO CONFORME' },
  'NAO CONFORME': { titulo: 'Problema ✗', oficial: 'NÃO CONFORME' },
  'NÃO VERIFICADO': { titulo: 'Não deu para ver ?', oficial: 'NÃO VERIFICADO' },
  'NAO VERIFICADO': { titulo: 'Não deu para ver ?', oficial: 'NÃO VERIFICADO' },
  PENDENTE: { titulo: 'Não deu para ver ?', oficial: 'PENDENTE' },
  'NÃO SE APLICA': { titulo: 'Não precisa aqui —', oficial: 'NÃO SE APLICA' },
  'NAO SE APLICA': { titulo: 'Não precisa aqui —', oficial: 'NÃO SE APLICA' },
};

export const CODIGO_LEIGO: Record<string, { titulo: string; oficial: string }> = {
  '001': { titulo: 'Documento com problema ou valor errado', oficial: '001 - Documentação Suporte Inadequada' },
  '002': { titulo: 'Falta documento que comprova a despesa', oficial: '002 - Documentação Suporte Inexistente' },
  '003': { titulo: 'Falta autorização de quem pode autorizar', oficial: '003 - Registros Efetuados Sem Autorização' },
};

export function estadoLeigo(status?: string) {
  return ESTADO_LEIGO[(status || '').trim().toUpperCase()] || { titulo: status || 'Não deu para ver ?', oficial: status || '' };
}
export function codigoLeigo(codigo?: string) {
  const c = (codigo || '').trim().slice(0, 3);
  return CODIGO_LEIGO[c] || { titulo: codigo || '', oficial: codigo || '' };
}
// PENDENTE é veredito de primeira classe: sem evidência positiva completa, nunca "tudo certo".
export function vereditoDe(resultado?: string, preParecer?: string, checklist?: { status: string }[]): Veredito {
  const r = (resultado || '').toUpperCase();
  if (r.includes('PENDENTE') || /PENDENTE/i.test(preParecer || '')) return 'PENDENTE';
  if (r.startsWith('COM')) return 'COM';
  if ((checklist || []).some((c) => /NÃO VERIFICADO|NAO VERIFICADO|PENDENTE/i.test(c.status))) return 'PENDENTE';
  return 'SEM';
}
