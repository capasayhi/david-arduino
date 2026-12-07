import JSZip from 'jszip';
import {
  AuthorMetadata,
  ExperimentalSlotsState,
  MANUSCRIPT_FIGURES,
  UploadedBenchImage,
} from './data';
import {
  ATMEGA328P_FIRMWARE_CODE,
  PYTHON_RK4_VERIFICATION_CODE,
} from './codeAppendices';
import { OFFICIAL_RECAUDOS } from './officialDocs';
import { sanitizeUcvFilename, stripAccentsAndSpecials } from './compliance';
import { buildManuscriptDocxBlob } from './docxExporter';

export interface ProjectBundleManifest {
  zipFilename: string;
  docxFilename: string;
  arduinoSketchPath: string;
  pythonVerifierPath: string;
  readmePath: string;
  figurePaths: string[];
  recaudoPaths: string[];
  allPaths: string[];
}

export interface ProjectBundleResult {
  zipFilename: string;
  docxFilename: string;
  fileCount: number;
  includedFiles: string[];
}

function getExtensionFromUploaded(img: UploadedBenchImage): 'jpg' | 'png' {
  const isJpg =
    img.dataUrl.startsWith('data:image/jpeg') ||
    img.dataUrl.startsWith('data:image/jpg') ||
    /\.(jpe?g)$/i.test(img.filename);
  return isJpg ? 'jpg' : 'png';
}

function decodeDataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

export function buildProjectBundleManifest(
  meta: AuthorMetadata,
  experimentalSlots?: ExperimentalSlotsState,
  includeRecaudos = true
): ProjectBundleManifest {
  const docxFilename = sanitizeUcvFilename(meta);
  const last = stripAccentsAndSpecials(meta.firstAuthorLastName) || 'Autor';
  const year = meta.year.replace(/[^0-9]/g, '').slice(0, 4) || '2026';
  const area = stripAccentsAndSpecials(meta.area) || 'Mecanica';
  const zipFilename = `${last}_et_al_${year}_${area}_Paquete_Completo.zip`;

  // Arduino IDE requiere que el archivo .ino viva dentro de una carpeta con el mismo nombre exacto
  const arduinoSketchPath = 'codigo/firmware_levitador_atmega328p/firmware_levitador_atmega328p.ino';
  const pythonVerifierPath = 'codigo/verificacion_rk4_levitador.py';
  const readmePath = 'LEEME_PAQUETE.txt';

  const figurePaths = MANUSCRIPT_FIGURES.map((fig) => {
    const override = fig.slotKey ? experimentalSlots?.[fig.slotKey] : null;
    if (override) {
      const ext = getExtensionFromUploaded(override);
      return `figuras/figura${fig.number}_personalizada.${ext}`;
    }
    const basename = fig.src.split('/').pop() ?? `figura${fig.number}.png`;
    return `figuras/${basename}`;
  });

  const recaudoPaths = includeRecaudos
    ? OFFICIAL_RECAUDOS.map((r) => `recaudos/${r.pdfFilename}`)
    : [];

  const allPaths = [
    docxFilename,
    ...recaudoPaths,
    arduinoSketchPath,
    pythonVerifierPath,
    ...figurePaths,
    readmePath,
  ];

  return {
    zipFilename,
    docxFilename,
    arduinoSketchPath,
    pythonVerifierPath,
    readmePath,
    figurePaths,
    recaudoPaths,
    allPaths,
  };
}

