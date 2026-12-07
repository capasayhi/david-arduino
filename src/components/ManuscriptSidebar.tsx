import React from 'react';
import {
  Bookmark,
  CheckCircle2,
  Cpu,
  FileCheck2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
} from 'lucide-react';
import {
  AuthorMetadata,
  ExperimentalSlotsState,
  PrivateReferenceNote,
} from '../manuscript/data';
import { OFFICIAL_RECAUDOS, ReportDocumentId } from '../manuscript/officialDocs';
import { sanitizeUcvFilename } from '../manuscript/compliance';

interface ManuscriptSidebarProps {
  mode: 'public' | 'author';
  activeDoc: ReportDocumentId;
  onSelectDoc: (doc: ReportDocumentId) => void;
  metadata: AuthorMetadata;
  onChangeMetadata: (next: AuthorMetadata) => void;
  experimentalSlots: ExperimentalSlotsState;
  privateReferences?: PrivateReferenceNote[];
}

const PUBLIC_TOC_ITEMS = [
  { id: 'portada-institucional', label: 'Portada institucional UCV' },
  { id: 'portada', label: 'Título bilingüe y resumen' },
  { id: 'introduccion', label: '1. Introducción' },
  { id: 'met-2-1', label: '2.1 Planta y placa HCNT (Fig. 1)' },
  { id: 'met-2-2', label: '2.2 Modelado y Earnshaw' },
  { id: 'met-2-3', label: '2.3 Hardware 4PDT (Fig. 2–3)' },
  { id: 'met-2-4', label: '2.4 Controlador PID + GS' },
  { id: 'met-2-5', label: '2.5 Simulación RK4' },
  { id: 'res-3-1', label: '3.1 Polos y cuadratura (Fig. 4)' },
  { id: 'res-3-2', label: '3.2 Transitorio RK4 (Fig. 5)' },
  { id: 'res-3-3', label: '3.3 CAD 3D y prototipo (Fig. 6–7)' },
  { id: 'discusion', label: '4. Discusión' },
  { id: 'conclusiones', label: '5. Conclusiones' },
  { id: 'declaraciones', label: 'Recomendaciones y agradecimientos' },
  { id: 'abreviaturas', label: 'Abreviaturas y Nomenclatura' },
  { id: 'apendice-a', label: 'Apéndice A (BOM, Pines, C++)' },
  { id: 'referencias', label: 'Referencias' },
];

const AUTHOR_TOC_ITEMS = [
  { id: 'portada-institucional', label: 'Portada institucional UCV' },
  { id: 'portada', label: 'Encabezado y autores' },
  { id: 'resumen', label: 'Resumen y Abstract' },
  { id: 'introduccion', label: '1. Introducción' },
  { id: 'met-2-1', label: '2.1 Planta y placa HCNT (Fig. 1)' },
  { id: 'met-2-2', label: '2.2 Modelado y Earnshaw' },
  { id: 'met-2-3', label: '2.3 Hardware 4PDT (Fig. 2–3)' },
  { id: 'met-2-4', label: '2.4 Controlador PID + GS' },
  { id: 'met-2-5', label: '2.5 Simulación RK4' },
  { id: 'res-3-1', label: '3.1 Polos y cuadratura (Fig. 4)' },
  { id: 'res-3-2', label: '3.2 Transitorio RK4 (Fig. 5)' },
  { id: 'res-3-3', label: '3.3 CAD 3D y banco (Fig. 6–7)' },
  { id: 'discusion', label: '4. Discusión' },
  { id: 'conclusiones', label: '5. Conclusiones' },
  { id: 'declaraciones', label: 'Declaraciones y anexos' },
  { id: 'abreviaturas', label: 'Abreviaturas y Nomenclatura' },
  { id: 'apendice-a', label: 'Apéndice A (BOM, Pines, C++)' },
  { id: 'referencias', label: 'Referencias (APA 7.ª)' },
];

const AREAS: AuthorMetadata['area'][] = [
  'Mecánica',
  'Eléctrica',
  'Cibernética',
  'Civil',
  'Geofísica',
  'Geología',
  'Metalurgia',
  'Minas',
  'Petróleo',
  'Química',
  'Ciencias Aplicadas',
  'Educación y Tecnología',
];

