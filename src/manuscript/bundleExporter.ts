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
import { sanitizeUcvFilename, stripAccentsAndSpecials } from './compliance';
import { buildManuscriptDocxBlob } from './docxExporter';

export interface ProjectBundleManifest {
  zipFilename: string;
  docxFilename: string;
  arduinoSketchPath: string;
  pythonVerifierPath: string;
  readmePath: string;
  figurePaths: string[];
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
  experimentalSlots?: ExperimentalSlotsState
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
    const basename = fig.src.split('/').pop() ?? `figura${fig.number}.png`;
    return `figuras/${basename}`;
  });

  if (experimentalSlots?.fig6BenchPhoto) {
    const ext = getExtensionFromUploaded(experimentalSlots.fig6BenchPhoto);
    figurePaths.push(`figuras/figura6_banco_experimental.${ext}`);
  }
  if (experimentalSlots?.fig7SerialPlotter) {
    const ext = getExtensionFromUploaded(experimentalSlots.fig7SerialPlotter);
    figurePaths.push(`figuras/figura7_serial_plotter.${ext}`);
  }

  const allPaths = [
    docxFilename,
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
    allPaths,
  };
}

export function buildBundleReadmeText(manifest: ProjectBundleManifest): string {
  return [
    '======================================================================',
    'PAQUETE COMPLETO DEL PROYECTO — LEVITADOR MAGNÉTICO 2D (PID + GS)',
    'Autores: E. Moncada & A. Malaver · Escuela de Ingeniería Mecánica, UCV',
    '======================================================================',
    '',
    'CONTENIDO INCLUIDO EN ESTE ARCHIVO ZIP:',
    `1. Documento editable Word (.docx): ${manifest.docxFilename}`,
    `2. Firmware Arduino C++ (ATmega328P): ${manifest.arduinoSketchPath}`,
    `3. Script de verificación numérica RK4 (Python 3): ${manifest.pythonVerifierPath}`,
    `4. Figuras en alta resolución (${manifest.figurePaths.length} archivos en /figuras/)`,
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
    'DOCUMENTO WORD (.docx):',
    '- Incluye las 5 figuras reales en PNG y el formato completo listo para entrega.',
    '- Si las Figuras 6 y 7 aún muestran recuadros reservados, inserte las fotografías',
    '  reales del banco experimental directamente en la Sección 3.3.',
    '',
  ].join('\r\n');
}

export async function exportCompleteProjectBundle(
  meta: AuthorMetadata,
  experimentalSlots?: ExperimentalSlotsState
): Promise<ProjectBundleResult> {
  const manifest = buildProjectBundleManifest(meta, experimentalSlots);
  const zip = new JSZip();

  // 1. Generar el documento Word completo (.docx)
  const { blob: docxBlob } = await buildManuscriptDocxBlob(meta, experimentalSlots);
  zip.file(manifest.docxFilename, docxBlob);

  // 2. Empaquetar el firmware C++ ATmega328P dentro de su carpeta homónima para Arduino IDE
  zip.file(manifest.arduinoSketchPath, ATMEGA328P_FIRMWARE_CODE);

  // 3. Empaquetar el verificador numérico RK4 en Python
  zip.file(manifest.pythonVerifierPath, PYTHON_RK4_VERIFICATION_CODE);

  // 4. Empaquetar todas las figuras reales en alta resolución
  await Promise.all(
    MANUSCRIPT_FIGURES.map(async (fig) => {
      const res = await fetch(fig.src);
      if (!res.ok) {
        throw new Error(`No se pudo empaquetar la figura ${fig.number} (${res.status}).`);
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      const basename = fig.src.split('/').pop() ?? `figura${fig.number}.png`;
      zip.file(`figuras/${basename}`, bytes);
    })
  );

  // 5. Empaquetar Figuras 6 y 7 si fueron cargadas en la sesión
  if (experimentalSlots?.fig6BenchPhoto) {
    const ext = getExtensionFromUploaded(experimentalSlots.fig6BenchPhoto);
    zip.file(
      `figuras/figura6_banco_experimental.${ext}`,
      decodeDataUrlToBytes(experimentalSlots.fig6BenchPhoto.dataUrl)
    );
  }
  if (experimentalSlots?.fig7SerialPlotter) {
    const ext = getExtensionFromUploaded(experimentalSlots.fig7SerialPlotter);
    zip.file(
      `figuras/figura7_serial_plotter.${ext}`,
      decodeDataUrlToBytes(experimentalSlots.fig7SerialPlotter.dataUrl)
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
