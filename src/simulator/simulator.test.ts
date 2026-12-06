import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LIVE_PARAMS,
  applyLateralPush,
  applyManuscriptDisplacement,
  createInitialLiveState,
  dropSphereFar,
  excitarBobinaChannels,
  readHallSensorsAdc10,
  runFirmwareCalibration,
  stepLevitationSimulation,
} from './levitatorEngine';
import { runCompleteCodeVerification } from './codeVerifier';
import { buildTelemetryWindow, computeLivePidMetrics } from './d3TelemetryUtils';

test('D3 telemetry window builder and PID metrics match ATmega328P 8-bit PWM (±255) and 1.6 mm steady band', () => {
  const st = createInitialLiveState({ px: 0.6, py: -0.25, pz: 1.85 });
  const params = { ...DEFAULT_LIVE_PARAMS, mode: 'atmega' as const, sensorNoise: false };
  for (let i = 0; i < 180; i++) {
    stepLevitationSimulation(st, params, 4);
  }
  assert.ok(st.history.length > 100);
  const last = st.history[st.history.length - 1];
  assert.ok(last.radialErrMm < 1.2, `Expected settled radial error < 1.2 mm, got ${last.radialErrMm}`);

  const win = buildTelemetryWindow(st.history, 3.2);
  assert.ok(win.points.length > 0);
  assert.deepEqual(win.pwmDomain, [-275, 275]);

  const metrics = computeLivePidMetrics(win.points);
  assert.equal(metrics.inEquilibriumBand, true);
  assert.ok(metrics.peakPwmAbs > 0 && metrics.peakPwmAbs <= 255);
  assert.ok(metrics.peakPwmDutyPct > 0 && metrics.peakPwmDutyPct <= 100);
});

test('Hall 49E 10-bit ADC model and L298N 8-bit H-bridge routing match ATmega328P specs', () => {
  const center = readHallSensorsAdc10(0, 0, 0, 0);
  assert.equal(center.adcX, 512);
  assert.equal(center.adcY, 512);

  assert.deepEqual(excitarBobinaChannels(180), { pos: 180, neg: 0 });
  assert.deepEqual(excitarBobinaChannels(-210), { pos: 0, neg: 210 });
  assert.deepEqual(excitarBobinaChannels(400), { pos: 255, neg: 0 });
});

test('ATmega328P HIL mode stabilizes x0=6mm, transitions to steady state, recovers from push, and enforces 340 ADC thermal cutoff', () => {
  const state = createInitialLiveState();
  const params = { ...DEFAULT_LIVE_PARAMS, mode: 'atmega' as const, sensorNoise: false };

  runFirmwareCalibration(state, false);
  applyManuscriptDisplacement(state, 6.0);
  for (let i = 0; i < 180; i++) {
    stepLevitationSimulation(state, params, 4);
  }
  assert.equal(state.collided, false);
  assert.equal(state.esferaEstable, true);
  assert.ok(Math.hypot(state.px, state.py) * 10 < 1.0);

  applyLateralPush(state);
  for (let i = 0; i < 140; i++) {
    stepLevitationSimulation(state, params, 4);
  }
  assert.equal(state.collided, false);
  assert.ok(Math.hypot(state.px, state.py) * 10 < 1.2);

  // Far drop 15 mm captures cleanly
  dropSphereFar(state, 0.9);
  for (let i = 0; i < 200; i++) {
    stepLevitationSimulation(state, params, 4);
  }
  assert.equal(state.collided, false);
  assert.equal(state.esferaEstable, true);

  // Beyond 340 ADC (~24 mm) triggers thermal safety cutoff
  const farState = createInitialLiveState({ px: 2.4, py: 0, pz: 1.85 });
  stepLevitationSimulation(farState, params, 1);
  assert.equal(farState.hardware.safetyCutoff, true);
  assert.equal(farState.pwmX, 0);
});

test('Analog HCNT mode stabilizes x0=6mm with slower decay and Open-loop diverges (Earnshaw)', () => {
  const anState = createInitialLiveState({ px: 0.6, py: 0, pz: 1.85 });
  const anParams = { ...DEFAULT_LIVE_PARAMS, mode: 'analog' as const, sensorNoise: false };
  for (let i = 0; i < 220; i++) {
    stepLevitationSimulation(anState, anParams, 4);
  }
  assert.equal(anState.collided, false);
  assert.ok(Math.hypot(anState.px, anState.py) * 10 < 1.0);

  const olState = createInitialLiveState({ px: 0.6, py: 0, pz: 1.85 });
  const olParams = { ...DEFAULT_LIVE_PARAMS, mode: 'openloop' as const, sensorNoise: false };
  for (let i = 0; i < 80; i++) {
    stepLevitationSimulation(olState, olParams, 4);
  }
  assert.equal(olState.collided, true);
});

test('Automated 13-point Code Verification Suite executes with 13/13 passes and 0 failures', () => {
  const report = runCompleteCodeVerification();
  assert.equal(report.total, 13);
  assert.equal(
    report.failed,
    0,
    `Unexpected verification failures: ${JSON.stringify(
      report.results.filter((r) => r.status !== 'pass'),
      null,
      2
    )}`
  );
  assert.equal(report.passed, 13);
  assert.equal(report.warnings, 0);
});
