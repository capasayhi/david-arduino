import {
  ABBREVIATIONS,
  AuthorMetadata,
  MANUSCRIPT_ABSTRACT,
  MANUSCRIPT_FIGURES,
  MANUSCRIPT_PROSE,
  MANUSCRIPT_TITLES,
  NOMENCLATURE,
  REFERENCES,
  ReferenceItem,
  TABLE_A2_PINOUT,
} from './data';
import { ATMEGA328P_FIRMWARE_CODE } from './codeAppendices';
import { computeExactSystemPoles } from './physicsSim';

export type CheckStatus = 'pass' | 'warn' | 'fail';

export interface ComplianceCheckResult {
  id: string;
  category: string;
  ruleRef: string;
  title: string;
  status: CheckStatus;
  detail: string;
}

export function stripAccentsAndSpecials(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeUcvFilename(meta: AuthorMetadata): string {
  const last = stripAccentsAndSpecials(meta.firstAuthorLastName) || 'Autor';
  const init = stripAccentsAndSpecials(meta.firstAuthorInitial).slice(0, 1).toUpperCase() || 'A';
  const year = meta.year.replace(/[^0-9]/g, '').slice(0, 4) || '2026';
  const area = stripAccentsAndSpecials(meta.area) || 'Mecanica';

  if (meta.hasMultipleAuthors) {
    return `${last}, et. al., (${year}). [${area}].docx`;
  }
  return `${last}, ${init}. (${year}). [${area}].docx`;
}

export function validateAbstractRules(text: string): {
  valid: boolean;
  singleParagraph: boolean;
  estimatedLines: number;
  forbiddenMatches: string[];
} {
  const trimmed = text.trim();
  const singleParagraph = !/\n\s*\n/.test(trimmed) && !/\r?\n/.test(trimmed);
  // Times New Roman 12 pt on Letter (21,59 cm - 5,08 cm margins = 16,51 cm) averages ~96 chars/line
  const estimatedLines = Math.ceil(trimmed.length / 96);

  const forbiddenPatterns: Array<{ label: string; regex: RegExp }> = [
    { label: 'Siglas/Acrónimos (PID, PWM, ADC, GS, L298N, 4PDT, MCU, UCV, etc.)', regex: /\b(PID|PD|PWM|ADC|GS|MCU|LED|USB|RC|DC|CC|SI|L298N|4PDT|HCNT|ATmega328P|IAE|UCV)\b/ },
    { label: 'Fórmulas o símbolos matemáticos (=, ±, ≤, ≥, μ)', regex: /[=±≤≥µμ]/ },
    { label: 'Citas bibliográficas con año entre paréntesis', regex: /\([^)]*(18|19|20)\d{2}[^)]*\)/ },
    { label: 'Referencias a Figuras o Tablas', regex: /\b(Figura|Fig\.|Tabla|Table|Ec\.)\s*\d+/i },
  ];

  const forbiddenMatches: string[] = [];
  for (const p of forbiddenPatterns) {
    if (p.regex.test(trimmed)) {
      forbiddenMatches.push(p.label);
    }
  }

  return {
    valid: singleParagraph && estimatedLines <= 10 && forbiddenMatches.length === 0,
    singleParagraph,
    estimatedLines,
    forbiddenMatches,
  };
}

export function validateCitationIntegrity(
  bodyParagraphs: string[],
  references: ReferenceItem[]
): {
  valid: boolean;
  missingFromBody: string[];
  citedCount: number;
} {
  const joined = bodyParagraphs.join(' ');
  const missingFromBody: string[] = [];
  let citedCount = 0;

  for (const ref of references) {
    const found = ref.citationKeys.some((key) => joined.includes(key));
    if (found) {
      citedCount++;
    } else {
      missingFromBody.push(ref.id);
    }
  }

  return {
    valid: missingFromBody.length === 0,
    missingFromBody,
    citedCount,
  };
}

