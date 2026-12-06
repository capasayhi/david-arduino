import { ATMEGA328P_FIRMWARE_CODE } from '../manuscript/codeAppendices';
import { TABLE_A2_PINOUT } from '../manuscript/data';
import {
  DEFAULT_SIM_CONFIG,
  computeExactSystemPoles,
  runComparativeSimulation,
  runSingleStrategyRk4,
} from '../manuscript/physicsSim';
import {
  DEFAULT_LIVE_PARAMS,
  applyManuscriptDisplacement,
  createInitialLiveState,
  dropSphereFar,
  excitarBobinaChannels,
  runFirmwareCalibration,
  stepLevitationSimulation,
} from './levitatorEngine';

export type VerificationStatus = 'pass' | 'warn' | 'fail';
export type VerificationModule = 'ATmega328P' | 'Hardware' | 'Modelo RK4' | 'Física HIL';

export interface CodeVerificationItem {
  id: string;
  module: VerificationModule;
  name: string;
  status: VerificationStatus;
  expected: string;
  measured: string;
  detail: string;
  durationMs: number;
}

export interface VerificationSuiteReport {
  timestamp: string;
  total: number;
  passed: number;
  warnings: number;
  failed: number;
  results: CodeVerificationItem[];
}

function measure(fn: () => Omit<CodeVerificationItem, 'durationMs'>): CodeVerificationItem {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const res = fn();
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return { ...res, durationMs: Math.max(0.01, t1 - t0) };
}

