import React, { useState } from 'react';

/** Camada detalhada determinística: inventário clicável com evidência,
 *  conferências aritméticas e parecer por documento. Linguagem leiga
 *  primeiro; detalhe técnico recolhido. Só enxerga o PDF público enviado. */
export function AnaliseDetalhada({ pre }: { pre: any }) {
  const det = pre?.analiseDetalhada;
  const parecer = pre?.parecerEstruturado;
  const [aberto, setAberto] = useState<string | null>(null);
  if (!det && !parecer) return null;
  const rotulo = (r: string) => r === 'problema' ? 'Tem um problema ✗' : r === 'falta conferir' ? 'Falta conferir ?' : 'Certo ✓';
  const cor = (r: string) => r === 'problema' ? 'text-red-600 dark:text-red-400' : r === 'falta conferir' ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400';
  return (
    <section className="rounded-2xl border border-black/10 dark:border-white/15 p-5 space-y-5">
      <div>
        <h3 className="text-xl font-black">Análise detalhada, documento por documento</h3>
        <p className="text-sm opacity-80 mt-1">{det?.limite}</p>
      </div>

      {det?.valoresResumo?.bruto && (
        <div className="rounded-xl border border-black/10 dark:border-white/10 p-4">
          <h4 className="font-black text-base">Valores do processo</h4>
          <ul className="mt-2 space-y-1 text-base">
            <li><strong>Valor bruto:</strong> R$ {Number(det.valoresResumo.bruto.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              <span className="block text-sm opacity-80">{det.valoresResumo.bruto.evidencia} ({det.valoresResumo.bruto.documento})</span></li>
            {Object.entries(det.valoresResumo.componentes || {}).map(([k, c]: [string, any]) => (
              <li key={k}><strong>{{ ir: 'IR', pisCofinsCsll: 'PIS/COFINS/CSLL', inss: 'INSS', iss: 'ISS', contaVinculada: 'Conta Vinculada' }[k] || k}:</strong> R$ {Number(c.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                <span className="block text-sm opacity-80">{c.evidencia} ({c.documento})</span></li>
            ))}
            {det.valoresResumo.totalRetencoes && (
              <li><strong>Total das retenções:</strong> R$ {Number(det.valoresResumo.totalRetencoes.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                <span className="block text-sm opacity-80">{det.valoresResumo.totalRetencoes.evidencia}{det.valoresResumo.totalRetencoes.documento ? ` (${det.valoresResumo.totalRetencoes.documento})` : ''}</span></li>)}
            {det.valoresResumo.liquido && (
              <li><strong>Valor líquido:</strong> R$ {Number(det.valoresResumo.liquido.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                <span className="block text-sm opacity-80">{det.valoresResumo.liquido.evidencia} ({det.valoresResumo.liquido.documento})</span></li>)}
          </ul>
        </div>
      )}

      {parecer?.porDocumento?.length > 0 && (
        <ul className="space-y-2">
          {parecer.porDocumento.map((d: any, i: number) => (
            <li key={i} className="text-base">
              <span className={`font-black ${cor(d.resultado)}`}>{rotulo(d.resultado)}</span>{' '}
              <strong>{d.tipo} {d.numero}</strong>
              {d.ocorrencia && <span className="block text-sm mt-0.5">{d.ocorrencia}</span>}
              {d.observacoes && <span className="block text-sm opacity-80 mt-0.5">{d.observacoes}</span>}
            </li>
          ))}
        </ul>
      )}
      {parecer?.recomendacao && (
        <p className="text-base"><strong>O que fazer:</strong> {parecer.recomendacao}</p>
      )}

      {det?.conferencias?.length > 0 && (
        <div>
          <h4 className="font-black text-base">Conferências de valores</h4>
          <ul className="mt-2 space-y-1.5 text-base">
            {det.conferencias.map((c: any, i: number) => (
              <li key={i}>
                <span className={`font-black ${c.bate ? cor('certo') : cor('problema')}`}>{c.bate ? 'Certo ✓' : 'Não bate ✗'}</span>{' '}
                {c.titulo}: esperado R$ {Number(c.esperado).toLocaleString('pt-BR', { minimumFractionDigits: 2 })},
                encontrado R$ {Number(c.encontrado).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                {!c.bate && <> (diferença de R$ {Number(Math.abs(c.diferenca)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})</>}
                <span className="block text-sm opacity-80">{c.leigo}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {det?.inventario?.length > 0 && (
        <div>
          <h4 className="font-black text-base">Documentos encontrados no arquivo enviado</h4>
          <p className="text-sm opacity-80">Clique num documento para ver o trecho dele aqui dentro do app.</p>
          <ul className="mt-2 space-y-1.5">
            {det.inventario.map((d: any, i: number) => {
              const chave = `${d.numero}-${i}`;
              const expandido = aberto === chave;
              return (
                <li key={chave} className="rounded-xl border border-black/10 dark:border-white/10">
                  <button type="button" onClick={() => setAberto(expandido ? null : chave)}
                    className="w-full text-left px-3 py-2.5 text-base font-bold flex flex-wrap gap-x-2 items-baseline">
                    <span>{expandido ? '▾' : '▸'} {d.tipo} {d.numero}</span>
                    <span className="text-xs font-normal opacity-70">
                      páginas {(d.paginas || []).join(', ')}
                      {d.valorReferencia != null && <> · R$ {Number(d.valorReferencia).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</>}
                      {d.competencias?.length > 0 && <> · competência {d.competencias.join(', ')}</>}
                      {d.emImagem && <> · em imagem, conferir visualmente</>}
                    </span>
                  </button>
                  {expandido && (
                    <div className="px-3 pb-3 space-y-2">
                      {d.assinaturas?.length > 0 && <p className="text-sm">Assinado por: {d.assinaturas.join('; ')}</p>}
                      {d.cnpjs?.length > 0 && <p className="text-sm">CNPJ no documento: {d.cnpjs.join(' · ')}</p>}
                      <pre className="whitespace-pre-wrap text-sm leading-relaxed bg-black/5 dark:bg-white/5 rounded-lg p-3 max-h-72 overflow-auto">{d.trecho || 'Sem texto legível neste documento.'}</pre>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