export function buildBundleReadmeText(manifest: ProjectBundleManifest): string {
  return [
    '======================================================================',
    'PAQUETE COMPLETO DEL PROYECTO — LEVITADOR MAGNÉTICO 2D (PID + GS)',
    'Autores: E. Moncada, A. Malaver & J. D. Almeida · Escuela de Ingeniería Mecánica, UCV',
    'Profesor: Gabriel Nohra · Laboratorio de Controles Automáticos',
    '======================================================================',
    '',
    'CONTENIDO INCLUIDO EN ESTE ARCHIVO ZIP:',
    `1. Documento editable Word (.docx) con portada UCV: ${manifest.docxFilename}`,
    `2. Recaudos oficiales firmados (${manifest.recaudoPaths.length} PDF en /recaudos/)`,
    `3. Firmware Arduino C++ (ATmega328P): ${manifest.arduinoSketchPath}`,
    `4. Script de verificación numérica RK4 (Python 3): ${manifest.pythonVerifierPath}`,
    `5. Figuras reales en alta resolución (${manifest.figurePaths.length} archivos en /figuras/)`,
    '',
    'INSTRUCCIONES DE COMPILACIÓN DEL FIRMWARE (ARDUINO IDE 1.8.19 / 2.x):',
    '- Extraiga la carpeta completa antes de abrir el archivo .ino.',
    '- Abra "codigo/firmware_levitador_atmega328p/firmware_levitador_atmega328p.ino".',
    '- En Herramientas -> Placa, seleccione "Arduino Uno" o "Arduino Nano" (ATmega328P).',
    '- No requiere librerías externas (solo cabeceras nativas AVR).',
    '- SEGURIDAD ELÉCTRICA: Desconecte físicamente el puente +5V del L298N antes de',
    '  conectar el puerto USB al computador. Conmute el selector 4PDT solo con 12 V apagado.',
    '',
    'VERIFICACIÓN NUMÉRICA EN PYTHON 3:',
    '- Requisitos: Python 3 y NumPy (pip install numpy).',
    '- Ejecute: python codigo/verificacion_rk4_levitador.py',
    '- Reproduce los polos exactos (+8,33 y -8,65 rad/s) y las métricas de la Tabla 2.',
    '',
    'DOCUMENTO WORD (.docx) Y RECAUDOS:',
    '- Incluye portada institucional UCV con logos, 7 figuras reales en PNG (incluyendo',
    '  modelo CAD 3D en Fusion 360 y prototipo físico en banco), declaraciones completas y APA 7.ª.',
    '- La carpeta /recaudos/ incluye el Formulario de Entrega, Carta de Originalidad y',
    '  Carta de Declaración de Conflicto de Intereses firmados en PDF.',
    '',
  ].join('\r\n');
}

export async function exportCompleteProjectBundle(
  meta: AuthorMetadata,
  experimentalSlots?: ExperimentalSlotsState,
  authToken?: string | null
): Promise<ProjectBundleResult> {
  const includeRecaudos = Boolean(authToken);
  const manifest = buildProjectBundleManifest(meta, experimentalSlots, includeRecaudos);
  const zip = new JSZip();

  // 1. Generar el documento Word completo (.docx) con portada UCV y 7 figuras
  const { blob: docxBlob } = await buildManuscriptDocxBlob(meta, experimentalSlots);
  zip.file(manifest.docxFilename, docxBlob);

  // 2. Empaquetar el firmware C++ ATmega328P dentro de su carpeta homónima para Arduino IDE
  zip.file(manifest.arduinoSketchPath, ATMEGA328P_FIRMWARE_CODE);

  // 3. Empaquetar el verificador numérico RK4 en Python
  zip.file(manifest.pythonVerifierPath, PYTHON_RK4_VERIFICATION_CODE);

  // 4. Empaquetar las 7 figuras reales (respetando sustituciones locales si existen)
  await Promise.all(
    MANUSCRIPT_FIGURES.map(async (fig, idx) => {
      const targetPath = manifest.figurePaths[idx];
      const override = fig.slotKey ? experimentalSlots?.[fig.slotKey] : null;
      if (override) {
        zip.file(targetPath, decodeDataUrlToBytes(override.dataUrl));
        return;
      }
      const res = await fetch(fig.src);
      if (!res.ok) {
        throw new Error(`No se pudo empaquetar la figura ${fig.number} (${res.status}).`);
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      zip.file(targetPath, bytes);
    })
  );

  // 5. Empaquetar los 3 recaudos oficiales en PDF (requiere sesión verificada de autor)
  if (authToken) {
    await Promise.all(
      OFFICIAL_RECAUDOS.map(async (rec) => {
        const res = await fetch(`/api/author/recaudos/${encodeURIComponent(rec.pdfFilename)}`, {
          headers: { Authorization: `Bearer ${authToken}` },
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error(`No se pudo empaquetar el recaudo ${rec.pdfFilename} (${res.status}).`);
        }
        const bytes = new Uint8Array(await res.arrayBuffer());
        zip.file(`recaudos/${rec.pdfFilename}`, bytes);
      })
    );
  }

  // 6. Empaquetar guía rápida de compilación y entrega
  zip.file(manifest.readmePath, buildBundleReadmeText(manifest));

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = manifest.zipFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return {
    zipFilename: manifest.zipFilename,
    docxFilename: manifest.docxFilename,
    fileCount: manifest.allPaths.length,
    includedFiles: manifest.allPaths,
  };
}
