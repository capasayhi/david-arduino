import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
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
} from './data';
import { ATMEGA328P_FIRMWARE_CODE } from './codeAppendices';
import { sanitizeUcvFilename } from './compliance';

const FONT = 'Times New Roman';
const CODE_FONT = 'Courier New';

// 1 cm = 567 twips -> 2,54 cm = 1440 twips (Carta: 21,59 × 27,94 cm)
const MARGIN_TWIPS = 1440;
const SINGLE_LINE = 240;
const AFTER_PARA = 120; // 6 pt

function tRun(
  text: string,
  opts?: {
    size?: number; // half-points (24 = 12pt)
    bold?: boolean;
    italics?: boolean;
    font?: string;
    color?: string;
    superScript?: boolean;
    subScript?: boolean;
  }
): TextRun {
  return new TextRun({
    text,
    font: opts?.font ?? FONT,
    size: opts?.size ?? 24,
    bold: opts?.bold,
    italics: opts?.italics,
    color: opts?.color ?? '000000',
    superScript: opts?.superScript,
    subScript: opts?.subScript,
  });
}

function bodyParagraph(text: string, opts?: { spaceAfter?: number }): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: SINGLE_LINE, after: opts?.spaceAfter ?? AFTER_PARA },
    children: [tRun(text, { size: 24 })],
  });
}

function sectionHeading(text: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    keepNext: true,
    spacing: { before: 220, after: 100, line: SINGLE_LINE },
    children: [tRun(text, { size: 24, bold: true })],
  });
}

function subHeading(text: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    keepNext: true,
    spacing: { before: 160, after: 80, line: SINGLE_LINE },
    children: [tRun(text, { size: 24, bold: true })],
  });
}

function equationBlock(eqRuns: TextRun[], eqNumber: string): Table {
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const borders = {
    top: noBorder,
    bottom: noBorder,
    left: noBorder,
    right: noBorder,
    insideHorizontal: noBorder,
    insideVertical: noBorder,
  };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 88, type: WidthType.PERCENTAGE },
            margins: { top: 60, bottom: 60, left: 40, right: 40 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: SINGLE_LINE, after: 40 },
                children: eqRuns,
              }),
            ],
          }),
          new TableCell({
            width: { size: 12, type: WidthType.PERCENTAGE },
            margins: { top: 60, bottom: 60, left: 40, right: 0 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { line: SINGLE_LINE, after: 40 },
                children: [tRun(`(${eqNumber})`, { size: 24 })],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function buildUcvTable(tableData: TableData): Array<Paragraph | Table> {
  const solidBorder = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
  const noneBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: tableData.headers.map(
      (h) =>
        new TableCell({
          borders: {
            top: solidBorder,
            bottom: solidBorder,
            left: noneBorder,
            right: noneBorder,
          },
          margins: { top: 70, bottom: 70, left: 80, right: 80 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: SINGLE_LINE, after: 0 },
              children: [tRun(h, { size: 20, bold: true })],
            }),
          ],
        })
    ),
  });

  const dataRows = tableData.rows.map((row, idx) => {
    const isLast = idx === tableData.rows.length - 1;
    return new TableRow({
      cantSplit: true,
      children: row.map(
        (cell) =>
          new TableCell({
            borders: {
              top: noneBorder,
              bottom: isLast ? solidBorder : noneBorder,
              left: noneBorder,
              right: noneBorder,
            },
            margins: { top: 55, bottom: 55, left: 80, right: 80 },
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { line: SINGLE_LINE, after: 0 },
                children: [tRun(cell, { size: 20 })],
              }),
            ],
          })
      ),
    });
  });

  const elements: Array<Paragraph | Table> = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 160, after: 60, line: SINGLE_LINE },
      children: [
        tRun(`${tableData.label}. `, { size: 20, bold: true }),
        tRun(tableData.title, { size: 20 }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: solidBorder,
        bottom: solidBorder,
        left: noneBorder,
        right: noneBorder,
        insideHorizontal: noneBorder,
        insideVertical: noneBorder,
      },
      rows: [headerRow, ...dataRows],
    }),
  ];

  if (tableData.note) {
    elements.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 60, after: 120, line: SINGLE_LINE },
        children: [tRun(tableData.note, { size: 18, italics: true })],
      })
    );
  } else {
    elements.push(new Paragraph({ spacing: { after: 100 }, children: [] }));
  }

  return elements;
}

