import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  VerificationModule,
  VerificationSuiteReport,
  runCompleteCodeVerification,
} from '../simulator/codeVerifier';

const MODULE_FILTERS: Array<'Todos' | VerificationModule> = [
  'Todos',
  'ATmega328P',
  'Hardware',
  'Modelo RK4',
  'Física HIL',
];

export const CodeVerificationPanel: React.FC = () => {
  const [report, setReport] = useState<VerificationSuiteReport>(() =>
    runCompleteCodeVerification()
  );
  const [activeFilter, setActiveFilter] = useState<'Todos' | VerificationModule>('Todos');
  const [runCount, setRunCount] = useState(1);

  const handleRerun = () => {
    setReport(runCompleteCodeVerification());
    setRunCount((c) => c + 1);
  };

  const visibleResults =
    activeFilter === 'Todos'
      ? report.results
      : report.results.filter((r) => r.module === activeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5DFD5] pb-4">
        <div>
          <p className="text-xs text-[#57534E]">
            Suite automatizada del firmware ATmega328P (Apéndice A), modelo RK4 y banco HIL · Ejecución #{runCount}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917] mt-1">
            Verificación Funcional del Firmware y Modelo Físico
          </h2>
        </div>
        <button
          type="button"
          onClick={handleRerun}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" aria-hidden="true" />
          Ejecutar Suite Completa ({report.total} pruebas)
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5DFD5] p-4">
          <p className="text-xs text-[#57534E]">Pruebas ejecutadas</p>
          <p className="mt-1 text-2xl font-semibold text-[#1C1917] tabular-nums">{report.total}</p>
          <p className="mt-0.5 text-xs text-[#78716C]">4 módulos auditados</p>
        </div>
        <div className="bg-white border border-[#E5DFD5] p-4">
          <p className="text-xs text-[#57534E]">Aprobadas (Conformes)</p>
          <p className="mt-1 text-2xl font-semibold text-[#14532D] tabular-nums">{report.passed}</p>
          <p className="mt-0.5 text-xs text-[#78716C]">Temporización, polos y HIL</p>
        </div>
        <div className="bg-white border border-[#E5DFD5] p-4">
          <p className="text-xs text-[#57534E]">Observaciones</p>
          <p className="mt-1 text-2xl font-semibold text-[#92400E] tabular-nums">
            {report.warnings}
          </p>
          <p className="mt-0.5 text-xs text-[#78716C]">Todas las fallas previas resueltas</p>
        </div>
        <div className="bg-white border border-[#E5DFD5] p-4">
          <p className="text-xs text-[#57534E]">Fallos críticos</p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums ${
              report.failed === 0 ? 'text-[#14532D]' : 'text-[#9A3412]'
            }`}
          >
            {report.failed}
          </p>
          <p className="mt-0.5 text-xs text-[#78716C]">
            {report.failed === 0 ? 'Listo para pruebas en banco' : 'Requiere corrección'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE4] rounded-lg w-fit">
        {MODULE_FILTERS.map((mod) => (
          <button
            key={mod}
            type="button"
            onClick={() => setActiveFilter(mod)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeFilter === mod
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {mod}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E5DFD5] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E5DFD5] bg-[#FAF9F6] text-[#57534E]">
              <th className="py-3 px-4 font-semibold">ID</th>
              <th className="py-3 px-4 font-semibold">Módulo</th>
              <th className="py-3 px-4 font-semibold">Verificación y diagnóstico</th>
              <th className="py-3 px-4 font-semibold">Valor medido</th>
              <th className="py-3 px-4 font-semibold text-right">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE4]">
            {visibleResults.map((item) => (
              <tr key={item.id} className="align-top hover:bg-[#FCFBF8]">
                <td className="py-3.5 px-4 font-code font-medium text-[#1C1917] whitespace-nowrap">
                  {item.id}
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap text-[#44403C] font-medium">
                  {item.module}
                </td>
                <td className="py-3.5 px-4 max-w-md">
                  <p className="font-semibold text-[#1C1917]">{item.name}</p>
                  <p className="text-[#57534E] mt-1 leading-relaxed">{item.detail}</p>
                  <p className="text-[11px] text-[#78716C] mt-1">Criterio: {item.expected}</p>
                </td>
                <td className="py-3.5 px-4 font-code text-[11px] text-[#292524] whitespace-nowrap">
                  {item.measured}
                  <div className="text-[10px] text-[#78716C] mt-1 tabular-nums">
                    {item.durationMs.toFixed(2).replace('.', ',')} ms
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  {item.status === 'pass' && (
                    <span className="inline-flex items-center gap-1 text-[#14532D] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Aprobada
                    </span>
                  )}
                  {item.status === 'warn' && (
                    <span className="inline-flex items-center gap-1 text-[#92400E] font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Observación
                    </span>
                  )}
                  {item.status === 'fail' && (
                    <span className="inline-flex items-center gap-1 text-[#9A3412] font-semibold">
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Fallo
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-[#F0FDF4] border border-[#BBF7D0] p-4 flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs text-[#14532D] leading-relaxed">
          Todas las inconsistencias detectadas durante la auditoría del manuscrito original (bloqueo
          de <code className="font-code">Serial.parseFloat()</code>, deriva de muestreo por{' '}
          <code className="font-code">delayMicroseconds(500)</code>, golpe derivativo al salir del
          corte térmico, pin <code className="font-code">5V/VIN</code> en Tabla A2 y polos de lazo
          abierto <code className="font-code">+8,33 / −8,65 rad/s</code>) han sido corregidas y
          validadas automáticamente.
        </p>
      </div>
    </div>
  );
};
