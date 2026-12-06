import React, { useState } from 'react';
import { Check, Copy, Download, ShieldCheck } from 'lucide-react';
import { CODE_APPENDICES, CodeAppendix } from '../manuscript/codeAppendices';

interface CodeAppendicesViewProps {
  mode: 'public' | 'author';
}

export const CodeAppendicesView: React.FC<CodeAppendicesViewProps> = ({ mode }) => {
  const isAuthor = mode === 'author';
  const [selectedId, setSelectedId] = useState<CodeAppendix['id']>('A');
  const [copied, setCopied] = useState(false);

  const active = CODE_APPENDICES.find((a) => a.id === selectedId) ?? CODE_APPENDICES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback silently ignored
    }
  };

  const handleDownload = () => {
    if (!isAuthor) return;
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = active.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E5DFD5] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#57534E]">
            {isAuthor
              ? 'Código fuente auditado del proyecto (ATmega328P + verificador RK4)'
              : 'Implementación del controlador digital ATmega328P y modelo numérico RK4'}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917] mt-1">
            {isAuthor
              ? 'Apéndice A (Firmware C++) y Verificador Numérico RK4'
              : 'Código Fuente del Controlador y Simulación RK4'}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 bg-[#EFECE4] p-1 rounded-lg w-fit">
          {CODE_APPENDICES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                selectedId === item.id
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {item.id === 'A' ? 'Firmware ATmega328P' : 'Simulación RK4 (Python)'}
            </button>
          ))}
        </div>
      </div>

      {/* Notas técnicas internas visibles únicamente en Modo Autor */}
      {isAuthor && active.id === 'A' && (
        <div className="bg-[#FAF7F0] border border-[#D9C7A3] p-4 flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-[#44403C] leading-relaxed">
            <strong className="text-[#1C1917]">Notas técnicas del autor:</strong>{' '}
            lazo determinista mediante <code className="font-code">micros()</code> + preescalador
            ADC 32 (<code className="font-code">ADCSRA = (ADCSRA &amp; 0xF8) | 0x05</code>) para
            garantizar <em>T</em><sub>s</sub> = 0,50 ms y <em>ω</em> = 2,5 rad/s, búfer serial no
            bloqueante y protección de compilación para placa ATmega328P (Arduino Uno/Nano).
          </div>
        </div>
      )}

      <div className="bg-white border border-[#E5DFD5]">
        <div className="px-4 py-3 border-b border-[#EFECE4] flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F6]">
          <div>
            <p className="text-xs font-semibold text-[#1C1917]">{active.title}</p>
            <p className="text-[11px] text-[#57534E] mt-0.5">
              {active.filename} · {active.languageLabel}
            </p>
          </div>
          {isAuthor && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#D6CFC3] hover:bg-[#EFECE4] text-[#1C1917] rounded-md cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copiar código
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1E3A8A] hover:bg-[#172E6E] text-white rounded-md cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Descargar archivo
              </button>
            </div>
          )}
        </div>

        <p className="px-4 py-2.5 text-xs text-[#57534E] border-b border-[#EFECE4]">
          {active.description}
        </p>

        <pre className="p-4 text-[11.5px] leading-[1.45] font-code overflow-x-auto bg-[#0F141C] text-[#E2E8F0] max-h-[580px]">
          <code>{active.code}</code>
        </pre>
      </div>
    </div>
  );
};
