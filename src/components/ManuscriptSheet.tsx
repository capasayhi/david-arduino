import React from 'react';
import { ImagePlus, RotateCcw } from 'lucide-react';
import {
  ABBREVIATIONS,
  AuthorMetadata,
  COVER_LOGOS,
  ExperimentalSlotsState,
  GREEK_SYMBOLS,
  MANUSCRIPT_ABSTRACT,
  MANUSCRIPT_FIGURES,
  MANUSCRIPT_PROSE,
  MANUSCRIPT_TITLES,
  NOMENCLATURE,
  PROJECT_AUTHORS,
  REFERENCES,
  SUBSCRIPTS,
  TABLE_1_SPECS,
  TABLE_2_SIM_METRICS,
  TABLE_3_PROTOCOL,
  TABLE_A1_BOM,
  TABLE_A2_PINOUT,
  TableData,
  UploadedBenchImage,
} from '../manuscript/data';
import { ATMEGA328P_FIRMWARE_CODE } from '../manuscript/codeAppendices';

interface ManuscriptSheetProps {
  mode: 'public' | 'author';
  metadata: AuthorMetadata;
  experimentalSlots: ExperimentalSlotsState;
  onUploadSlotImage: (
    slotKey: keyof ExperimentalSlotsState,
    image: UploadedBenchImage | null
  ) => void;
  privateUseIaDeclaration?: string;
}

/**
 * Renderiza referencias APA 7.ª con soporte seguro para segmentos en cursiva (<em>...</em>)
 * sin recurrir a inyección HTML cruda.
 */
function renderApaSafely(apaHtml: string): React.ReactNode[] {
  const decoded = apaHtml.replace(/&amp;/g, '&');
  const segments = decoded.split(/(<em>.*?<\/em>)/g);
  return segments.map((seg, idx) => {
    const emMatch = /^<em>(.*)<\/em>$/.exec(seg);
    if (emMatch) {
      return (
        <em key={idx} className="italic">
          {emMatch[1]}
        </em>
      );
    }
    return <React.Fragment key={idx}>{seg}</React.Fragment>;
  });
}

