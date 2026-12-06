import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_METADATA,
  MANUSCRIPT_ABSTRACT,
  MANUSCRIPT_PROSE,
  REFERENCES,
} from './data';
import {
  runFullComplianceAudit,
  sanitizeUcvFilename,
  validateAbstractRules,
  validateCitationIntegrity,
  validateConclusionRules,
} from './compliance';
import {
  DEFAULT_SIM_CONFIG,
  computeExactSystemPoles,
  runComparativeSimulation,
  runSingleStrategyRk4,
} from './physicsSim';

test('sanitizeUcvFilename formats Moncada et al. [Mecanica] and single authors without accents', () => {
  assert.equal(
    sanitizeUcvFilename(DEFAULT_METADATA),
    'Moncada, et. al., (2026). [Mecanica].docx'
  );

  const single = sanitizeUcvFilename({
    ...DEFAULT_METADATA,
    firstAuthorLastName: 'Pérez-García',
    firstAuthorInitial: 'j',
    hasMultipleAuthors: false,
    year: '2026',
    area: 'Eléctrica',
  });
  assert.equal(single, 'Perez-Garcia, J. (2026). [Electrica].docx');
});

test('Resumen and Abstract pass strict UCV 2026-1 rules (single paragraph, <=10 lines, zero acronyms/formulas)', () => {
  const resEs = validateAbstractRules(MANUSCRIPT_ABSTRACT.resumen);
  assert.equal(resEs.singleParagraph, true);
  assert.ok(resEs.estimatedLines <= 10, `Expected <=10 lines, got ${resEs.estimatedLines}`);
  assert.deepEqual(resEs.forbiddenMatches, []);
  assert.equal(resEs.valid, true);

  const resEn = validateAbstractRules(MANUSCRIPT_ABSTRACT.abstract);
  assert.equal(resEn.singleParagraph, true);
  assert.ok(resEn.estimatedLines <= 10, `Expected <=10 lines, got ${resEn.estimatedLines}`);
  assert.deepEqual(resEn.forbiddenMatches, []);
  assert.equal(resEn.valid, true);

  const invalid = validateAbstractRules('Control PID con ATmega328P y L298N (Earnshaw, 1842).');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.forbiddenMatches.length >= 2);
});

test('Bidirectional APA 7th citation integrity holds for all 9 real references', () => {
  const body = [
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
  const result = validateCitationIntegrity(body, REFERENCES);
  assert.deepEqual(result.missingFromBody, []);
  assert.equal(result.citedCount, 9);
  assert.equal(result.valid, true);
});

test('Conclusions contain zero citations and zero figure/table/equation references', () => {
  const check = validateConclusionRules(MANUSCRIPT_PROSE.conclusiones);
  assert.equal(check.hasCitations, false);
  assert.equal(check.hasFigureOrTableRefs, false);
  assert.equal(check.valid, true);
});

test('Full 13-point UCV & scientific compliance audit passes with zero failures', () => {
  const checks = runFullComplianceAudit(DEFAULT_METADATA);
  assert.equal(checks.length, 13);
  const failures = checks.filter((c) => c.status !== 'pass');
  assert.deepEqual(failures, []);
});

test('Exact pole analysis and RK4 simulation reproduce corrected open-loop poles (+8.33, -8.65) and GS advantage', () => {
  const poles = computeExactSystemPoles(DEFAULT_SIM_CONFIG);
  assert.deepEqual(poles.openLoop, [8.33, -8.65]);
  assert.equal(poles.gsSteady.realDominant, -2.02);
  assert.equal(poles.gsCapture.zeta, 0.67);

  const cmp = runComparativeSimulation(DEFAULT_SIM_CONFIG);
  assert.equal(cmp.metricsGs.diverged, false);
  assert.ok(cmp.metricsGs.overshootPct < cmp.metricsPd.overshootPct * 0.3);
  assert.ok(
    cmp.metricsGs.settlingTimeSec !== null &&
      cmp.metricsPd.settlingTimeSec !== null &&
      cmp.metricsGs.settlingTimeSec < cmp.metricsPd.settlingTimeSec * 0.5
  );

  const ol = runSingleStrategyRk4({ ...DEFAULT_SIM_CONFIG, mode: 'openloop' });
  assert.equal(ol.metrics.diverged, true);
});
