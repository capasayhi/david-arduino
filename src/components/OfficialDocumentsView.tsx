import React, { useState } from 'react';
import { CheckSquare, Download, Loader2 } from 'lucide-react';
import { PROJECT_AUTHORS } from '../manuscript/data';
import {
  CARTA_CONFLICTO_DATA,
  CARTA_ORIGINALIDAD_DATA,
  FORMULARIO_ENTREGA_DATA,
  OFFICIAL_RECAUDOS,
  ReportDocumentId,
} from '../manuscript/officialDocs';

interface OfficialDocumentsViewProps {
  docId: Exclude<ReportDocumentId, 'informe'>;
  mode: 'public' | 'author';
  authToken?: string | null;
}

export const OfficialDocumentsView: React.FC<OfficialDocumentsViewProps> = ({
  docId,
  mode,
  authToken,
}) => {
  const isAuthor = mode === 'author';
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);

  const meta = OFFICIAL_RECAUDOS.find((d) => d.id === docId) ?? OFFICIAL_RECAUDOS[0];

  const handleDownloadPdf = async () => {
    if (!isAuthor || !authToken) return;
    setDownloadingPdf(true);
    setDownloadErr(null);
    try {
      const res = await fetch(`/api/author/recaudos/${encodeURIComponent(meta.pdfFilename)}`, {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`No se pudo descargar el recaudo (${res.status}).`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = meta.pdfFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadErr(err instanceof Error ? err.message : 'Error al descargar el archivo PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const renderSignaturesGrid = () => (
    <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
      {PROJECT_AUTHORS.map((author) => (
        <div key={author.ci} className="flex flex-col items-center">
          <div className="h-16 flex items-end justify-center pb-1">
            <img
              src={author.signatureSrc}
              alt={`Firma autógrafa de ${author.name}`}
              referrerPolicy="no-referrer"
              className="max-h-14 max-w-[140px] w-auto object-contain mix-blend-multiply"
            />
          </div>
          <div className="w-44 border-t border-black pt-1.5 text-[10.5pt] leading-snug">
            <p className="font-bold text-[#111111]">{author.name}</p>
            <p className="italic text-[#292524]">{author.shortRole}</p>
            <p className="text-[#111111]">C.I.: {author.ci}</p>
            {isAuthor && (
              <>
                <p className="text-[9.5pt] text-[#292524] break-all">{author.email}</p>
                {author.orcid && (
                  <p className="text-[9pt] text-[#1E3A8A]">ORCID: {author.orcid}</p>
                )}
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <article
      className="bg-white border border-[#DED8CE] shadow-xs max-w-[816px] mx-auto px-7 sm:px-14 py-10 sm:py-14 text-[#111111]"
      style={{ fontFamily: "'Times New Roman', 'Liberation Serif', Times, Georgia, serif" }}
      data-testid={`official-doc-${docId}`}
    >
      {/* Author-only PDF download strip (strictly hidden in Public Professor View) */}
      {isAuthor && (
        <div className="mb-6 pb-3 border-b border-[#EFECE4] flex flex-wrap items-center justify-between gap-3 font-sans">
          <p className="text-xs text-[#57534E]">
            Recaudo oficial firmado · <span className="font-code text-[#1C1917]">{meta.pdfFilename}</span>
          </p>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E3A8A] bg-[#FAF9F6] border border-[#D6CFC3] hover:bg-[#EFECE4] rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            {downloadingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Descargar PDF original
          </button>
          {downloadErr && (
            <p role="alert" className="w-full text-xs text-[#9A3412]">
              {downloadErr}
            </p>
          )}
        </div>
      )}

      {/* Encabezado institucional del documento */}
      <header className="text-center pb-3 border-b-[1.5px] border-black">
        <p className="text-[12pt] font-bold tracking-wide">{meta.headerInstitution}</p>
        <h1 className="mt-1 text-[12pt] font-bold tracking-wide">{meta.headerTitle}</h1>
      </header>

      {/* 1. FORMULARIO DE ENTREGA */}
      {docId === 'formulario_entrega' && (
        <div className="mt-6 space-y-6 text-[11pt] leading-[1.35]">
          <section>
            <h2 className="text-[11.5pt] font-bold mb-2.5">1. Datos generales de la contribución</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-black text-[10.5pt] leading-snug">
                <thead>
                  <tr className="bg-[#F5F2EB]">
                    <th className="border border-black py-1.5 px-2.5 text-left font-bold w-[30%]">
                      Campo
                    </th>
                    <th className="border border-black py-1.5 px-2.5 text-left font-bold">
                      Información del manuscrito
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {FORMULARIO_ENTREGA_DATA.generalFields.map((row) => (
                    <tr key={row.field}>
                      <td className="border border-black py-1.5 px-2.5 font-bold align-top">
                        {row.field}
                      </td>
                      <td className="border border-black py-1.5 px-2.5 align-top">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-[11.5pt] font-bold mb-2.5">
              2. Identificación de los autores y afiliación institucional
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-black text-[10.5pt] leading-snug">
                <thead>
                  <tr className="bg-[#F5F2EB]">
                    <th className="border border-black py-1.5 px-2.5 text-left font-bold">Rol</th>
                    <th className="border border-black py-1.5 px-2.5 text-left font-bold">
                      Nombre y Apellido
                    </th>
                    <th className="border border-black py-1.5 px-2.5 text-left font-bold">C.I.</th>
                    {isAuthor && (
                      <th className="border border-black py-1.5 px-2.5 text-left font-bold">
                        Correo electrónico / ORCID
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {PROJECT_AUTHORS.map((author) => (
                    <tr key={author.ci}>
                      <td className="border border-black py-1.5 px-2.5 align-top">{author.role}</td>
                      <td className="border border-black py-1.5 px-2.5 align-top font-medium">
                        {author.name}
                      </td>
                      <td className="border border-black py-1.5 px-2.5 align-top whitespace-nowrap">
                        {author.ci}
                      </td>
                      {isAuthor && (
                        <td className="border border-black py-1.5 px-2.5 align-top">
                          <div>{author.email}</div>
                          {author.orcid && (
                            <div className="text-[9.5pt] text-[#1E3A8A]">
                              ORCID: https://orcid.org/{author.orcid}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[10.5pt] text-justify">
              <strong className="font-bold">Afiliación institucional (todos los autores):</strong>{' '}
              {FORMULARIO_ENTREGA_DATA.affiliationLine}
            </p>
          </section>

          <section>
            <h2 className="text-[11.5pt] font-bold mb-2.5">
              3. Lista de verificación de recaudos del envío
            </h2>
            <ul className="space-y-1.5 text-[10.5pt] text-justify">
              {FORMULARIO_ENTREGA_DATA.checklistItems.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckSquare
                    className="w-4 h-4 text-[#1C1917] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <p className="text-[10.5pt] font-bold sm:w-52">
              Firma del autor de correspondencia:
            </p>
            <div className="flex-1 flex flex-col items-center">
              <img
                src={PROJECT_AUTHORS[0].signatureSrc}
                alt={`Firma autógrafa de ${PROJECT_AUTHORS[0].name}`}
                referrerPolicy="no-referrer"
                className="max-h-16 w-auto object-contain mix-blend-multiply mb-1"
              />
              <div className="w-72 border-t border-black pt-1.5 text-center text-[10.5pt] italic">
                <p>
                  {PROJECT_AUTHORS[0].name} — C.I. {PROJECT_AUTHORS[0].ci}
                </p>
                {isAuthor && <p>{PROJECT_AUTHORS[0].email}</p>}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* 2. CARTA DE ORIGINALIDAD */}
      {docId === 'carta_originalidad' && (
        <div className="mt-6 space-y-5 text-[11.5pt] leading-[1.4]">
          <p className="text-right">{meta.dateLine}</p>

          <div className="leading-snug">
            {CARTA_ORIGINALIDAD_DATA.recipientLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>

          <p>
            <strong className="font-bold">Asunto:</strong> {CARTA_ORIGINALIDAD_DATA.subject}
          </p>

          <div className="space-y-3.5 text-justify">
            {CARTA_ORIGINALIDAD_DATA.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          <p className="pt-2">Atentamente,</p>

          {renderSignaturesGrid()}
        </div>
      )}

      {/* 3. CARTA DE DECLARACIÓN DE CONFLICTO DE INTERESES */}
      {docId === 'carta_conflicto' && (
        <div className="mt-6 space-y-5 text-[11.5pt] leading-[1.4]">
          <p className="text-right">{meta.dateLine}</p>

          <div className="leading-snug">
            {CARTA_CONFLICTO_DATA.recipientLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>

          <p>
            <strong className="font-bold">Asunto:</strong> {CARTA_CONFLICTO_DATA.subject}
          </p>

          <p className="text-justify">{CARTA_CONFLICTO_DATA.introParagraph}</p>

          <p className="text-justify">{CARTA_CONFLICTO_DATA.leadIn}</p>

          <ul className="list-disc pl-6 space-y-2.5 text-justify">
            {CARTA_CONFLICTO_DATA.bullets.map((b) => (
              <li key={b.label}>
                <strong className="font-bold">{b.label}</strong> {b.text}
              </li>
            ))}
          </ul>

          <p className="pt-2">Atentamente,</p>

          {renderSignaturesGrid()}
        </div>
      )}
    </article>
  );
};
