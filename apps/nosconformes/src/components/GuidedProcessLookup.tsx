import React, { useMemo, useState } from 'react';
import { ExternalLink, Lock, ShieldCheck, AlertTriangle, ArrowDown } from 'lucide-react';

// Fluxo guiado seguro (30/12/2026): o app NUNCA acessa o SEI e nunca
// resolve/proxy captcha. Quem consulta a Pesquisa Pública é a própria
// pessoa, no site oficial, sem login. O app só recebe documento público.
export const PESQUISA_PUBLICA_SEI_IFS =
  'https://sei.ifs.edu.br/sei/modulos/pesquisa/md_pesq_processo_pesquisar.php?acao_externa=protocolo_pesquisar&acao_origem_externa=protocolo_pesquisar&id_orgao_acesso_externo=0';

// Formato NUP: 00000.000000/0000-00 (ex.: 23060.000000/2026-00)
export function formatarNup(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 17);
  let out = d.slice(0, 5);
  if (d.length > 5) out += '.' + d.slice(5, 11);
  if (d.length > 11) out += '/' + d.slice(11, 15);
  if (d.length > 15) out += '-' + d.slice(15, 17);
  return out;
}

export function nupValido(valor: string): boolean {
  return /^\d{5}\.\d{6}\/\d{4}-\d{2}$/.test(valor.trim());
}

interface Props {
  onIrParaEnvio: () => void;
}

export function GuidedProcessLookup({ onIrParaEnvio }: Props) {
  const [numero, setNumero] = useState('');
  const [tocou, setTocou] = useState(false);
  const valido = useMemo(() => nupValido(numero), [numero]);
  const mostrarErro = tocou && numero.length > 0 && !valido;

  return (
    <section
      aria-label="Conferir pelo número do processo"
      className="bg-[#141414] text-white p-5 sm:p-6 rounded-3xl shadow-lg border border-white/10 space-y-5 flex-1 w-full"
    >
      <div>
        <p className="text-sm font-black uppercase tracking-[0.18em] text-[#00FF00]">Não tem o PDF?</p>
        <h3 className="mt-1.5 text-2xl font-black tracking-tight leading-tight">
          Busque pelo número do processo
        </h3>
        <p className="text-base text-white/85 mt-2 leading-relaxed max-w-3xl">
          Você não precisa enviar o processo inteiro da sua conta do SEI. Busque só a
          parte pública, no site oficial, e traga o arquivo para cá. Este app não entra
          no SEI por você.
        </p>
      </div>

      <div className="space-y-2 max-w-xl">
        <label htmlFor="numero-processo" className="block text-base font-bold">
          Número do processo
        </label>
        <input
          id="numero-processo"
          inputMode="numeric"
          autoComplete="off"
          placeholder="23060.000000/2026-00"
          value={numero}
          onChange={(e) => setNumero(formatarNup(e.target.value))}
          onBlur={() => setTocou(true)}
          aria-invalid={mostrarErro}
          aria-describedby="numero-processo-ajuda"
          className={`w-full rounded-xl border-2 bg-white text-black px-4 py-3 text-lg font-mono outline-none focus:ring-4 ${
            mostrarErro
              ? 'border-red-500 focus:ring-red-500/40'
              : valido
                ? 'border-[#00FF00] focus:ring-[#00FF00]/40'
                : 'border-white/30 focus:ring-white/40'
          }`}
        />
        <p id="numero-processo-ajuda" className="text-sm text-white/75 leading-relaxed">
          {mostrarErro
            ? 'Confira o número: ele tem este formato — 23060.000000/2026-00.'
            : valido
              ? 'Número no formato certo ✓ Agora siga os passos abaixo.'
              : 'Digite só os números; a pontuação entra sozinha. Exemplo: 23060.000000/2026-00.'}
        </p>
      </div>

      <ol className="space-y-4 text-base leading-relaxed">
        <li className="flex gap-3">
          <span className="shrink-0 w-8 h-8 rounded-full bg-[#00FF00] text-black font-black flex items-center justify-center">1</span>
          <div>
            <strong>Abra a Pesquisa Pública do SEI/IFS</strong> em uma nova aba, digite o
            número do processo{valido ? <> (<span className="font-mono">{numero}</span>)</> : ''} e
            resolva o código de confirmação lá, no site oficial. Não precisa de login.
            <div className="mt-2">
              <a
                href={PESQUISA_PUBLICA_SEI_IFS}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#00FF00] text-black font-black px-4 py-3 min-h-[48px] text-base hover:brightness-110 active:scale-[0.98] transition"
              >
                Abrir a Pesquisa Pública do SEI/IFS <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </li>
        <li className="flex gap-3">
          <span className="shrink-0 w-8 h-8 rounded-full bg-[#00FF00] text-black font-black flex items-center justify-center">2</span>
          <div>
            <strong>Baixe só os documentos públicos.</strong> Documento com cadeado{' '}
            <Lock className="inline w-4 h-4 align-text-bottom" /> é restrito: ele não abre
            na Pesquisa Pública e não deve vir para cá. Não baixe o PDF de dentro da sua
            conta do SEI.
          </div>
        </li>
        <li className="flex gap-3">
          <span className="shrink-0 w-8 h-8 rounded-full bg-[#00FF00] text-black font-black flex items-center justify-center">3</span>
          <div>
            <strong>Volte aqui e envie o PDF público</strong> na área de envio logo abaixo
            (ou cole o texto dos documentos públicos). Depois clique em “Conferir o
            processo”.
            <div className="mt-2">
              <button
                type="button"
                onClick={onIrParaEnvio}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-white/40 text-white font-bold px-4 py-3 min-h-[48px] text-base hover:bg-white/10 active:scale-[0.98] transition"
              >
                Ir para a área de envio <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </li>
      </ol>

    </section>
  );
}

// Avisos em faixa larga, fora da coluna estreita do fluxo guiado: título em
// uma linha, alinhado à esquerda, sem quebrar palavra por palavra.
export function AvisosFluxoGuiado() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-2xl border border-amber-400/50 bg-[#1A1608] p-5 text-base leading-relaxed text-white">
        <p className="font-black flex items-start gap-2.5 text-left text-amber-300">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>Não envie documento restrito</span>
        </p>
        <p className="mt-1.5 text-white/90">
          Nada de PDF baixado logado no SEI, nem documento restrito ou sigiloso. Só a
          parte pública, baixada sem login.
        </p>
      </div>
      <div className="rounded-2xl border border-white/15 bg-[#141414] p-5 text-base leading-relaxed text-white">
        <p className="font-black flex items-start gap-2.5 text-left">
          <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-[#00FF00]" />
          <span>Pode dar “Falta conferir ?”</span>
        </p>
        <p className="mt-1.5 text-white/90">
          Como só vemos a parte pública, o que estiver em documento restrito aparece
          como pendência para você conferir no SEI. Isso é o sistema sendo honesto,
          não um defeito.
        </p>
      </div>
    </div>
  );
}