function buildBorderlessListTable(
  rows: Array<{ col1: string; col2: string; col3?: string; italicFirst?: boolean }>
): Table {
  const noneBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const borders = {
    top: noneBorder,
    bottom: noneBorder,
    left: noneBorder,
    right: noneBorder,
    insideHorizontal: noneBorder,
    insideVertical: noneBorder,
  };
  const hasThree = rows.some((r) => r.col3 !== undefined);

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders,
    rows: rows.map(
      (r) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: hasThree ? 18 : 16, type: WidthType.PERCENTAGE },
              margins: { top: 30, bottom: 30, left: 40, right: 60 },
              children: [
                new Paragraph({
                  spacing: { line: SINGLE_LINE, after: 0 },
                  children: [
                    tRun(r.col1, {
                      size: 20,
                      bold: !r.italicFirst,
                      italics: Boolean(r.italicFirst),
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: hasThree ? 64 : 84, type: WidthType.PERCENTAGE },
              margins: { top: 30, bottom: 30, left: 40, right: 40 },
              children: [
                new Paragraph({
                  spacing: { line: SINGLE_LINE, after: 0 },
                  children: [tRun(r.col2, { size: 20 })],
                }),
              ],
            }),
            ...(hasThree
              ? [
                  new TableCell({
                    width: { size: 18, type: WidthType.PERCENTAGE },
                    margins: { top: 30, bottom: 30, left: 40, right: 40 },
                    children: [
                      new Paragraph({
                        alignment: AlignmentType.RIGHT,
                        spacing: { line: SINGLE_LINE, after: 0 },
                        children: [tRun(r.col3 ?? '-', { size: 20 })],
                      }),
                    ],
                  }),
                ]
              : []),
          ],
        })
    ),
  });
}

async function fetchImageBytes(src: string): Promise<Uint8Array> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`No se pudo cargar la imagen ${src} (${res.status})`);
  return new Uint8Array(await res.arrayBuffer());
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; type: 'png' | 'jpg' } {
  const isJpg = dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg');
  const base64 = dataUrl.split(',')[1] ?? '';
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return { bytes, type: isJpg ? 'jpg' : 'png' };
}

function buildFigureBlock(
  bytes: Uint8Array,
  imgType: 'png' | 'jpg',
  widthPx: number,
  heightPx: number,
  caption: string,
  maxWidthPx = 560
): Paragraph[] {
  const ratio = heightPx > 0 ? widthPx / heightPx : 1.5;
  const targetW = Math.min(maxWidthPx, widthPx);
  const targetH = Math.round(targetW / ratio);

  const dotIdx = caption.indexOf('.');
  const figPrefix = dotIdx > 0 ? caption.slice(0, dotIdx + 1) : '';
  const figRest = dotIdx > 0 ? caption.slice(dotIdx + 1) : caption;

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 140, after: 60 },
      children: [
        new ImageRun({
          data: bytes,
          type: imgType,
          transformation: { width: targetW, height: targetH },
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 20, after: 140, line: SINGLE_LINE },
      children: [
        tRun(figPrefix, { size: 20, bold: true }),
        tRun(figRest, { size: 20 }),
      ],
    }),
  ];
}