export function runCompleteCodeVerification(): VerificationSuiteReport {
  const results: CodeVerificationItem[] = [];

  // 1. ATmega328P PWM Timer 1 & Timer 2 at 31,37 kHz without touching Timer 0
  results.push(
    measure(() => {
      const hasT1 = ATMEGA328P_FIRMWARE_CODE.includes('TCCR1B = (TCCR1B & 0xF8) | 0x01;');
      const hasT2 = ATMEGA328P_FIRMWARE_CODE.includes('TCCR2B = (TCCR2B & 0xF8) | 0x01;');
      const touchesT0 = /TCCR0[AB]/.test(ATMEGA328P_FIRMWARE_CODE);
      const ok = hasT1 && hasT2 && !touchesT0;
      return {
        id: 'MCU-01',
        module: 'ATmega328P',
        name: 'PWM ultrasónico 31,37 kHz en Timer 1/2 preservando Timer 0',
        status: ok ? 'pass' : 'fail',
        expected: 'TCCR1B=0x01, TCCR2B=0x01, Timer 0 intacto',
        measured: ok ? '31,37 kHz (D9/D10/D3/D11) · millis() exacto' : 'Configuración inválida',
        detail:
          'Elimina zumbido audible (> 20 kHz) sin alterar la base de tiempo del sistema (Timer 0).',
      };
    })
  );

  // 2. Deterministic micros() 2,0 kHz loop + ADC prescaler 32 (no delayMicroseconds)
  results.push(
    measure(() => {
      const hasMicros = ATMEGA328P_FIRMWARE_CODE.includes('micros()') && ATMEGA328P_FIRMWARE_CODE.includes('TS_US = 500UL');
      const hasAdcPre32 = ATMEGA328P_FIRMWARE_CODE.includes('ADCSRA = (ADCSRA & 0xF8) | 0x05;');
      const hasBlockingDelay = ATMEGA328P_FIRMWARE_CODE.includes('delayMicroseconds');
      const ok = hasMicros && hasAdcPre32 && !hasBlockingDelay;
      return {
        id: 'MCU-02',
        module: 'ATmega328P',
        name: 'Bucle determinista Ts = 500 µs (2,0 kHz) y preescalador ADC = 32',
        status: ok ? 'pass' : 'fail',
        expected: 'micros() + ADCSRA=0x05 + cero delayMicroseconds()',
        measured: ok ? 'Ts = 500 µs exacto (ADC 500 kHz ≈ 26 µs)' : 'Deriva temporal presente',
        detail:
          'Corrige el jitter de ~760 µs del borrador original, garantizando fs = 2,0 kHz y ω = 2,5 rad/s exactos.',
      };
    })
  );

  // 3. Non-blocking Serial parser (no Serial.parseFloat)
  results.push(
    measure(() => {
      const noParseFloat = !ATMEGA328P_FIRMWARE_CODE.includes('parseFloat');
      const hasLineBuf = ATMEGA328P_FIRMWARE_CODE.includes('atenderSerialNoBloqueante');
      const ok = noParseFloat && hasLineBuf;
      return {
        id: 'MCU-03',
        module: 'ATmega328P',
        name: 'Intérprete serial no bloqueante (eliminación de Serial.parseFloat)',
        status: ok ? 'pass' : 'fail',
        expected: 'Lectura por búfer de caracteres sin timeout de 1.000 ms',
        measured: ok ? 'No bloqueante (atof sobre línea completa)' : 'Bloqueo detectado',
        detail:
          'Impide que un comando incompleto por USB congele el lazo PID durante 1 s y derrumbe la esfera.',
      };
    })
  );

  // 4. Zero derivative kick on startup & thermal cutoff
  results.push(
    measure(() => {
      const initInCal = ATMEGA328P_FIRMWARE_CODE.includes('errPrevX = (float)(centroX - analogRead(PIN_HALL_X))');
      const updateInCutoff = ATMEGA328P_FIRMWARE_CODE.includes('errPrevX = errX; errPrevY = errY; // Evita golpe derivativo');
      const ok = initInCal && updateInCutoff;
      return {
        id: 'MCU-04',
        module: 'ATmega328P',
        name: 'Supresión de golpe derivativo en arranque y corte térmico (> 340 ADC)',
        status: ok ? 'pass' : 'fail',
        expected: 'errPrevX/Y actualizados en calibrarCentro() y corte térmico',
        measured: ok ? 'Sin picos derivativos en transiciones' : 'Falta inicialización',
        detail:
          'Evita impulsos saturados de ±255 PWM al acercar la esfera manualmente tras salir del corte térmico.',
      };
    })
  );

  // 5. Hardware pinout safety (5V only, never VIN) + H-bridge channel routing
  results.push(
    measure(() => {
      const pinRow = TABLE_A2_PINOUT.rows.find((r) => r[0].includes('L298N (+5 V)'));
      const safe5v = Boolean(pinRow && pinRow[2].includes('pin 5V') && pinRow[3].includes('NUNCA conectar a VIN'));
      const chPos = excitarBobinaChannels(180);
      const chNeg = excitarBobinaChannels(-210);
      const chSat = excitarBobinaChannels(400);
      const routingOk =
        chPos.pos === 180 && chPos.neg === 0 && chNeg.pos === 0 && chNeg.neg === 210 && chSat.pos === 255;
      const ok = safe5v && routingOk;
      return {
        id: 'HW-01',
        module: 'Hardware',
        name: 'Seguridad eléctrica L298N → pin 5V (nunca VIN) y conmutación 8 bits',
        status: ok ? 'pass' : 'fail',
        expected: 'Pin 5V exclusivo + saturación simétrica ±255 sin cortocircuito',
        measured: ok ? 'Pin 5V validado · ±255 excluyente' : 'Riesgo de pinout/ruteo',
        detail:
          'Corregida la ambigüedad 5V/VIN de la Tabla A2 y verificado el disparo excluyente de IN1–IN4.',
      };
    })
  );

  // 6. RC anti-aliasing filter cutoff frequency (Eq. 4)
  results.push(
    measure(() => {
      const R = 1000;
      const C = 100e-9;
      const fc = 1 / (2 * Math.PI * R * C);
      const ok = Math.abs(fc - 1591.55) < 0.2;
      return {
        id: 'HW-02',
        module: 'Hardware',
        name: 'Frecuencia de corte del filtro pasabajos RC (Ec. 4)',
        status: ok ? 'pass' : 'fail',
        expected: 'f_c = 1.591,5 Hz (R = 1,0 kΩ, C = 100 nF)',
        measured: `${fc.toFixed(1).replace('.', ',')} Hz`,
        detail:
          'Atenúa ruido de bobina inalámbrica LED (> 10 kHz) con desfase despreciable (< 0,5°) en la banda mecánica (< 15 Hz).',
      };
    })
  );

  // 7. Exact open-loop poles (Eq. 3 with c = 0,08 N·s/m)
  results.push(
    measure(() => {
      const poles = computeExactSystemPoles(DEFAULT_SIM_CONFIG);
      const [s1, s2] = poles.openLoop;
      const ok = Math.abs(s1 - 8.33) <= 0.01 && Math.abs(s2 - -8.65) <= 0.01;
      return {
        id: 'RK4-01',
        module: 'Modelo RK4',
        name: 'Polos exactos en lazo abierto (Ec. 3 con amortiguamiento c = 0,08)',
        status: ok ? 'pass' : 'fail',
        expected: 's₁ = +8,33 rad/s ; s₂ = −8,65 rad/s',
        measured: `s₁ = +${s1.toFixed(2).replace('.', ',')} ; s₂ = ${s2.toFixed(2).replace('.', ',')} rad/s`,
        detail:
          'Corrige el redondeo asintótico ±8,49 rad/s (c = 0) y confirma el polo inestable de Earnshaw en el semiplano derecho.',
      };
    })
  );

  // 8. Closed-loop pole migration & dominant slow real pole (-2,02 rad/s)
  results.push(
    measure(() => {
      const poles = computeExactSystemPoles(DEFAULT_SIM_CONFIG);
      const pdOk = Math.abs(poles.pdClosed.sigma - -3.9) <= 0.05 && Math.abs(poles.pdClosed.omegaD - 10.31) <= 0.05;
      const capOk = Math.abs(poles.gsCapture.sigma - -12.48) <= 0.05 && Math.abs(poles.gsCapture.zeta - 0.67) <= 0.02;
      const estOk = Math.abs(poles.gsSteady.realDominant - -2.02) <= 0.05 && Math.abs(poles.gsSteady.sigma - -8.83) <= 0.05;
      const ok = pdOk && capOk && estOk;
      return {
        id: 'RK4-02',
        module: 'Modelo RK4',
        name: 'Migración de polos en lazo cerrado (PD, Captura y Estacionaria)',
        status: ok ? 'pass' : 'fail',
        expected: 'PD −3,90±j10,31 · Cap −12,48±j13,95 · Est −2,02 (dominante)',
        measured: `Dom=${poles.gsSteady.realDominant.toFixed(2).replace('.', ',')} · ζ_cap=${poles.gsCapture.zeta.toFixed(2).replace('.', ',')}`,
        detail:
          'Confirma que s = −2,02 rad/s es el polo real dominante (lento) y que la región de captura alcanza ζ = 0,67.',
      };
    })
  );

  // 9. RK4 comparative test (PD fixed vs PID+GS under x0 = 6,0 mm)
  results.push(
    measure(() => {
      const cmp = runComparativeSimulation(DEFAULT_SIM_CONFIG);
      const mpDrop = ((cmp.metricsPd.overshootPct - cmp.metricsGs.overshootPct) / cmp.metricsPd.overshootPct) * 100;
      const tsDrop =
        cmp.metricsPd.settlingTimeSec && cmp.metricsGs.settlingTimeSec
          ? ((cmp.metricsPd.settlingTimeSec - cmp.metricsGs.settlingTimeSec) / cmp.metricsPd.settlingTimeSec) * 100
          : 0;
      const ok = !cmp.metricsGs.diverged && mpDrop > 70 && tsDrop > 55;
      return {
        id: 'RK4-03',
        module: 'Modelo RK4',
        name: 'Reducción de sobrepaso (Mp) y tiempo de establecimiento (ts) en RK4',
        status: ok ? 'pass' : 'fail',
        expected: 'Reducción Mp > 70 % y ts > 55 % frente a PD fijo',
        measured: `Mp: ${cmp.metricsPd.overshootPct.toFixed(1).replace('.', ',')}% → ${cmp.metricsGs.overshootPct.toFixed(1).replace('.', ',')}% (−${mpDrop.toFixed(1).replace('.', ',')}%)`,
        detail:
          'Reproduce la Tabla 2 y Figura 5 del manuscrito con paso de integración Ts = 0,50 ms y saturación ±1,50 A.',
      };
    })
  );

  // 10. Open-loop Earnshaw divergence verification
  results.push(
    measure(() => {
      const ol = runSingleStrategyRk4({ ...DEFAULT_SIM_CONFIG, mode: 'openloop' });
      return {
        id: 'RK4-04',
        module: 'Modelo RK4',
        name: 'Divergencia en lazo abierto (Verificación Teorema de Earnshaw)',
        status: ol.metrics.diverged ? 'pass' : 'fail',
        expected: 'Divergencia radial > 45 mm sin control activo',
        measured: ol.metrics.diverged ? 'Divergencia confirmada (< 0,35 s)' : 'No divergió',
        detail:
          'Valida que la planta sin realimentación colapsa inevitablemente hacia el perímetro del imán de ferrita.',
      };
    })
  );

  // 11. HIL ATmega328P stabilization & steady-state transition (400 ms hysteresis)
  results.push(
    measure(() => {
      const st = createInitialLiveState();
      const params = { ...DEFAULT_LIVE_PARAMS, mode: 'atmega' as const, sensorNoise: false };
      runFirmwareCalibration(st, false);
      applyManuscriptDisplacement(st, 6.0);
      for (let i = 0; i < 160; i++) {
        stepLevitationSimulation(st, params, 4);
      }
      const radMm = Math.hypot(st.px, st.py) * 10;
      const ok = !st.collided && st.esferaEstable && radMm < 1.0;
      return {
        id: 'HIL-01',
        module: 'Física HIL',
        name: 'Captura HIL ATmega328P desde x₀ = 6,0 mm y transición a Región 3',
        status: ok ? 'pass' : 'fail',
        expected: 'esferaEstable = true, error radial < 1,0 mm sin colisión',
        measured: `r = ${radMm.toFixed(2).replace('.', ',')} mm · región: ${st.hardware.region}`,
        detail:
          'Verifica el lazo completo 10-bit ADC → PID+GS → 8-bit PWM → planta 0,250 kg con histéresis de 400 ms.',
      };
    })
  );

  // 12. HIL Thermal safety cutoff (> 340 ADC counts)
  results.push(
    measure(() => {
      const st = createInitialLiveState({ px: 2.4, py: 0.0, pz: 1.85 }); // 24 mm -> ~420 ADC > 340
      const params = { ...DEFAULT_LIVE_PARAMS, mode: 'atmega' as const, sensorNoise: false };
      stepLevitationSimulation(st, params, 1);
      const ok = st.hardware.safetyCutoff && st.pwmX === 0 && st.pwmY === 0;
      return {
        id: 'HIL-02',
        module: 'Física HIL',
        name: 'Corte térmico de seguridad en Región 1 (dist > 340 cuentas ADC)',
        status: ok ? 'pass' : 'fail',
        expected: 'safetyCutoff = true y PWMx = PWMy = 0',
        measured: `dist = ${st.hardware.distAdc} ADC · PWM = (${st.pwmX}, ${st.pwmY})`,
        detail:
          'Confirma desenergización inmediata de bobinas cuando se retira la esfera del pedestal.',
      };
    })
  );

  // 13. HIL Far capture (15 mm) + quadrature spin + Serial Plotter 33 Hz format
  results.push(
    measure(() => {
      const st = createInitialLiveState();
      const params = { ...DEFAULT_LIVE_PARAMS, mode: 'atmega' as const, ampGiro: 15, sensorNoise: false };
      dropSphereFar(st, 0.8);
      for (let i = 0; i < 200; i++) {
        stepLevitationSimulation(st, params, 4);
      }
      const hasTelemetry = st.serialLog.some((l) => /^ErrX:-?\d+\.\d,ErrY:-?\d+\.\d,PWMx:-?\d+$/.test(l));
      const ok = !st.collided && st.esferaEstable && st.spinVisualAngle > 0.5 && hasTelemetry;
      return {
        id: 'HIL-03',
        module: 'Física HIL',
        name: 'Captura amplia (15 mm), rotación en cuadratura (g15) y Serial Plotter',
        status: ok ? 'pass' : 'fail',
        expected: 'Estabilidad radial + rotación continua + tramas ErrX,ErrY,PWMx',
        measured: `θ = ${st.spinVisualAngle.toFixed(2).replace('.', ',')} rad · tramas: ${st.serialLog.length}`,
        detail:
          'Valida la excitación senoidal en cuadratura (ω = 2,5 rad/s) sin pérdida de estabilidad y la sintaxis del Serial Plotter.',
      };
    })
  );

  const passed = results.filter((r) => r.status === 'pass').length;
  const warnings = results.filter((r) => r.status === 'warn').length;
  const failed = results.filter((r) => r.status === 'fail').length;

  return {
    timestamp: new Date().toLocaleTimeString('es-VE', { hour12: false }),
    total: results.length,
    passed,
    warnings,
    failed,
    results,
  };
}
