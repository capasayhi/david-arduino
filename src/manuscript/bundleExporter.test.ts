import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_METADATA } from './data';
import {
  buildBundleReadmeText,
  buildProjectBundleManifest,
} from './bundleExporter';

test('bundle manifest includes .docx, 3 signed PDF recaudos, Arduino .ino, Python RK4 script, all 7 real figures, and README', () => {
  const manifest = buildProjectBundleManifest(
    DEFAULT_METADATA,
    {
      fig6BenchPhoto: null,
      fig7SerialPlotter: null,
    },
    true
  );

  assert.equal(manifest.docxFilename, 'Moncada, et. al., (2026). [Mecanica].docx');
  assert.equal(manifest.zipFilename, 'Moncada_et_al_2026_Mecanica_Paquete_Completo.zip');
  assert.equal(
    manifest.arduinoSketchPath,
    'codigo/firmware_levitador_atmega328p/firmware_levitador_atmega328p.ino'
  );
  assert.equal(manifest.pythonVerifierPath, 'codigo/verificacion_rk4_levitador.py');
  assert.equal(manifest.figurePaths.length, 7);
  assert.ok(manifest.figurePaths.includes('figuras/figura6_cad_3d.png'));
  assert.ok(manifest.figurePaths.includes('figuras/figura7_prototipo_banco.png'));
  assert.equal(manifest.recaudoPaths.length, 3);
  assert.ok(manifest.recaudoPaths.includes('recaudos/1_Formulario_de_Entrega.pdf'));
  assert.ok(manifest.recaudoPaths.includes('recaudos/2_Carta_de_Originalidad.pdf'));
  assert.ok(
    manifest.recaudoPaths.includes('recaudos/3_Carta_Declaracion_Conflicto_Intereses.pdf')
  );
  assert.equal(manifest.allPaths.length, 14); // 1 docx + 3 recaudos + 2 code + 7 figs + 1 readme

  const readme = buildBundleReadmeText(manifest);
  assert.ok(readme.includes('Arduino Uno'));
  assert.ok(readme.includes('J. D. Almeida'));
  assert.ok(readme.includes(manifest.docxFilename));
  assert.ok(readme.includes(manifest.arduinoSketchPath));
  assert.ok(readme.includes(manifest.pythonVerifierPath));
});

test('bundle manifest replaces figure 6 and 7 paths when custom overrides are uploaded', () => {
  const manifest = buildProjectBundleManifest(
    DEFAULT_METADATA,
    {
      fig6BenchPhoto: {
        dataUrl: 'data:image/jpeg;base64,AAAA',
        filename: 'montaje.jpg',
        width: 1600,
        height: 1000,
      },
      fig7SerialPlotter: {
        dataUrl: 'data:image/png;base64,BBBB',
        filename: 'plotter.png',
        width: 1600,
        height: 900,
      },
    },
    true
  );

  assert.equal(manifest.figurePaths.length, 7);
  assert.ok(manifest.figurePaths.includes('figuras/figura6_personalizada.jpg'));
  assert.ok(manifest.figurePaths.includes('figuras/figura7_personalizada.png'));
  assert.equal(manifest.allPaths.length, 14);
});