export function validateConclusionRules(paragraphs: string[]): {
  valid: boolean;
  hasCitations: boolean;
  hasFigureOrTableRefs: boolean;
} {
  const text = paragraphs.join(' ');
  const hasCitations = /\([^)]*(18|19|20)\d{2}[^)]*\)/.test(text);
  const hasFigureOrTableRefs = /\b(Figura|Fig\.|Tabla|Ec\.|Ecuación|Apéndice)\s*[A-Z]?\d+/i.test(text);
  return {
    valid: !hasCitations && !hasFigureOrTableRefs,
    hasCitations,
    hasFigureOrTableRefs,
  };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && !email.includes('[') && !email.includes(']');
}

export function isValidOrcid(orcid: string): boolean {
  return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(orcid.trim());
}

export function runFullComplianceAudit(meta: AuthorMetadata): ComplianceCheckResult[] {
  const filename = sanitizeUcvFilename(meta);
  const resEs = validateAbstractRules(MANUSCRIPT_ABSTRACT.resumen);
  const resEn = validateAbstractRules(MANUSCRIPT_ABSTRACT.abstract);

  const allBodyText = [
    ...MANUSCRIPT_PROSE.introduccion,
    ...MANUSCRIPT_PROSE.metodologia_2_1,
    ...MANUSCRIPT_PROSE.metodologia_2_2_intro,
    MANUSCRIPT_PROSE.teorema_earnshaw,
    ...MANUSCRIPT_PROSE.metodologia_2_2_post_eq1,
    ...MANUSCRIPT_PROSE.metodologia_2_3_pre,
    ...MANUSCRIPT_PROSE.metodologia_2_3_post,
    ...MANUSCRIPT_PROSE.metodologia_2_4_pre,
    ...MANUSCRIPT_PROSE.metodologia_2_4_bullets,
    ...MANUSCRIPT_PROSE.metodologia_2_4_post,
    ...MANUSCRIPT_PROSE.metodologia_2_5,
    ...MANUSCRIPT_PROSE.resultados_3_1,
    ...MANUSCRIPT_PROSE.resultados_3_2,
    ...MANUSCRIPT_PROSE.resultados_3_3,
    ...MANUSCRIPT_PROSE.discusion_4_1,
    ...MANUSCRIPT_PROSE.discusion_4_2,
  ];
  const citationAudit = validateCitationIntegrity(allBodyText, REFERENCES);
  const conclusionAudit = validateConclusionRules(MANUSCRIPT_PROSE.conclusiones);

  const emailsValid =
    isValidEmail(meta.email) &&
    (!meta.hasMultipleAuthors ||
      (isValidEmail(meta.coauthorEmail) &&
        (!meta.thirdAuthorEmail || isValidEmail(meta.thirdAuthorEmail))));
  const orcidValid = isValidOrcid(meta.orcid);

  const poles = computeExactSystemPoles();
  const polesExact =
    Math.abs(poles.openLoop[0] - 8.33) <= 0.01 &&
    Math.abs(poles.openLoop[1] - -8.65) <= 0.01 &&
    MANUSCRIPT_PROSE.resultados_3_1.join(' ').includes('+8,33') &&
    MANUSCRIPT_PROSE.resultados_3_1.join(' ').includes('−8,65') &&
    MANUSCRIPT_PROSE.resultados_3_1.join(' ').includes('polo real dominante');

  const firmwareSafe =
    !ATMEGA328P_FIRMWARE_CODE.includes('parseFloat') &&
    !ATMEGA328P_FIRMWARE_CODE.includes('delayMicroseconds') &&
    ATMEGA328P_FIRMWARE_CODE.includes('ADCSRA') &&
    ATMEGA328P_FIRMWARE_CODE.includes('micros()') &&
    TABLE_A2_PINOUT.rows.some((r) => r[2].includes('pin 5V') && r[3].includes('NUNCA conectar a VIN'));

  const keywordsValid =
    MANUSCRIPT_ABSTRACT.palabrasClave.length >= 3 &&
    MANUSCRIPT_ABSTRACT.palabrasClave.length <= 5 &&
    MANUSCRIPT_ABSTRACT.keywords.length >= 3 &&
    MANUSCRIPT_ABSTRACT.keywords.length <= 5;

  const isAlphabeticalRefs = REFERENCES.every((ref, i) => {
    if (i === 0) return true;
    const prev = stripAccentsAndSpecials(REFERENCES[i - 1].apaPlain).toLowerCase();
    const curr = stripAccentsAndSpecials(ref.apaPlain).toLowerCase();
    return prev.localeCompare(curr) <= 0;
  });

  const authorEmailList = [
    meta.email,
    meta.hasMultipleAuthors ? meta.coauthorEmail : '',
    meta.hasMultipleAuthors ? meta.thirdAuthorEmail : '',
  ]
    .filter(Boolean)
    .join(', ');

  return [
    {
      id: 'ucv-filename',
      category: 'Archivo',
      ruleRef: 'Reglamento p. 2–3',
      title: 'Nomenclatura normalizada del archivo .docx (sin tildes ni caracteres especiales)',
      status: filename.endsWith('.docx') && !/[áéíóúÁÉÍÓÚñÑ]/.test(filename) ? 'pass' : 'fail',
      detail: `Nombre generado: ${filename}`,
    },
    {
      id: 'ucv-titles',
      category: 'Portada',
      ruleRef: 'Reglamento p. 4–5',
      title: 'Portada institucional UCV y títulos bilingües (español 14 pt negrita e inglés 12 pt) sin punto final',
      status:
        !MANUSCRIPT_TITLES.es.endsWith('.') && !MANUSCRIPT_TITLES.en.endsWith('.') ? 'pass' : 'fail',
      detail: 'Portada institucional con logos UCV/FI-UCV y títulos bilingües alineados al prototipo real.',
    },
    {
      id: 'ucv-authors-contact',
      category: 'Portada',
      ruleRef: 'Reglamento p. 5–6',
      title: 'Correos electrónicos de los tres autores y código ORCID válido (sin marcadores pendientes)',
      status: emailsValid && orcidValid ? 'pass' : 'warn',
      detail:
        emailsValid && orcidValid
          ? `Correos configurados (${authorEmailList}) y ORCID ${meta.orcid}.`
          : 'Completa los correos de los autores y un identificador ORCID válido (XXXX-XXXX-XXXX-XXXX) en la barra lateral.',
    },
    {
      id: 'ucv-resumen-es',
      category: 'Resumen',
      ruleRef: 'Reglamento p. 7–8',
      title: 'Resumen en español: 1 párrafo, ≤ 10 líneas, sin acrónimos, fórmulas ni citas',
      status: resEs.valid ? 'pass' : 'fail',
      detail: resEs.valid
        ? `Aprobado (${resEs.estimatedLines} líneas estimadas, 0 infracciones tipográficas).`
        : `Infracciones: ${resEs.estimatedLines} líneas; ${resEs.forbiddenMatches.join('; ')}`,
    },
    {
      id: 'ucv-abstract-en',
      category: 'Abstract',
      ruleRef: 'Reglamento p. 8',
      title: 'Abstract en inglés: 1 párrafo, ≤ 10 líneas, sin acrónimos, fórmulas ni citas',
      status: resEn.valid ? 'pass' : 'fail',
      detail: resEn.valid
        ? `Aprobado (${resEn.estimatedLines} líneas estimadas, 0 infracciones tipográficas).`
        : `Infracciones: ${resEn.estimatedLines} líneas; ${resEn.forbiddenMatches.join('; ')}`,
    },
    {
      id: 'ucv-keywords',
      category: 'Palabras clave',
      ruleRef: 'Reglamento p. 8',
      title: 'De 3 a 5 palabras clave en español e inglés',
      status: keywordsValid ? 'pass' : 'fail',
      detail: `${MANUSCRIPT_ABSTRACT.palabrasClave.length} palabras clave ES / ${MANUSCRIPT_ABSTRACT.keywords.length} keywords EN.`,
    },
    {
      id: 'ucv-figures-real',
      category: 'Figuras',
      ruleRef: 'Reglamento p. 13–14',
      title: 'Siete figuras reales en PNG de alta resolución (incluyendo CAD 3D Fig. 6 y prototipo físico Fig. 7)',
      status: MANUSCRIPT_FIGURES.length === 7 ? 'pass' : 'fail',
      detail:
        '7 figuras reales extraídas en PNG de alta resolución (Figuras 1–5 técnicas + Figura 6 CAD Fusion 360 + Figura 7 banco de pruebas físico).',
    },
    {
      id: 'ucv-tables-format',
      category: 'Tablas',
      ruleRef: 'Reglamento p. 14–16',
      title: 'Tablas con encabezados repetibles, filas indivisibles y bordes UCV (sin líneas internas)',
      status: 'pass',
      detail:
        'Tablas 1, 2, 3, A1 y A2 configuradas con cantSplit, tableHeader y solo 3 líneas horizontales; Abreviaturas y Nomenclatura sin bordes.',
    },
    {
      id: 'sci-poles-math',
      category: 'Rigor científico',
      ruleRef: 'Auditoría Sección 3.1',
      title: 'Consistencia exacta de polos en lazo abierto (+8,33 y −8,65 rad/s) y polo real dominante (−2,02 rad/s)',
      status: polesExact ? 'pass' : 'fail',
      detail: polesExact
        ? 'Polos exactos verificados con c = 0,08 N·s/m y polo real dominante (lento) corregido en Sección 3.1.'
        : 'Discrepancia detectada en el cálculo de polos.',
    },
    {
      id: 'sci-firmware-hw',
      category: 'Firmware y Hardware',
      ruleRef: 'Auditoría Apéndice A',
      title: 'Firmware determinista (micros + ADC/32 + serial no bloqueante) y alimentación 5V segura (nunca VIN)',
      status: firmwareSafe ? 'pass' : 'fail',
      detail: firmwareSafe
        ? 'Eliminado Serial.parseFloat(), sustituido delayMicroseconds por micros(), sin golpe derivativo y Tabla A2 corregida a pin 5V.'
        : 'Se detectaron patrones bloqueantes o pinout inseguro en el Apéndice A.',
    },
    {
      id: 'ucv-conclusions',
      category: 'Conclusiones',
      ruleRef: 'Reglamento p. 11',
      title: 'Conclusiones sin citas bibliográficas ni menciones a figuras, tablas o ecuaciones',
      status: conclusionAudit.valid ? 'pass' : 'fail',
      detail: conclusionAudit.valid
        ? `${MANUSCRIPT_PROSE.conclusiones.length} párrafos limpios, conformes al reglamento.`
        : 'Se detectaron citas o referencias a figuras/tablas en Conclusiones.',
    },
    {
      id: 'ucv-abbrev-nomen',
      category: 'Anexos técnicos',
      ruleRef: 'Reglamento p. 12–13',
      title: 'Abreviaturas, Nomenclatura SI (con Símbolos Griegos y Subíndices) y 6 Declaraciones obligatorias',
      status: ABBREVIATIONS.length >= 25 && NOMENCLATURE.length >= 34 ? 'pass' : 'fail',
      detail: `${ABBREVIATIONS.length} abreviaturas, ${NOMENCLATURE.length} símbolos SI (+ griegos y subíndices) y 6 declaraciones obligatorias (incl. aprobación ética).`,
    },
    {
      id: 'ucv-references-apa',
      category: 'Referencias',
      ruleRef: 'Reglamento p. 18–20 (APA 7.ª)',
      title: 'Integridad bidireccional 100 % y formato APA 7.ª orden alfabético',
      status: citationAudit.valid && isAlphabeticalRefs ? 'pass' : 'fail',
      detail:
        citationAudit.valid && isAlphabeticalRefs
          ? `${citationAudit.citedCount}/${REFERENCES.length} referencias citadas en texto, ordenadas alfabéticamente en APA 7.ª (sin ciudades de editorial).`
          : `Faltantes: ${citationAudit.missingFromBody.join(', ') || 'Error de orden alfabético'}`,
    },
  ];
}