function buildInstitutionalCoverPage(
  meta: AuthorMetadata,
  ucvLogoBytes: Uint8Array,
  fiLogoBytes: Uint8Array
): Array<Paragraph | Table> {
  const noneBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const borderless = {
    top: noneBorder,
    bottom: noneBorder,
    left: noneBorder,
    right: noneBorder,
    insideHorizontal: noneBorder,
    insideVertical: noneBorder,
  };

  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: borderless,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 18, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new ImageRun({
                    data: ucvLogoBytes,
                    type: 'png',
                    transformation: { width: 82, height: 82 },
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: 64, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            children: [
              'Universidad Central de Venezuela',
              'Facultad de Ingeniería',
              'Escuela de Ingeniería Mecánica',
              meta.department,
              meta.course,
            ].map(
              (line) =>
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { line: SINGLE_LINE, after: 30 },
                  children: [tRun(line, { size: 24, bold: true })],
                })
            ),
          }),
          new TableCell({
            width: { size: 18, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new ImageRun({
                    data: fiLogoBytes,
                    type: 'png',
                    transformation: { width: 82, height: 78 },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const authorsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: borderless,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: 35, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ children: [] })],
          }),
          new TableCell({
            width: { size: 20, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                spacing: { line: SINGLE_LINE, after: 60 },
                children: [tRun('Profesor:', { size: 24, bold: true })],
              }),
              new Paragraph({
                spacing: { line: SINGLE_LINE, after: 40 },
                children: [tRun('Realizado por:', { size: 24, bold: true })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 45, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                spacing: { line: SINGLE_LINE, after: 60 },
                children: [tRun(meta.professor, { size: 24 })],
              }),
              ...PROJECT_AUTHORS.map(
                (a) =>
                  new Paragraph({
                    spacing: { line: SINGLE_LINE, after: 40 },
                    children: [tRun(`${a.name} — C.I. ${a.ci}`, { size: 24 })],
                  })
              ),
            ],
          }),
        ],
      }),
    ],
  });

  return [
    headerTable,
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 1800, after: 280, line: SINGLE_LINE },
      children: [tRun('PROYECTO FINAL', { size: 24, bold: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 1800, line: 300 },
      children: [tRun(MANUSCRIPT_TITLES.es.toUpperCase(), { size: 28, bold: true })],
    }),
    authorsTable,
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 1800, after: 0, line: SINGLE_LINE },
      children: [tRun(meta.dateLabel, { size: 24, bold: true })],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  ];
}

