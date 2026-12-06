import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { ComplianceCheckResult } from '../manuscript/compliance';

interface ComplianceAuditViewProps {
  checks: ComplianceCheckResult[];
}

export const ComplianceAuditView: React.FC<ComplianceAuditViewProps> = ({ checks }) => {
  const passCount = checks.filter((c) => c.status === 'pass').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const failCount = checks.filter((c) => c.status === 'fail').length;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5DFD5] pb-4">
        <p className="text-xs text-[#57534E]">
          Validación contra Normas para Autores Rev. Fac. Ing. UCV (Versión 2026-1) + Auditoría Científica y de Firmware
        </p>
        <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917] mt-1">
          Matriz de Cumplimiento Editorial y Rigor Técnico
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E5DFD5] p-4">
          <p className="text-xs text-[#57534E]">Criterios aprobados</p>
          <p className="mt-1 text-2xl font-semibold text-[#14532D] tabular-nums">
            {passCount} / {checks.length}
          </p>
          <p className="mt-0.5 text-xs text-[#78716C]">Reglamento UCV + correcciones científicas</p>
        </div>
        <div className="bg-white border border-[#E5DFD5] p-4">
          <p className="text-xs text-[#57534E]">Avisos de portada</p>
          <p className="mt-1 text-2xl font-semibold text-[#92400E] tabular-nums">{warnCount}</p>
          <p className="mt-0.5 text-xs text-[#78716C]">Verificación de correos y ORCID</p>
        </div>
        <div className="bg-white border border-[#E5DFD5] p-4">
          <p className="text-xs text-[#57534E]">Infracciones críticas</p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums ${
              failCount === 0 ? 'text-[#14532D]' : 'text-[#9A3412]'
            }`}
          >
            {failCount}
          </p>
          <p className="mt-0.5 text-xs text-[#78716C]">
            {failCount === 0 ? 'Manuscrito listo para exportación .docx' : 'Requiere revisión'}
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E5DFD5] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E5DFD5] bg-[#FAF9F6] text-[#57534E]">
              <th className="py-3 px-4 font-semibold">Sección</th>
              <th className="py-3 px-4 font-semibold">Referencia</th>
              <th className="py-3 px-4 font-semibold">Criterio auditado</th>
              <th className="py-3 px-4 font-semibold text-right">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE4]">
            {checks.map((check) => (
              <tr key={check.id} className="align-top hover:bg-[#FCFBF8]">
                <td className="py-3.5 px-4 font-medium text-[#1C1917] whitespace-nowrap">
                  {check.category}
                </td>
                <td className="py-3.5 px-4 font-code text-[11px] text-[#57534E] whitespace-nowrap">
                  {check.ruleRef}
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-[#1C1917]">{check.title}</p>
                  <p className="mt-1 text-[#57534E] leading-relaxed">{check.detail}</p>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  {check.status === 'pass' && (
                    <span className="inline-flex items-center gap-1 text-[#14532D] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Conforme
                    </span>
                  )}
                  {check.status === 'warn' && (
                    <span className="inline-flex items-center gap-1 text-[#92400E] font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Revisar
                    </span>
                  )}
                  {check.status === 'fail' && (
                    <span className="inline-flex items-center gap-1 text-[#9A3412] font-semibold">
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Error
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
