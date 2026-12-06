import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_METADATA } from './data';
import {
  buildBundleReadmeText,
  buildProjectBundleManifest,
} from './bundleExporter';

test('bundle manifest includes .docx, Arduino .ino in matching folder, Python RK4 script, all 5 figures, and README', () => {
  const manifest = buildProjectBundleManifest(DEFAULT_METADATA, {
    fig6BenchPhoto: null,
    fig7SerialPlotter: null,
  });

  assert.equal(manifest.docxFilename, 'Moncada, et. al., (2026). [Mecanica].docx');
  assert.equal(manifest.zipFilename, 'Moncada_et_al_2026_Mecanica_Paquete_Completo.zip');
  assert.equal(
    manifest.arduinoSketchPath,
    'codigo/firmware_levitador_atmega328p/firmware_levitador_atmega328p.ino'
  );
  assert.equal(manifest.pythonVerifierPath, 'codigo/verificacion_rk4_levitador.py');
  assert.equal(manifest.figurePaths.length, 5);
  assert.equal(manifest.allPaths.length, 9); // 1 docx + 2 code + 5 figs + 1 readme

  const readme = buildBundleReadmeText(manifest);
  assert.ok(readme.includes('Arduino Uno'));
  assert.ok(readme.includes(manifest.docxFilename));
  assert.ok(readme.includes(manifest.arduinoSketchPath));
  assert.ok(readme.includes(manifest.pythonVerifierPath));
});

test('bundle manifest appends uploaded experimental figures 6 and 7 when provided', () => {
  const manifest = buildProjectBundleManifest(DEFAULT_METADATA, {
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
  });

  assert.equal(manifest.figurePaths.length, 7);
  assert.ok(manifest.figurePaths.includes('figuras/figura6_banco_experimental.jpg'));
  assert.ok(manifest.figurePaths.includes('figuras/figura7_serial_plotter.png'));
  assert.equal(manifest.allPaths.length, 11);
});