export async function buildManuscriptDocxBlob(
  meta: AuthorMetadata,
  experimentalSlots?: ExperimentalSlotsState
): Promise<{ blob: Blob; filename: string }> {
  const [ucvLogoBytes, fiLogoBytes, loadedFigures] = await Promise.all([
    fetchImageBytes(COVER_LOGOS.ucv.src),
    fetchImageBytes(COVER_LOGOS.fiUcv.src),
    Promise.all(
      MANUSCRIPT_FIGURES.map(async (f) => ({
        meta: f,
        bytes: await fetchImageBytes(f.src),
      }))
    ),
  ]);

  const figBlock = (num: number): Paragraph[] => {
    const found = loadedFigures.find((f) => f.meta.number === num);
    if (!found) return [];
    const override = found.meta.slotKey ? experimentalSlots?.[found.meta.slotKey] : null;
    if (override) {
      const { bytes, type } = dataUrlToBytes(override.dataUrl);
      return buildFigureBlock(bytes, type, override.width, override.height, found.meta.caption);
    }
    return buildFigureBlock(
      found.bytes,
      'png',
      found.meta.widthPx,
      found.meta.heightPx,
      found.meta.caption
    );
  };

  const emailsList = [
    `${meta.email} (autor de correspondencia)`,
    meta.hasMultipleAuthors && meta.coauthorEmail ? meta.coauthorEmail : '',
    meta.hasMultipleAuthors && meta.thirdAuthorEmail ? meta.thirdAuthorEmail : '',
  ]
    .filter(Boolean)
    .join('; ');

  const authorContactText = meta.hasMultipleAuthors
    ? `Correos electrónicos: ${emailsList} · ORCID: https://orcid.org/${meta.orcid}`
    : `Correo electrónico: ${meta.email} · ORCID: https://orcid.org/${meta.orcid}`;

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: 'ucv-bullets',
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: '•',
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 540, hanging: 260 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840 }, // Letter (21,59 x 27,94 cm)
            margin: {
              top: MARGIN_TWIPS,
              bottom: MARGIN_TWIPS,
              left: MARGIN_TWIPS,
              right: MARGIN_TWIPS,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  tRun('Revista de la Facultad de Ingeniería UCV — ', { size: 18, color: '555555' }),
                  new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18 }),
                ],
              }),
            ],
          }),
        },
        children: [
          // === PORTADA INSTITUCIONAL UCV (Página 1) ===
          ...buildInstitutionalCoverPage(meta, ucvLogoBytes, fiLogoBytes),

          // === ENCABEZADO DEL ARTÍCULO BILINGÜE ===
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 40, after: 120, line: SINGLE_LINE },
            children: [tRun(MANUSCRIPT_TITLES.es, { size: 28, bold: true })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180, line: SINGLE_LINE },
            children: [tRun(MANUSCRIPT_TITLES.en, { size: 24, italics: true })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 60, line: SINGLE_LINE },
            children: [tRun(meta.authors, { size: 24, bold: true })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 40, line: SINGLE_LINE },
            children: [tRun(meta.affiliation, { size: 20 })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200, line: SINGLE_LINE },
            children: [tRun(authorContactText, { size: 20 })],
          }),

          // === RESUMEN / ABSTRACT ===
          sectionHeading('RESUMEN'),
          bodyParagraph(MANUSCRIPT_ABSTRACT.resumen),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 180, line: SINGLE_LINE },
            children: [
              tRun('Palabras clave: ', { size: 24, bold: true }),
              tRun(MANUSCRIPT_ABSTRACT.palabrasClave.join(', ') + '.', { size: 24 }),
            ],
          }),

          sectionHeading('ABSTRACT'),
          bodyParagraph(MANUSCRIPT_ABSTRACT.abstract),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 200, line: SINGLE_LINE },
            children: [
              tRun('Keywords: ', { size: 24, bold: true }),
              tRun(MANUSCRIPT_ABSTRACT.keywords.join(', ') + '.', { size: 24 }),
            ],
          }),

          // === 1. INTRODUCCIÓN ===
          sectionHeading('1. Introducción'),
          ...MANUSCRIPT_PROSE.introduccion.map((p) => bodyParagraph(p)),

          // === 2. METODOLOGÍA ===
          sectionHeading('2. Metodología'),
          subHeading('2.1 Caracterización de la planta física y tarjeta original'),
          ...MANUSCRIPT_PROSE.metodologia_2_1.map((p) => bodyParagraph(p)),
          ...figBlock(1),

          subHeading('2.2 Modelado matemático linealizado y fundamento de estabilidad'),
          ...MANUSCRIPT_PROSE.metodologia_2_2_intro.map((p) => bodyParagraph(p)),

          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { before: 100, after: 120, line: SINGLE_LINE },
            indent: { left: 360, right: 360 },
            children: [
              tRun('Teorema 1 (Earnshaw). ', { size: 24, bold: true }),
              tRun(MANUSCRIPT_PROSE.teorema_earnshaw, { size: 24, italics: true }),
            ],
          }),

          // Ec. (1)
          equationBlock(
            [
              tRun('m', { italics: true }),
              tRun(' (d²'),
              tRun('x', { italics: true }),
              tRun('/d'),
              tRun('t', { italics: true }),
              tRun('²) + '),
              tRun('c', { italics: true }),
              tRun(' (d'),
              tRun('x', { italics: true }),
              tRun('/d'),
              tRun('t', { italics: true }),
              tRun(') = '),
              tRun('F', { italics: true }),
              tRun('m', { subScript: true, italics: true }),
              tRun('('),
              tRun('x', { italics: true }),
              tRun(', '),
              tRun('i', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun(') + '),
              tRun('F', { italics: true }),
              tRun('d', { subScript: true, italics: true }),
              tRun('('),
              tRun('t', { italics: true }),
              tRun(')'),
            ],
            '1'
          ),
          bodyParagraph(MANUSCRIPT_PROSE.metodologia_2_2_post_eq1[0]),

          // Ec. (2)
          equationBlock(
            [
              tRun('m', { italics: true }),
              tRun(' (d²'),
              tRun('x', { italics: true }),
              tRun('/d'),
              tRun('t', { italics: true }),
              tRun('²) + '),
              tRun('c', { italics: true }),
              tRun(' (d'),
              tRun('x', { italics: true }),
              tRun('/d'),
              tRun('t', { italics: true }),
              tRun(') = '),
              tRun('k', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun(' '),
              tRun('x', { italics: true }),
              tRun(' + '),
              tRun('k', { italics: true }),
              tRun('i', { subScript: true, italics: true }),
              tRun(' '),
              tRun('i', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun(' + '),
              tRun('F', { italics: true }),
              tRun('d', { subScript: true, italics: true }),
              tRun('('),
              tRun('t', { italics: true }),
              tRun(')'),
            ],
            '2'
          ),
          bodyParagraph(MANUSCRIPT_PROSE.metodologia_2_2_post_eq1[1]),

          // Ec. (3)
          equationBlock(
            [
              tRun('G', { italics: true }),
              tRun('p', { subScript: true, italics: true }),
              tRun('('),
              tRun('s', { italics: true }),
              tRun(') = '),
              tRun('X', { italics: true }),
              tRun('('),
              tRun('s', { italics: true }),
              tRun(') / '),
              tRun('I', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('('),
              tRun('s', { italics: true }),
              tRun(') = ('),
              tRun('k', { italics: true }),
              tRun('i', { subScript: true, italics: true }),
              tRun('/'),
              tRun('m', { italics: true }),
              tRun(') / ['),
              tRun('s', { italics: true }),
              tRun('² + ('),
              tRun('c', { italics: true }),
              tRun('/'),
              tRun('m', { italics: true }),
              tRun(')'),
              tRun('s', { italics: true }),
              tRun(' − '),
              tRun('k', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('/'),
              tRun('m', { italics: true }),
              tRun(']'),
            ],
            '3'
          ),
          bodyParagraph(MANUSCRIPT_PROSE.metodologia_2_2_post_eq1[2]),

          subHeading('2.3 Arquitectura de hardware dual conmutable y acondicionamiento de señales'),
          ...MANUSCRIPT_PROSE.metodologia_2_3_pre.map((p) => bodyParagraph(p)),
          ...figBlock(2),

          // Ec. (4)
          equationBlock(
            [
              tRun('f', { italics: true }),
              tRun('c', { subScript: true, italics: true }),
              tRun(' = 1 / (2π '),
              tRun('R', { italics: true }),
              tRun(' '),
              tRun('C', { italics: true }),
              tRun(') = 1.591,5 Hz'),
            ],
            '4'
          ),
          ...MANUSCRIPT_PROSE.metodologia_2_3_post.map((p) => bodyParagraph(p)),
          ...figBlock(3),
          ...buildUcvTable(TABLE_1_SPECS),

          subHeading('2.4 Síntesis del controlador PID discreto con ganancia programada'),
          ...MANUSCRIPT_PROSE.metodologia_2_4_pre.map((p) => bodyParagraph(p)),

          // Ec. (5)
          equationBlock(
            [
              tRun('u', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun('] = '),
              tRun('K', { italics: true }),
              tRun('p', { subScript: true, italics: true }),
              tRun(' '),
              tRun('e', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun('] + '),
              tRun('K', { italics: true }),
              tRun('i', { subScript: true, italics: true }),
              tRun(' '),
              tRun('T', { italics: true }),
              tRun('s', { subScript: true, italics: true }),
              tRun(' ∑ '),
              tRun('e', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('['),
              tRun('n', { italics: true }),
              tRun('] + ('),
              tRun('K', { italics: true }),
              tRun('d', { subScript: true, italics: true }),
              tRun('/'),
              tRun('T', { italics: true }),
              tRun('s', { subScript: true, italics: true }),
              tRun(') ('),
              tRun('e', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun('] − '),
              tRun('e', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun(' − 1])'),
            ],
            '5'
          ),

          // Ec. (6)
          equationBlock(
            [
              tRun('e', { italics: true }),
              tRun('r', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun('] = √('),
              tRun('e', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun(']² + '),
              tRun('e', { italics: true }),
              tRun('y', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun(']²)'),
            ],
            '6'
          ),

          ...MANUSCRIPT_PROSE.metodologia_2_4_bullets.map(
            (b) =>
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                numbering: { reference: 'ucv-bullets', level: 0 },
                spacing: { after: 80, line: SINGLE_LINE },
                children: [tRun(b, { size: 24 })],
              })
          ),

          // Ec. (7)
          equationBlock(
            [
              tRun('Δ'),
              tRun('u', { italics: true }),
              tRun('x', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun('] = '),
              tRun('A', { italics: true }),
              tRun(' sen('),
              tRun('ω', { italics: true }),
              tRun(' '),
              tRun('k', { italics: true }),
              tRun(' '),
              tRun('T', { italics: true }),
              tRun('s', { subScript: true, italics: true }),
              tRun(') ;   Δ'),
              tRun('u', { italics: true }),
              tRun('y', { subScript: true, italics: true }),
              tRun('['),
              tRun('k', { italics: true }),
              tRun('] = '),
              tRun('A', { italics: true }),
              tRun(' cos('),
              tRun('ω', { italics: true }),
              tRun(' '),
              tRun('k', { italics: true }),
              tRun(' '),
              tRun('T', { italics: true }),
              tRun('s', { subScript: true, italics: true }),
              tRun(')'),
            ],
            '7'
          ),
          ...MANUSCRIPT_PROSE.metodologia_2_4_post.map((p) => bodyParagraph(p)),

          subHeading('2.5 Metodología de simulación numérica y protocolo de validación en banco'),
          ...MANUSCRIPT_PROSE.metodologia_2_5.map((p) => bodyParagraph(p)),

          // === 3. RESULTADOS ===
          sectionHeading('3. Resultados'),
          subHeading('3.1 Análisis de estabilidad y migración de polos en el plano complejo'),
          ...MANUSCRIPT_PROSE.resultados_3_1.map((p) => bodyParagraph(p)),
          ...figBlock(4),

          subHeading('3.2 Respuesta transitoria simulada y rechazo de perturbaciones'),
          ...MANUSCRIPT_PROSE.resultados_3_2.map((p) => bodyParagraph(p)),
          ...figBlock(5),
          ...buildUcvTable(TABLE_2_SIM_METRICS),

          subHeading(
            '3.3 Diseño tridimensional, implementación del prototipo y protocolo de validación en banco'
          ),
          bodyParagraph(MANUSCRIPT_PROSE.resultados_3_3[0]),
          ...figBlock(6),
          bodyParagraph(MANUSCRIPT_PROSE.resultados_3_3[1]),
          ...buildUcvTable(TABLE_3_PROTOCOL),
          ...figBlock(7),

          // === 4. DISCUSIÓN ===
          sectionHeading('4. Discusión'),
          subHeading('4.1 Desempeño dinámico y compromiso energía-rapidez'),
          ...MANUSCRIPT_PROSE.discusion_4_1.map((p) => bodyParagraph(p)),
          subHeading('4.2 Consideraciones electromagnéticas, térmicas y alcance del sistema'),
          ...MANUSCRIPT_PROSE.discusion_4_2.map((p) => bodyParagraph(p)),

          // === 5. CONCLUSIONES ===
          sectionHeading('5. Conclusiones'),
          ...MANUSCRIPT_PROSE.conclusiones.map((p) => bodyParagraph(p)),

          // === SECCIONES POST-CONCLUSIONES ===
          sectionHeading('Recomendaciones'),
          ...MANUSCRIPT_PROSE.recomendaciones.map(
            (r) =>
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                numbering: { reference: 'ucv-bullets', level: 0 },
                spacing: { after: 70, line: SINGLE_LINE },
                children: [tRun(r, { size: 24 })],
              })
          ),

          sectionHeading('Futuras investigaciones'),
          ...MANUSCRIPT_PROSE.futurasInvestigaciones.map(
            (f) =>
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                numbering: { reference: 'ucv-bullets', level: 0 },
                spacing: { after: 70, line: SINGLE_LINE },
                children: [tRun(f, { size: 24 })],
              })
          ),

          sectionHeading('Agradecimientos'),
          bodyParagraph(MANUSCRIPT_PROSE.agradecimientos),

          sectionHeading('Declaraciones'),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 80, line: SINGLE_LINE },
            children: [
              tRun('Contribución de los autores: ', { size: 24, bold: true }),
              tRun(MANUSCRIPT_PROSE.declaraciones.contribucionAutores, { size: 24 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 80, line: SINGLE_LINE },
            children: [
              tRun('Conflictos de interés: ', { size: 24, bold: true }),
              tRun(MANUSCRIPT_PROSE.declaraciones.conflictosInteres, { size: 24 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 80, line: SINGLE_LINE },
            children: [
              tRun('Fuente de financiamiento: ', { size: 24, bold: true }),
              tRun(meta.fundingStatement, { size: 24 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 80, line: SINGLE_LINE },
            children: [
              tRun('Uso de herramientas de IA generativa: ', { size: 24, bold: true }),
              tRun(MANUSCRIPT_PROSE.declaraciones.usoIA, { size: 24 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 80, line: SINGLE_LINE },
            children: [
              tRun('Aprobación ética: ', { size: 24, bold: true }),
              tRun(MANUSCRIPT_PROSE.declaraciones.aprobacionEtica, { size: 24 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            spacing: { after: 140, line: SINGLE_LINE },
            children: [
              tRun('Disponibilidad de los datos: ', { size: 24, bold: true }),
              tRun(MANUSCRIPT_PROSE.declaraciones.disponibilidadDatos, { size: 24 }),
            ],
          }),

          sectionHeading('Abreviaturas'),
          buildBorderlessListTable(
            ABBREVIATIONS.map((a) => ({ col1: a.term, col2: a.meaning }))
          ),

          sectionHeading('Nomenclatura'),
          buildBorderlessListTable(
            NOMENCLATURE.map((n) => ({
              col1: n.symbol,
              col2: n.meaning,
              col3: n.unit,
              italicFirst: true,
            }))
          ),

          subHeading('Símbolos Griegos'),
          buildBorderlessListTable(
            GREEK_SYMBOLS.map((g) => ({
              col1: g.symbol,
              col2: g.meaning,
              col3: g.unit,
              italicFirst: true,
            }))
          ),

          subHeading('Subíndices'),
          buildBorderlessListTable(
            SUBSCRIPTS.map((s) => ({
              col1: s.symbol,
              col2: s.meaning,
              italicFirst: true,
            }))
          ),

          // === APÉNDICE A ===
          sectionHeading('Apéndice A. Materiales, interconexión y código fuente del controlador'),
          ...buildUcvTable(TABLE_A1_BOM),
          ...buildUcvTable(TABLE_A2_PINOUT),

          subHeading('Código fuente A1. Firmware corregido en C++ para ATmega328P (Arduino Uno/Nano)'),
          ...ATMEGA328P_FIRMWARE_CODE.split('\n').map(
            (line) =>
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { line: 210, after: 0 },
                shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' },
                children: [tRun(line || ' ', { font: CODE_FONT, size: 17 })],
              })
          ),

          // === REFERENCIAS (APA 7.ª con sangría francesa) ===
          sectionHeading('Referencias'),
          ...REFERENCES.map(
            (ref) =>
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                indent: { left: 720, hanging: 720 },
                spacing: { after: 100, line: SINGLE_LINE },
                children: [tRun(ref.apaPlain, { size: 24 })],
              })
          ),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = sanitizeUcvFilename(meta);
  return { blob, filename };
}

export async function exportManuscriptToDocx(
  meta: AuthorMetadata,
  experimentalSlots?: ExperimentalSlotsState
): Promise<string> {
  const { blob, filename } = await buildManuscriptDocxBlob(meta, experimentalSlots);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}