export const ManuscriptSidebar: React.FC<ManuscriptSidebarProps> = ({
  mode,
  activeDoc,
  onSelectDoc,
  metadata,
  onChangeMetadata,
  experimentalSlots,
  privateReferences = [],
}) => {
  const isAuthor = mode === 'author';
  const tocItems = isAuthor ? AUTHOR_TOC_ITEMS : PUBLIC_TOC_ITEMS;
  const filename = isAuthor ? sanitizeUcvFilename(metadata) : '';
  const customOverrideCount =
    (experimentalSlots.fig6BenchPhoto ? 1 : 0) +
    (experimentalSlots.fig7SerialPlotter ? 1 : 0);

  const activeRecaudo = OFFICIAL_RECAUDOS.find((r) => r.id === activeDoc);

  return (
    <aside className="space-y-5">
      {/* Selector de documentos del expediente */}
      <div className="bg-white border border-[#E5DFD5] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2.5 border-b border-[#EFECE4]">
          <FolderOpen className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
          Documentos del Informe
        </div>
        <nav aria-label="Documentos del informe" className="mt-2.5 space-y-1">
          <button
            type="button"
            onClick={() => onSelectDoc('informe')}
            aria-current={activeDoc === 'informe' ? 'page' : undefined}
            className={`w-full flex items-center gap-2 py-1.5 px-2.5 text-left text-xs rounded-xs transition-colors cursor-pointer ${
              activeDoc === 'informe'
                ? 'bg-[#1E3A8A] text-white font-medium'
                : 'text-[#44403C] hover:text-[#1C1917] hover:bg-[#FAF9F6]'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Informe Principal (Portada + Artículo)</span>
          </button>

          {OFFICIAL_RECAUDOS.map((rec) => (
            <button
              key={rec.id}
              type="button"
              onClick={() => onSelectDoc(rec.id)}
              aria-current={activeDoc === rec.id ? 'page' : undefined}
              className={`w-full flex items-center gap-2 py-1.5 px-2.5 text-left text-xs rounded-xs transition-colors cursor-pointer ${
                activeDoc === rec.id
                  ? 'bg-[#1E3A8A] text-white font-medium'
                  : 'text-[#44403C] hover:text-[#1C1917] hover:bg-[#FAF9F6]'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{rec.shortLabel}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Índice del Informe Principal o resumen del recaudo seleccionado */}
      {activeDoc === 'informe' ? (
        <div className="bg-white border border-[#E5DFD5] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2.5 border-b border-[#EFECE4]">
            <FileText className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
            Índice del Documento
          </div>
          <nav
            aria-label="Índice del artículo"
            className="mt-2.5 space-y-0.5 max-h-[280px] overflow-y-auto pr-1"
          >
            {tocItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="block py-1 px-2 text-xs text-[#44403C] hover:text-[#1E3A8A] hover:bg-[#FAF9F6] rounded-xs transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      ) : (
        activeRecaudo && (
          <div className="bg-white border border-[#E5DFD5] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2 border-b border-[#EFECE4]">
              <FileCheck2 className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
              Detalle del Documento
            </div>
            <p className="text-xs text-[#44403C] leading-relaxed">{activeRecaudo.summary}</p>
            <p className="text-[11px] text-[#78716C]">Fecha: {activeRecaudo.dateLine}</p>
          </div>
        )
      )}

      {/* Vista pública: ficha técnica concisa (cero información sensible ni menciones a normativa/exportación) */}
      {!isAuthor && (
        <div className="bg-white border border-[#E5DFD5] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2 border-b border-[#EFECE4]">
            <Cpu className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
            Ficha Técnica
          </div>
          <dl className="text-xs space-y-2 text-[#44403C]">
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Asignatura</dt>
              <dd className="font-medium text-right text-[#1C1917]">Lab. Controles Automáticos</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Profesor</dt>
              <dd className="font-medium text-right text-[#1C1917]">{metadata.professor}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Planta</dt>
              <dd className="font-medium text-right text-[#1C1917]">HCNT-SIM-E-B-V1.1</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Controlador</dt>
              <dd className="font-medium text-right text-[#1C1917]">ATmega328P · L298N · 4PDT</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Frecuencias</dt>
              <dd className="font-code text-right text-[#1C1917] tabular-nums">
                2,0 kHz / 31,37 kHz
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Desempeño GS</dt>
              <dd className="font-code text-right text-[#14532D] tabular-nums">
                M_p 6,0 % · t_s 0,34 s
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* Utilidades y referencias privadas: visibles SOLO con sesión de autor verificada */}
      {isAuthor && (
        <>
          {/* Estado de figuras reales y recaudos */}
          <div className="bg-white border border-[#E5DFD5] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2 border-b border-[#EFECE4]">
              <ImageIcon className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
              Recursos Integrados
            </div>
            <div className="text-xs space-y-1.5 text-[#44403C]">
              <div className="flex items-center justify-between">
                <span>Figuras reales (1–7)</span>
                <span className="inline-flex items-center gap-1 text-[#14532D] font-medium tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  7/7 PNG
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Recaudos firmados</span>
                <span className="inline-flex items-center gap-1 text-[#14532D] font-medium tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  3/3 PDF
                </span>
              </div>
              {customOverrideCount > 0 && (
                <div className="flex items-center justify-between text-[11px] text-[#1E3A8A]">
                  <span>Sustituciones locales Fig. 6–7</span>
                  <span className="tabular-nums">{customOverrideCount}/2</span>
                </div>
              )}
            </div>
          </div>

          {/* Metadatos editables de portada y exportación */}
          <div className="bg-white border border-[#E5DFD5] p-4 space-y-3">
            <div className="text-xs font-semibold text-[#1C1917] pb-2 border-b border-[#EFECE4]">
              Metadatos de Entrega (Editable)
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="block">
                <span className="text-[#57534E] font-medium">Autores (*correspondencia)</span>
                <input
                  type="text"
                  value={metadata.authors}
                  onChange={(e) => onChangeMetadata({ ...metadata, authors: e.target.value })}
                  className="mt-1 w-full px-2.5 py-1.5 border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] rounded-xs text-xs"
                />
              </label>

              <label className="block">
                <span className="text-[#57534E] font-medium">Correo 1.er autor (*)</span>
                <input
                  type="email"
                  value={metadata.email}
                  onChange={(e) => onChangeMetadata({ ...metadata, email: e.target.value })}
                  className="mt-1 w-full px-2.5 py-1.5 border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] rounded-xs text-xs"
                />
              </label>

              {metadata.hasMultipleAuthors && (
                <>
                  <label className="block">
                    <span className="text-[#57534E] font-medium">Correo 2.º autor</span>
                    <input
                      type="email"
                      value={metadata.coauthorEmail}
                      onChange={(e) =>
                        onChangeMetadata({ ...metadata, coauthorEmail: e.target.value })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] rounded-xs text-xs"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[#57534E] font-medium">Correo 3.er autor</span>
                    <input
                      type="email"
                      value={metadata.thirdAuthorEmail}
                      onChange={(e) =>
                        onChangeMetadata({ ...metadata, thirdAuthorEmail: e.target.value })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] rounded-xs text-xs"
                    />
                  </label>
                </>
              )}

              <label className="block">
                <span className="text-[#57534E] font-medium">Código ORCID</span>
                <input
                  type="text"
                  value={metadata.orcid}
                  onChange={(e) => onChangeMetadata({ ...metadata, orcid: e.target.value })}
                  placeholder="0009-0007-0434-1768"
                  className="mt-1 w-full px-2.5 py-1.5 border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] font-code rounded-xs text-xs"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[#57534E] font-medium">Área</span>
                  <select
                    value={metadata.area}
                    onChange={(e) =>
                      onChangeMetadata({
                        ...metadata,
                        area: e.target.value as AuthorMetadata['area'],
                      })
                    }
                    className="mt-1 w-full px-2 py-1.5 border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] rounded-xs text-xs"
                  >
                    {AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[#57534E] font-medium">Año</span>
                  <input
                    type="text"
                    value={metadata.year}
                    onChange={(e) => onChangeMetadata({ ...metadata, year: e.target.value })}
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#D6CFC3] bg-[#FCFBF8] text-[#1C1917] font-code rounded-xs text-xs"
                  />
                </label>
              </div>
            </div>

            <div className="pt-2 border-t border-[#EFECE4]">
              <p className="text-[11px] text-[#78716C]">Archivo Word normalizado:</p>
              <p className="mt-0.5 text-[11px] font-code text-[#1E3A8A] break-all">{filename}</p>
            </div>
          </div>

          {/* Referencias privadas del autor cargadas desde el servidor */}
          {privateReferences.length > 0 && (
            <div className="bg-white border border-[#E5DFD5] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2 border-b border-[#EFECE4]">
                <Bookmark className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
                Referencias Privadas del Autor
              </div>
              <div className="space-y-3">
                {privateReferences.map((note) => (
                  <div key={note.id} className="text-xs">
                    <p className="font-semibold text-[#1C1917]">{note.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#57534E] leading-relaxed">
                      {note.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </aside>
  );
};