const UcvTable: React.FC<{ data: TableData }> = ({ data }) => (
  <div id={data.id} className="my-5 scroll-mt-24">
    <p className="text-center text-[10pt] leading-snug mb-1.5">
      <strong className="font-bold">{data.label}.</strong> {data.title}
    </p>
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[10pt] leading-snug">
        <thead>
          <tr className="border-t-[1.5px] border-b-[1.5px] border-black">
            {data.headers.map((h) => (
              <th key={h} className="py-1.5 px-2 text-center font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="border-b-[1.5px] border-black">
          {data.rows.map((row, idx) => (
            <tr key={idx}>
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="py-1.5 px-2 align-top text-left">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {data.note && (
      <p className="mt-1.5 text-[9pt] italic leading-snug text-justify text-[#292524]">
        {data.note}
      </p>
    )}
  </div>
);

interface RealFigureBlockProps {
  figureNumber: number;
  overrideImage?: UploadedBenchImage | null;
  canReplace?: boolean;
  onReplaceFile?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRestoreOriginal?: () => void;
}

const RealFigureBlock: React.FC<RealFigureBlockProps> = ({
  figureNumber,
  overrideImage,
  canReplace = false,
  onReplaceFile,
  onRestoreOriginal,
}) => {
  const fig = MANUSCRIPT_FIGURES.find((f) => f.number === figureNumber);
  if (!fig) return null;
  const dotIdx = fig.caption.indexOf('.');
  const prefix = dotIdx > 0 ? fig.caption.slice(0, dotIdx + 1) : '';
  const rest = dotIdx > 0 ? fig.caption.slice(dotIdx + 1) : fig.caption;
  const imgSrc = overrideImage ? overrideImage.dataUrl : fig.src;

  return (
    <figure id={fig.id} className="my-6 scroll-mt-24">
      <div className="border border-[#E5DFD5] bg-white p-2">
        {canReplace && onReplaceFile && (
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#EFECE4] font-sans text-xs">
            <span className="text-[11px] text-[#57534E]">
              {overrideImage
                ? `Imagen personalizada (${overrideImage.filename})`
                : fig.sourceNote}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <label className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-[#FAF9F6] border border-[#DED8CE] hover:bg-[#EFECE4] rounded-xs cursor-pointer text-[#1C1917]">
                <ImagePlus className="w-3 h-3" aria-hidden="true" />
                Reemplazar
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={onReplaceFile}
                  className="hidden"
                />
              </label>
              {overrideImage && onRestoreOriginal && (
                <button
                  type="button"
                  onClick={onRestoreOriginal}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#1E3A8A] bg-[#FAF9F6] border border-[#DED8CE] hover:bg-[#EFECE4] rounded-xs cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Restaurar oficial
                </button>
              )}
            </div>
          </div>
        )}
        <div className="flex justify-center">
          <img
            src={imgSrc}
            alt={fig.alt}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[430px] w-auto h-auto object-contain"
          />
        </div>
      </div>
      <figcaption className="mt-2 text-center text-[10pt] leading-snug text-[#111111]">
        <strong className="font-bold">{prefix}</strong>
        {rest}
      </figcaption>
    </figure>
  );
};

export const ManuscriptSheet: React.FC<ManuscriptSheetProps> = ({
  mode,
  metadata,
  experimentalSlots,
  onUploadSlotImage,
  privateUseIaDeclaration,
}) => {
  const isAuthor = mode === 'author';
  const showEmails = isAuthor && Boolean(metadata.email);
  const showOrcid = isAuthor && Boolean(metadata.orcid);

  const handleFileSelected = (
    slotKey: keyof ExperimentalSlotsState,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        onUploadSlotImage(slotKey, {
          dataUrl,
          filename: file.name,
          width: img.naturalWidth || 1600,
          height: img.naturalHeight || 1000,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const formattedEmails = [
    metadata.email ? `${metadata.email} (autor de correspondencia)` : '',
    metadata.hasMultipleAuthors && metadata.coauthorEmail ? metadata.coauthorEmail : '',
    metadata.hasMultipleAuthors && metadata.thirdAuthorEmail ? metadata.thirdAuthorEmail : '',
  ]
    .filter(Boolean)
    .join('; ');

  return (
    <article
      className="bg-white border border-[#DED8CE] shadow-xs max-w-[816px] mx-auto px-7 sm:px-14 py-10 sm:py-14 text-[#111111]"
      style={{ fontFamily: "'Times New Roman', 'Liberation Serif', Times, Georgia, serif" }}
      data-testid="manuscript-sheet"
    >
      {/* PORTADA INSTITUCIONAL UCV (Página 1 del informe adjunto) */}
      <section
        id="portada-institucional"
        aria-label="Portada institucional UCV"
        className="scroll-mt-24 pb-12 mb-10 border-b-2 border-dashed border-[#D6CFC3] flex flex-col justify-between min-h-[680px]"
        data-testid="ucv-cover-page"
      >
        {/* Membrete superior con Escudo UCV y Logo Facultad de Ingeniería */}
        <div className="grid grid-cols-[76px_1fr_76px] sm:grid-cols-[96px_1fr_96px] items-center gap-3 sm:gap-5">
          <div className="flex justify-center">
            <img
              src={COVER_LOGOS.ucv.src}
              alt={COVER_LOGOS.ucv.alt}
              referrerPolicy="no-referrer"
              className="w-[70px] sm:w-[88px] h-auto object-contain"
            />
          </div>
          <div className="text-center font-bold text-[11pt] sm:text-[12pt] leading-[1.35] text-[#111111]">
            <p>Universidad Central de Venezuela</p>
            <p>Facultad de Ingeniería</p>
            <p>Escuela de Ingeniería Mecánica</p>
            <p>{metadata.department}</p>
            <p>{metadata.course}</p>
          </div>
          <div className="flex justify-center">
            <img
              src={COVER_LOGOS.fiUcv.src}
              alt={COVER_LOGOS.fiUcv.alt}
              referrerPolicy="no-referrer"
              className="w-[70px] sm:w-[88px] h-auto object-contain"
            />
          </div>
        </div>

        {/* Título central del Proyecto Final */}
        <div className="my-14 text-center px-2">
          <p className="text-[12pt] font-bold tracking-wider uppercase text-[#111111]">
            PROYECTO FINAL
          </p>
          <p className="mt-5 text-[13.5pt] sm:text-[14.5pt] font-bold uppercase leading-[1.45] text-[#111111]">
            {MANUSCRIPT_TITLES.es}
          </p>
        </div>

        {/* Bloque de Profesor y Autores */}
        <div className="flex justify-end px-2 sm:px-6 my-8">
          <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[11.5pt] sm:text-[12pt] leading-[1.45]">
            <span className="font-bold">Profesor:</span>
            <span>{metadata.professor}</span>

            <span className="font-bold pt-1">Realizado por:</span>
            <div className="pt-1 space-y-0.5">
              {PROJECT_AUTHORS.map((author) => (
                <p key={author.ci}>
                  {author.name} — C.I. {author.ci}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* Pie de portada */}
        <div className="pt-10 text-center">
          <p className="text-[12pt] font-bold text-[#111111]">{metadata.dateLabel}</p>
        </div>
      </section>

      {/* ENCABEZADO DEL ARTÍCULO BILINGÜE */}
      <header id="portada" className="text-center pb-5 border-b border-[#E5DFD5] scroll-mt-24">
        <h1 className="text-[14pt] font-bold leading-snug text-[#111111]">
          {MANUSCRIPT_TITLES.es}
        </h1>
        <p className="mt-2 text-[12pt] italic leading-snug text-[#292524]">
          {MANUSCRIPT_TITLES.en}
        </p>

        <div className="mt-4 space-y-1">
          <p className="text-[12pt] font-bold">{metadata.authors}</p>
          <p className="text-[10pt] leading-snug text-[#292524]">{metadata.affiliation}</p>
          {showEmails && (
            <p className="text-[10pt] leading-snug text-[#292524]">
              {metadata.hasMultipleAuthors
                ? `Correos electrónicos: ${formattedEmails}`
                : `Correo electrónico: ${metadata.email}`}
            </p>
          )}
          {showOrcid && (
            <p className="text-[10pt] text-[#1E3A8A]">
              ORCID: https://orcid.org/{metadata.orcid}
            </p>
          )}
        </div>
      </header>

      {/* RESUMEN Y ABSTRACT */}
      <section id="resumen" className="mt-6 scroll-mt-24">
        <h2 className="text-[12pt] font-bold uppercase tracking-wide mb-2">Resumen</h2>
        <p className="text-[12pt] leading-[1.35] text-justify">{MANUSCRIPT_ABSTRACT.resumen}</p>
        <p className="mt-2 text-[12pt] leading-[1.35] text-justify">
          <strong className="font-bold">Palabras clave:</strong>{' '}
          {MANUSCRIPT_ABSTRACT.palabrasClave.join(', ')}.
        </p>

        <h2 className="text-[12pt] font-bold uppercase tracking-wide mt-5 mb-2">Abstract</h2>
        <p className="text-[12pt] leading-[1.35] text-justify">{MANUSCRIPT_ABSTRACT.abstract}</p>
        <p className="mt-2 text-[12pt] leading-[1.35] text-justify">
          <strong className="font-bold">Keywords:</strong>{' '}
          {MANUSCRIPT_ABSTRACT.keywords.join(', ')}.
        </p>
      </section>

      {/* 1. INTRODUCCIÓN */}
      <section id="introduccion" className="mt-7 scroll-mt-24">
        <h2 className="text-[12pt] font-bold mb-2">1. Introducción</h2>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.introduccion.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      {/* 2. METODOLOGÍA */}
      <section id="metodologia" className="mt-7 scroll-mt-24">
        <h2 className="text-[12pt] font-bold mb-2">2. Metodología</h2>

        {/* 2.1 */}
        <h3 id="met-2-1" className="text-[12pt] font-bold mt-4 mb-2 scroll-mt-24">
          2.1 Caracterización de la planta física y tarjeta original
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.metodologia_2_1.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <RealFigureBlock figureNumber={1} />

        {/* 2.2 */}
        <h3 id="met-2-2" className="text-[12pt] font-bold mt-5 mb-2 scroll-mt-24">
          2.2 Modelado matemático linealizado y fundamento de estabilidad
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.metodologia_2_2_intro.map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          {/* Teorema 1 */}
          <blockquote className="my-3 px-4 py-2.5 bg-[#FAF9F6] border-y border-[#DED8CE] text-[12pt]">
            <strong className="font-bold not-italic">Teorema 1 (Earnshaw).</strong>{' '}
            <em className="italic">{MANUSCRIPT_PROSE.teorema_earnshaw}</em>
          </blockquote>

          {/* Ec. 1 */}
          <div className="flex items-center justify-between py-2 px-3 bg-[#FCFBF8]">
            <div className="flex-1 text-center text-[12pt]">
              <em>m</em> (d<sup>2</sup><em>x</em>/d<em>t</em><sup>2</sup>) + <em>c</em> (d<em>x</em>/d<em>t</em>) ={' '}
              <em>F</em><sub>m</sub>(<em>x</em>, <em>i</em><sub>x</sub>) + <em>F</em><sub>d</sub>(<em>t</em>)
            </div>
            <span className="text-[12pt] pl-4">(1)</span>
          </div>
          <p>{MANUSCRIPT_PROSE.metodologia_2_2_post_eq1[0]}</p>

          {/* Ec. 2 */}
          <div className="flex items-center justify-between py-2 px-3 bg-[#FCFBF8]">
            <div className="flex-1 text-center text-[12pt]">
              <em>m</em> (d<sup>2</sup><em>x</em>/d<em>t</em><sup>2</sup>) + <em>c</em> (d<em>x</em>/d<em>t</em>) ={' '}
              <em>k</em><sub>x</sub><em>x</em> + <em>k</em><sub>i</sub><em>i</em><sub>x</sub> +{' '}
              <em>F</em><sub>d</sub>(<em>t</em>)
            </div>
            <span className="text-[12pt] pl-4">(2)</span>
          </div>
          <p>{MANUSCRIPT_PROSE.metodologia_2_2_post_eq1[1]}</p>

          {/* Ec. 3 */}
          <div className="flex items-center justify-between py-2 px-3 bg-[#FCFBF8]">
            <div className="flex-1 text-center text-[12pt]">
              <em>G</em><sub>p</sub>(<em>s</em>) = <em>X</em>(<em>s</em>) / <em>I</em><sub>x</sub>(<em>s</em>) ={' '}
              (<em>k</em><sub>i</sub>/<em>m</em>) / [<em>s</em><sup>2</sup> + (<em>c</em>/<em>m</em>)<em>s</em> −{' '}
              <em>k</em><sub>x</sub>/<em>m</em>]
            </div>
            <span className="text-[12pt] pl-4">(3)</span>
          </div>
          <p>{MANUSCRIPT_PROSE.metodologia_2_2_post_eq1[2]}</p>
        </div>

        {/* 2.3 */}
        <h3 id="met-2-3" className="text-[12pt] font-bold mt-5 mb-2 scroll-mt-24">
          2.3 Arquitectura de hardware dual conmutable y acondicionamiento de señales
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.metodologia_2_3_pre.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <RealFigureBlock figureNumber={2} />

        {/* Ec. 4 */}
        <div className="flex items-center justify-between py-2 px-3 bg-[#FCFBF8] my-3">
          <div className="flex-1 text-center text-[12pt]">
            <em>f</em><sub>c</sub> = 1 / (2π<em>R</em><em>C</em>) = 1.591,5 Hz
          </div>
          <span className="text-[12pt] pl-4">(4)</span>
        </div>

        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.metodologia_2_3_post.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <RealFigureBlock figureNumber={3} />
        <UcvTable data={TABLE_1_SPECS} />

        {/* 2.4 */}
        <h3 id="met-2-4" className="text-[12pt] font-bold mt-5 mb-2 scroll-mt-24">
          2.4 Síntesis del controlador PID discreto con ganancia programada
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.metodologia_2_4_pre.map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          {/* Ec. 5 */}
          <div className="flex items-center justify-between py-2 px-3 bg-[#FCFBF8]">
            <div className="flex-1 text-center text-[12pt]">
              <em>u</em><sub>x</sub>[<em>k</em>] = <em>K</em><sub>p</sub><em>e</em><sub>x</sub>[<em>k</em>] +{' '}
              <em>K</em><sub>i</sub><em>T</em><sub>s</sub> ∑<em>e</em><sub>x</sub>[<em>n</em>] +{' '}
              (<em>K</em><sub>d</sub>/<em>T</em><sub>s</sub>)(<em>e</em><sub>x</sub>[<em>k</em>] −{' '}
              <em>e</em><sub>x</sub>[<em>k</em> − 1])
            </div>
            <span className="text-[12pt] pl-4">(5)</span>
          </div>

          {/* Ec. 6 */}
          <div className="flex items-center justify-between py-2 px-3 bg-[#FCFBF8]">
            <div className="flex-1 text-center text-[12pt]">
              <em>e</em><sub>r</sub>[<em>k</em>] = √(<em>e</em><sub>x</sub>[<em>k</em>]<sup>2</sup> +{' '}
              <em>e</em><sub>y</sub>[<em>k</em>]<sup>2</sup>)
            </div>
            <span className="text-[12pt] pl-4">(6)</span>
          </div>

          <ul className="list-disc pl-6 space-y-2">
            {MANUSCRIPT_PROSE.metodologia_2_4_bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>

          {/* Ec. 7 */}
          <div className="flex items-center justify-between py-2 px-3 bg-[#FCFBF8]">
            <div className="flex-1 text-center text-[12pt]">
              Δ<em>u</em><sub>x</sub>[<em>k</em>] = <em>A</em> sen(<em>ω</em><em>k</em><em>T</em><sub>s</sub>) ;&nbsp;&nbsp;&nbsp;
              Δ<em>u</em><sub>y</sub>[<em>k</em>] = <em>A</em> cos(<em>ω</em><em>k</em><em>T</em><sub>s</sub>)
            </div>
            <span className="text-[12pt] pl-4">(7)</span>
          </div>

          {MANUSCRIPT_PROSE.metodologia_2_4_post.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {/* 2.5 */}
        <h3 id="met-2-5" className="text-[12pt] font-bold mt-5 mb-2 scroll-mt-24">
          2.5 Metodología de simulación numérica y protocolo de validación en banco
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.metodologia_2_5.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      {/* 3. RESULTADOS */}
      <section id="resultados" className="mt-7 scroll-mt-24">
        <h2 className="text-[12pt] font-bold mb-2">3. Resultados</h2>

        {/* 3.1 */}
        <h3 id="res-3-1" className="text-[12pt] font-bold mt-4 mb-2 scroll-mt-24">
          3.1 Análisis de estabilidad y migración de polos en el plano complejo
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.resultados_3_1.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <RealFigureBlock figureNumber={4} />

        {/* 3.2 */}
        <h3 id="res-3-2" className="text-[12pt] font-bold mt-5 mb-2 scroll-mt-24">
          3.2 Respuesta transitoria simulada y rechazo de perturbaciones
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.resultados_3_2.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <RealFigureBlock figureNumber={5} />
        <UcvTable data={TABLE_2_SIM_METRICS} />

        {/* 3.3 */}
        <h3 id="res-3-3" className="text-[12pt] font-bold mt-5 mb-2 scroll-mt-24">
          3.3 Diseño tridimensional, implementación del prototipo y protocolo de validación en banco
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          <p>{MANUSCRIPT_PROSE.resultados_3_3[0]}</p>
        </div>

        <RealFigureBlock
          figureNumber={6}
          overrideImage={experimentalSlots.fig6BenchPhoto}
          canReplace={isAuthor}
          onReplaceFile={(e) => handleFileSelected('fig6BenchPhoto', e)}
          onRestoreOriginal={() => onUploadSlotImage('fig6BenchPhoto', null)}
        />

        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          <p>{MANUSCRIPT_PROSE.resultados_3_3[1]}</p>
        </div>

        <UcvTable data={TABLE_3_PROTOCOL} />

        <RealFigureBlock
          figureNumber={7}
          overrideImage={experimentalSlots.fig7SerialPlotter}
          canReplace={isAuthor}
          onReplaceFile={(e) => handleFileSelected('fig7SerialPlotter', e)}
          onRestoreOriginal={() => onUploadSlotImage('fig7SerialPlotter', null)}
        />
      </section>

      {/* 4. DISCUSIÓN */}
      <section id="discusion" className="mt-7 scroll-mt-24">
        <h2 className="text-[12pt] font-bold mb-2">4. Discusión</h2>
        <h3 className="text-[12pt] font-bold mt-4 mb-2">
          4.1 Desempeño dinámico y compromiso energía-rapidez
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.discusion_4_1.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <h3 className="text-[12pt] font-bold mt-4 mb-2">
          4.2 Consideraciones electromagnéticas, térmicas y alcance del sistema
        </h3>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.discusion_4_2.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      {/* 5. CONCLUSIONES */}
      <section id="conclusiones" className="mt-7 scroll-mt-24">
        <h2 className="text-[12pt] font-bold mb-2">5. Conclusiones</h2>
        <div className="space-y-3 text-[12pt] leading-[1.35] text-justify">
          {MANUSCRIPT_PROSE.conclusiones.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      {/* SECCIONES POST-CONCLUSIONES */}
      <section
        id="declaraciones"
        className="mt-7 scroll-mt-24 space-y-5 text-[12pt] leading-[1.35] text-justify"
      >
        <div>
          <h2 className="text-[12pt] font-bold mb-2">Recomendaciones</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            {MANUSCRIPT_PROSE.recomendaciones.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-[12pt] font-bold mb-2">Futuras investigaciones</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            {MANUSCRIPT_PROSE.futurasInvestigaciones.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-[12pt] font-bold mb-2">Agradecimientos</h2>
          <p>{MANUSCRIPT_PROSE.agradecimientos}</p>
        </div>

        {isAuthor && (
          <div className="space-y-2">
            <h2 className="text-[12pt] font-bold mb-2">Declaraciones</h2>
            <p>
              <strong className="font-bold">Contribución de los autores:</strong>{' '}
              {MANUSCRIPT_PROSE.declaraciones.contribucionAutores}
            </p>
            <p>
              <strong className="font-bold">Conflictos de interés:</strong>{' '}
              {MANUSCRIPT_PROSE.declaraciones.conflictosInteres}
            </p>
            <p>
              <strong className="font-bold">Fuente de financiamiento:</strong>{' '}
              {metadata.fundingStatement}
            </p>
            <p>
              <strong className="font-bold">Uso de herramientas de IA generativa:</strong>{' '}
              {privateUseIaDeclaration ?? MANUSCRIPT_PROSE.declaraciones.usoIA}
            </p>
            <p>
              <strong className="font-bold">Aprobación ética:</strong>{' '}
              {MANUSCRIPT_PROSE.declaraciones.aprobacionEtica}
            </p>
            <p>
              <strong className="font-bold">Disponibilidad de los datos:</strong>{' '}
              {MANUSCRIPT_PROSE.declaraciones.disponibilidadDatos}
            </p>
          </div>
        )}
      </section>

      {/* ABREVIATURAS Y NOMENCLATURA (sin bordes, conforme a UCV 2026-1) */}
      <section id="abreviaturas" className="mt-7 scroll-mt-24">
        <h2 className="text-[12pt] font-bold mb-2">Abreviaturas</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[10pt] leading-snug">
          {ABBREVIATIONS.map((a) => (
            <div key={a.term} className="flex gap-2">
              <span className="font-bold w-16 shrink-0">{a.term}</span>
              <span className="text-[#1C1917]">{a.meaning}</span>
            </div>
          ))}
        </div>

        <h2 id="nomenclatura" className="text-[12pt] font-bold mt-6 mb-2 scroll-mt-24">
          Nomenclatura
        </h2>
        <table className="w-full border-collapse text-[10pt] leading-snug">
          <tbody>
            {NOMENCLATURE.map((n) => (
              <tr key={n.symbol}>
                <td className="py-0.5 pr-3 italic w-28 align-top">{n.symbol}</td>
                <td className="py-0.5 pr-3 align-top">{n.meaning}</td>
                <td className="py-0.5 text-right whitespace-nowrap align-top">{n.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="text-[11pt] font-bold mt-5 mb-1.5">Símbolos Griegos</h3>
        <table className="w-full border-collapse text-[10pt] leading-snug">
          <tbody>
            {GREEK_SYMBOLS.map((g) => (
              <tr key={g.symbol}>
                <td className="py-0.5 pr-3 italic w-28 align-top">{g.symbol}</td>
                <td className="py-0.5 pr-3 align-top">{g.meaning}</td>
                <td className="py-0.5 text-right whitespace-nowrap align-top">{g.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="text-[11pt] font-bold mt-5 mb-1.5">Subíndices</h3>
        <table className="w-full border-collapse text-[10pt] leading-snug">
          <tbody>
            {SUBSCRIPTS.map((s) => (
              <tr key={s.symbol}>
                <td className="py-0.5 pr-3 italic w-28 align-top">{s.symbol}</td>
                <td className="py-0.5 pr-3 align-top">{s.meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* APÉNDICE A */}
      <section id="apendice-a" className="mt-8 scroll-mt-24">
        <h2 className="text-[12pt] font-bold mb-2">
          Apéndice A. Materiales, interconexión y código fuente del controlador
        </h2>
        <UcvTable data={TABLE_A1_BOM} />
        <UcvTable data={TABLE_A2_PINOUT} />

        <h3 className="text-[11pt] font-bold mt-4 mb-2">
          Código fuente A1. Firmware en C++ para ATmega328P (Arduino Uno/Nano)
        </h3>
        <pre
          className="bg-[#FAF9F6] border border-[#E5DFD5] p-3.5 text-[8.5pt] leading-[1.35] overflow-x-auto text-[#1C1917]"
          style={{ fontFamily: "'JetBrains Mono', 'Courier New', monospace" }}
        >
          <code>{ATMEGA328P_FIRMWARE_CODE}</code>
        </pre>
      </section>

      {/* REFERENCIAS */}
      <section id="referencias" className="mt-8 scroll-mt-24">
        <h2 className="text-[12pt] font-bold mb-3">Referencias</h2>
        <div className="space-y-2.5 text-[12pt] leading-[1.35] text-justify">
          {REFERENCES.map((ref) => (
            <p key={ref.id} className="pl-8 -indent-8">
              {renderApaSafely(ref.apaHtml)}
            </p>
          ))}
        </div>
      </section>
    </article>
  );
};
