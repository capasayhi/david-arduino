import React from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Cpu,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import {
  AuthorMetadata,
  ExperimentalSlotsState,
  PrivateReferenceNote,
} from '../manuscript/data';
import { sanitizeUcvFilename } from '../manuscript/compliance';

interface ManuscriptSidebarProps {
  mode: 'public' | 'author';
  metadata: AuthorMetadata;
  onChangeMetadata: (next: AuthorMetadata) => void;
  experimentalSlots: ExperimentalSlotsState;
  privateReferences?: PrivateReferenceNote[];
}

const PUBLIC_TOC_ITEMS = [
  { id: 'portada', label: 'Portada y resumen' },
  { id: 'introduccion', label: '1. Introducción' },
  { id: 'met-2-1', label: '2.1 Planta y placa HCNT (Fig. 1)' },
  { id: 'met-2-2', label: '2.2 Modelado y Earnshaw' },
  { id: 'met-2-3', label: '2.3 Hardware 4PDT (Fig. 2–3)' },
  { id: 'met-2-4', label: '2.4 Controlador PID + GS' },
  { id: 'met-2-5', label: '2.5 Simulación RK4' },
  { id: 'res-3-1', label: '3.1 Polos y cuadratura (Fig. 4)' },
  { id: 'res-3-2', label: '3.2 Transitorio RK4 (Fig. 5)' },
  { id: 'res-3-3', label: '3.3 Prototipo y protocolo' },
  { id: 'discusion', label: '4. Discusión' },
  { id: 'conclusiones', label: '5. Conclusiones' },
  { id: 'declaraciones', label: 'Recomendaciones y agradecimientos' },
  { id: 'abreviaturas', label: 'Abreviaturas y Nomenclatura' },
  { id: 'apendice-a', label: 'Apéndice A (BOM, Pines, C++)' },
  { id: 'referencias', label: 'Referencias' },
];

const AUTHOR_TOC_ITEMS = [
  { id: 'portada', label: 'Portada y autores' },
  { id: 'resumen', label: 'Resumen y Abstract' },
  { id: 'introduccion', label: '1. Introducción' },
  { id: 'met-2-1', label: '2.1 Planta y placa HCNT (Fig. 1)' },
  { id: 'met-2-2', label: '2.2 Modelado y Earnshaw' },
  { id: 'met-2-3', label: '2.3 Hardware 4PDT (Fig. 2–3)' },
  { id: 'met-2-4', label: '2.4 Controlador PID + GS' },
  { id: 'met-2-5', label: '2.5 Simulación RK4' },
  { id: 'res-3-1', label: '3.1 Polos y cuadratura (Fig. 4)' },
  { id: 'res-3-2', label: '3.2 Transitorio RK4 (Fig. 5)' },
  { id: 'res-3-3', label: '3.3 Banco experimental (Fig. 6–7)' },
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
  metadata,
  onChangeMetadata,
  experimentalSlots,
  privateReferences = [],
}) => {
  const isAuthor = mode === 'author';
  const tocItems = isAuthor ? AUTHOR_TOC_ITEMS : PUBLIC_TOC_ITEMS;
  const filename = isAuthor ? sanitizeUcvFilename(metadata) : '';
  const uploadedCount =
    (experimentalSlots.fig6BenchPhoto ? 1 : 0) +
    (experimentalSlots.fig7SerialPlotter ? 1 : 0);

  return (
    <aside className="space-y-5">
      {/* Navegación rápida del documento */}
      <div className="bg-white border border-[#E5DFD5] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2.5 border-b border-[#EFECE4]">
          <FileText className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
          Índice del Documento
        </div>
        <nav
          aria-label="Índice del artículo"
          className="mt-2.5 space-y-0.5 max-h-[300px] overflow-y-auto pr-1"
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

      {/* Vista pública: ficha técnica concisa (cero información sensible ni menciones a normativa/exportación) */}
      {!isAuthor && (
        <div className="bg-white border border-[#E5DFD5] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2 border-b border-[#EFECE4]">
            <Cpu className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
            Ficha Técnica
          </div>
          <dl className="text-xs space-y-2 text-[#44403C]">
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Planta</dt>
              <dd className="font-medium text-right text-[#1C1917]">HCNT-SIM-E-B-V1.1</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Controlador</dt>
              <dd className="font-medium text-right text-[#1C1917]">ATmega328P · 16 MHz</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#78716C]">Potencia</dt>
              <dd className="font-medium text-right text-[#1C1917]">L298N · Selector 4PDT</dd>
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
          {/* Estado de figuras reales y espacios reservados */}
          <div className="bg-white border border-[#E5DFD5] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] pb-2 border-b border-[#EFECE4]">
              <ImageIcon className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
              Figuras del Documento
            </div>
            <div className="text-xs space-y-1.5 text-[#44403C]">
              <div className="flex items-center justify-between">
                <span>Figuras 1–5 (base)</span>
                <span className="inline-flex items-center gap-1 text-[#14532D] font-medium tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  5/5 PNG
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Figuras 6–7 (banco lab.)</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                    uploadedCount === 2 ? 'text-[#14532D]' : 'text-[#92400E]'
                  }`}
                >
                  {uploadedCount === 2 ? (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {uploadedCount}/2 cargadas
                </span>
              </div>
            </div>
            <p className="text-[11px] text-[#78716C] leading-relaxed">
              Sube las fotografías reales en la{' '}
              <a href="#res-3-3" className="text-[#1E3A8A] underline">
                Sección 3.3
              </a>{' '}
              o genera el paquete completo (.zip) con los recuadros listos para completar en Word.
            </p>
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
              )}

              <label className="block">
                <span className="text-[#57534E] font-medium">Código ORCID</span>
                <input
                  type="text"
                  value={metadata.orcid}
                  onChange={(e) => onChangeMetadata({ ...metadata, orcid: e.target.value })}
                  placeholder="0000-0002-1825-0097"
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
