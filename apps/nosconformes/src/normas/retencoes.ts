// Retenções federais por data do pagamento.
// Até 31/12/2026: IN RFB nº 1.234/2012 (IR + CSLL + Cofins + PIS/Pasep).
// Desde 01/01/2027: IN RFB nº 2.356/2026, Anexo X (só IR + CSLL;
// PIS/Cofins substituídos pela CBS, sem retenção na fonte — Comunica SIAFI
// 2026/4210042, Setorial Contábil MEC, 17/12/2026).
import type { TaxRule } from '../types';

export const VIGENCIA_IN_2356 = '2027-01-01';

export interface RegimeRetencao {
  norma: string;
  normaCurta: string;
  anexo: string;
  vigente2027: boolean;
  descricao: string;
}

export function regimeRetencao(dataPagamento: string): RegimeRetencao {
  const vigente2027 = (dataPagamento || '') >= VIGENCIA_IN_2356;
  return vigente2027
    ? {
        norma: 'IN RFB nº 2.356/2026',
        normaCurta: 'IN 2.356/26',
        anexo: 'Anexo X',
        vigente2027,
        descricao:
          'Pagamento a partir de 01/01/2027: retenção só de IR e CSLL. PIS/Pasep e Cofins não são retidos (substituídos pela CBS, sem retenção na fonte).',
      }
    : {
        norma: 'IN RFB nº 1.234/2012',
        normaCurta: 'IN 1.234/12',
        anexo: 'Anexo I',
        vigente2027,
        descricao:
          'Pagamento até 31/12/2026: retenção de IR, CSLL, Cofins e PIS/Pasep pela IN RFB nº 1.234/2012.',
      };
}

/** Regra efetiva na data: em 2027 zera Cofins/PIS e recalcula o total. */
export function regraEfetiva(rule: TaxRule, dataPagamento: string): TaxRule {
  if (!regimeRetencao(dataPagamento).vigente2027) return rule;
  return {
    ...rule,
    cofins: 0,
    pis: 0,
    total: Number((rule.ir + rule.csll).toFixed(2)),
  };
}

export function hojeISO(): string {
  return new Date().toISOString().slice(0, 10);
}
