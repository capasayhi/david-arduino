export type ControlMode = 'atmega' | 'analog' | 'openloop';

export interface LiveSimParams {
  mode: ControlMode;
  // ATmega328P Modo 2 Digital (cuentas PWM / cuentas ADC, o equivalentes SI)
  kpBase: number;         // default 2,20 (corresponde a Kp_est = 32,0 A/m)
  kiBase: number;         // default 0,015 (corresponde a Ki_est = 40,0 A/(m·s))
  kdBase: number;         // default 12,50 (corresponde a Kd_est = 2,20 A·s/m)
  kpMultCap: number;      // default 1,65
  kdMultCap: number;      // default 1,75
  gainScheduling: boolean;// activar/desactivar región de captura
  ampGiro: number;        // 0 a 45 cuentas PWM (comando g15 -> 15 cuentas)
  omegaGiro: number;      // default 2,5 rad/s
  sensorNoise: boolean;   // ruido Hall 49E filtrado por RC (f_c = 1.591,5 Hz)
}

export interface TelemetryPoint {
  t: number;
  posXmm: number;
  posYmm: number;
  deltaZmm: number;
  refXmm: number;
  refYmm: number;
  errXmm: number;
  errYmm: number;
  radialErrMm: number;
  pwmX: number; // -255 a +255 (8 bits, 31,37 kHz)
  pwmY: number; // -255 a +255
  pwmZ: number; // 0 (arquitectura 2D; sustentación vertical pasiva por anillo de ferrita)
  currentXA: number;
  currentYA: number;
}

export interface HardwareTelemetry {
  adcX: number;           // 0..1023 (ATmega328P ADC 10 bits, reposo ~512)
  adcY: number;           // 0..1023
  centroX: number;
  centroY: number;
  distAdc: number;        // norma radial en cuentas ADC
  in1XPos: number;        // D9 (Timer 1, 0..255)
  in2XNeg: number;        // D10 (Timer 1, 0..255)
  in3YPos: number;        // D3 (Timer 2, 0..255)
  in4YNeg: number;        // D11 (Timer 2, 0..255)
  coilXp: number;         // -255..+255 visual bobina XL/XR
  coilXn: number;
  coilYp: number;
  coilYn: number;
  region: 'termica' | 'captura' | 'estacionaria' | 'analogico' | 'abierto';
  esferaEstable: boolean;
  enCaptura: boolean;
  safetyCutoff: boolean;
  wirelessLedIntensity: number; // 0..1 bobina inalámbrica LED
}

export interface LiveSimState {
  // Coordenadas en cm (compatibles con escena 3D donde 1 u = 1 cm)
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;

  // Estados internos del firmware ATmega328P
  centroX: number;
  centroY: number;
  intX: number;
  intY: number;
  errPrevX: number;
  errPrevY: number;
  angGiro: number;
  spinVisualAngle: number;
  tSim: number;
  tEstableMs: number;
  tLastTelemetryMs: number;
  esferaEstable: boolean;

  // Salidas actuales
  pwmX: number;
  pwmY: number;
  pwmZ: number;
  collided: boolean;

  hardware: HardwareTelemetry;
  trail: Array<{ x: number; y: number; z: number }>;
  history: TelemetryPoint[];
  serialLog: string[];
  prngState: number;
}

export const PLANT_CONSTANTS = {
  // Geometría real de la base HCNT y esfera levitante (cm para viewport 3D)
  rImanIntCm: 3.05,
  rImanExtCm: 4.5,
  hImanCm: 1.3,
  rBobinaCm: 1.1,
  hBobinaCm: 1.3,
  distBobinaCm: 1.85,
  masaKg: 0.25,       // 0,250 kg (esfera real de 203 mm)
  gMs2: 9.81,
  zEqCm: 1.85,        // z0 = 18,5 mm (entrehierro nominal real)
  kxNm: 18.0,         // Rigidez radial de Earnshaw (N/m)
  kiNA: 2.2,          // Ganancia electromagnética fuerza-corriente (N/A)
  cNsm: 0.08,         // Amortiguamiento viscoso (N·s/m)
  iMaxA: 1.5,         // Corriente máxima de saturación L298N (A)
  pwmMax: 255,        // 8 bits (Timer 1 y Timer 2 @ 31,37 kHz)
  adcMid: 512,        // 2,50 V en ADC de 10 bits (0..1023)
  adcCountsPerMm: 17.5, // ~17,5 cuentas ADC por mm (175 cuentas/cm)
  adcCutoff: 340,     // Umbral corte térmico (> 340 cuentas ≈ 19,4 mm)
  adcSteadyThresh: 28,// Umbral transición captura -> estacionaria (< 28 cuentas ≈ 1,6 mm)
  steadyHoldMs: 400,  // Histéresis temporal 400 ms
  dtSec: 0.0025,      // Paso base para integración en tiempo real (subpasos RK4)
  tsFirmwareSec: 0.0005, // Ts = 0,50 ms (2,0 kHz)
  collisionRadiusCm: 4.2,
} as const;

export const DEFAULT_LIVE_PARAMS: LiveSimParams = {
  mode: 'atmega',
  kpBase: 2.2,
  kiBase: 0.015,
  kdBase: 12.5,
  kpMultCap: 1.65,
  kdMultCap: 1.75,
  gainScheduling: true,
  ampGiro: 15,
  omegaGiro: 2.5,
  sensorNoise: true,
};

function nextRand(state: LiveSimState): number {
  state.prngState = (state.prngState * 1664525 + 1013904223) >>> 0;
  return state.prngState / 0xffffffff - 0.5;
}

/**
 * Modelo del par de sensores Hall lineales 49E (5,0 V CC, 2,50 V en reposo, ADC 10 bits).
 */
export function readHallSensorsAdc10(
  pxCm: number,
  pyCm: number,
  noiseX = 0,
  noiseY = 0
): { adcX: number; adcY: number } {
  const countsPerCm = PLANT_CONSTANTS.adcCountsPerMm * 10; // 175 cuentas/cm
  const adcX = Math.max(0, Math.min(1023, Math.round(PLANT_CONSTANTS.adcMid + pxCm * countsPerCm + noiseX)));
  const adcY = Math.max(0, Math.min(1023, Math.round(PLANT_CONSTANTS.adcMid + pyCm * countsPerCm + noiseY)));
  return { adcX, adcY };
}

/**
 * Ruteo exacto del puente H L298N (excitarBobina del Apéndice A, 8 bits 0..255).
 */
export function excitarBobinaChannels(pwm: number): { pos: number; neg: number } {
  const clamped = Math.max(-PLANT_CONSTANTS.pwmMax, Math.min(PLANT_CONSTANTS.pwmMax, Math.round(pwm)));
  if (clamped > 0) return { pos: clamped, neg: 0 };
  return { pos: 0, neg: -clamped };
}

export function createInitialLiveState(initial?: {
  px?: number;
  py?: number;
  pz?: number;
}): LiveSimState {
  // Condición inicial por defecto: x0 = 6,0 mm (0,60 cm), y0 = -2,5 mm (-0,25 cm)
  const px = initial?.px ?? 0.6;
  const py = initial?.py ?? -0.25;
  const pz = initial?.pz ?? PLANT_CONSTANTS.zEqCm;
  const initAdc = readHallSensorsAdc10(px, py);
  const errX = PLANT_CONSTANTS.adcMid - initAdc.adcX;
  const errY = PLANT_CONSTANTS.adcMid - initAdc.adcY;

  return {
    px,
    py,
    pz,
    vx: 0,
    vy: 0,
    vz: 0,
    centroX: PLANT_CONSTANTS.adcMid,
    centroY: PLANT_CONSTANTS.adcMid,
    intX: 0,
    intY: 0,
    errPrevX: errX,
    errPrevY: errY,
    angGiro: 0,
    spinVisualAngle: 0,
    tSim: 0,
    tEstableMs: 0,
    tLastTelemetryMs: -30,
    esferaEstable: false,
    pwmX: 0,
    pwmY: 0,
    pwmZ: 0,
    collided: false,
    hardware: {
      adcX: initAdc.adcX,
      adcY: initAdc.adcY,
      centroX: PLANT_CONSTANTS.adcMid,
      centroY: PLANT_CONSTANTS.adcMid,
      distAdc: Math.hypot(errX, errY),
      in1XPos: 0,
      in2XNeg: 0,
      in3YPos: 0,
      in4YNeg: 0,
      coilXp: 0,
      coilXn: 0,
      coilYp: 0,
      coilYn: 0,
      region: 'captura',
      esferaEstable: false,
      enCaptura: true,
      safetyCutoff: false,
      wirelessLedIntensity: 0.9,
    },
    trail: [{ x: px, y: py, z: pz }],
    history: [],
    serialLog: ['[SYS] ATmega328P inicializado: PWM 31,37 kHz (T1/T2), ADC/32, Ts=500 us'],
    prngState: 133742,
  };
}

/**
 * Ejecuta calibrarCentro() del Apéndice A (100 muestras sin esfera, 800 ms).
 */
export function runFirmwareCalibration(state: LiveSimState, withNoise = true): void {
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < 100; i++) {
    const nX = withNoise ? nextRand(state) * 4.0 : 0;
    const nY = withNoise ? nextRand(state) * 4.0 : 0;
    const r = readHallSensorsAdc10(0, 0, nX, nY);
    sx += r.adcX;
    sy += r.adcY;
  }
  state.centroX = Math.round(sx / 100);
  state.centroY = Math.round(sy / 100);
  state.intX = 0;
  state.intY = 0;
  const cur = readHallSensorsAdc10(state.px, state.py);
  state.errPrevX = state.centroX - cur.adcX;
  state.errPrevY = state.centroY - cur.adcY;
  state.serialLog.push(`[CAL] calibrarCentro(): centroX=${state.centroX}, centroY=${state.centroY}`);
  if (state.serialLog.length > 14) state.serialLog.shift();
}

/**
 * Aplica el desplazamiento inicial lateral exacto del estudio (x0 = 6,0 mm).
 */
export function applyManuscriptDisplacement(state: LiveSimState, x0Mm = 6.0): void {
  state.px = x0Mm / 10.0;
  state.py = 0.0;
  state.pz = PLANT_CONSTANTS.zEqCm;
  state.vx = 0;
  state.vy = 0;
  state.vz = 0;
  state.intX = 0;
  state.intY = 0;
  const cur = readHallSensorsAdc10(state.px, state.py);
  state.errPrevX = state.centroX - cur.adcX;
  state.errPrevY = state.centroY - cur.adcY;
  state.esferaEstable = false;
  state.tEstableMs = state.tSim * 1000;
  state.collided = false;
  state.trail = [{ x: state.px, y: state.py, z: state.pz }];
  state.serialLog.push(`[TEST] Desplazamiento lateral aplicado: x0 = ${x0Mm.toFixed(1).replace('.', ',')} mm`);
  if (state.serialLog.length > 14) state.serialLog.shift();
}

/**
 * Suelta la esfera lejos del centro (15 mm) dentro de la cuenca de captura (< 19,4 mm).
 */
export function dropSphereFar(state: LiveSimState, angleRad?: number): void {
  const ang = angleRad ?? (nextRand(state) + 0.5) * Math.PI * 2;
  state.px = 1.5 * Math.cos(ang); // 15,0 mm radial (~262 cuentas ADC < 340)
  state.py = 1.5 * Math.sin(ang);
  state.pz = PLANT_CONSTANTS.zEqCm + 0.06;
  state.vx = 0;
  state.vy = 0;
  state.vz = 0;
  state.intX = 0;
  state.intY = 0;
  const cur = readHallSensorsAdc10(state.px, state.py);
  state.errPrevX = state.centroX - cur.adcX;
  state.errPrevY = state.centroY - cur.adcY;
  state.esferaEstable = false;
  state.tEstableMs = state.tSim * 1000;
  state.collided = false;
  state.trail = [{ x: state.px, y: state.py, z: state.pz }];
}

/**
 * Aplica una perturbación lateral mecánica (empuje con el dedo).
 */
export function applyLateralPush(state: LiveSimState): void {
  state.vx += 8.5; // cm/s
  state.vy -= 5.8;
  state.collided = false;
}

/**
 * Avanza la física 3D y el controlador seleccionado (ATmega328P / Analógico HCNT / Lazo Abierto).
 */
export function stepLevitationSimulation(
  state: LiveSimState,
  params: LiveSimParams,
  substeps = 4
): void {
  const dt = PLANT_CONSTANTS.dtSec;
  const { masaKg, gMs2, zEqCm, kxNm, kiNA, cNsm, iMaxA, pwmMax } = PLANT_CONSTANTS;
  const kMagZ = masaKg * gMs2 * Math.pow(zEqCm, 3);

  let latestAdc = readHallSensorsAdc10(state.px, state.py);
  let region: HardwareTelemetry['region'] = 'captura';
  let safetyCutoff = false;
  let uPwmX = 0;
  let uPwmY = 0;
  let curXA = 0;
  let curYA = 0;

  // Factores de equivalencia SI (Sección 2.5):
  // En simulación física directa usamos la planta linealizada exacta Ec. (2) acoplada con
  // las ganancias escaladas desde los parámetros del firmware ATmega328P.
  const kpScaleSI = 32.0 / 2.2;    // Kp_base = 2,20 -> 32,0 A/m
  const kiScaleSI = 40.0 / 0.015;  // Ki_base = 0,015 -> 40,0 A/(m·s)
  const kdScaleSI = 2.2 / 12.5;    // Kd_base = 12,50 -> 2,20 A·s/m

  for (let s = 0; s < substeps; s++) {
    state.tSim += dt;
    const tMs = state.tSim * 1000;

    const nX = params.sensorNoise ? nextRand(state) * 2.4 : 0;
    const nY = params.sensorNoise ? nextRand(state) * 2.4 : 0;
    latestAdc = readHallSensorsAdc10(state.px, state.py, nX, nY);

    const errAdcX = state.centroX - latestAdc.adcX;
    const errAdcY = state.centroY - latestAdc.adcY;
    const distAdc = Math.hypot(errAdcX, errAdcY);

    const errXm = -state.px / 100.0; // metros
    const errYm = -state.py / 100.0;
    const vxMs = state.vx / 100.0;
    const vyMs = state.vy / 100.0;

    if (params.mode === 'openloop') {
      region = 'abierto';
      safetyCutoff = false;
      state.esferaEstable = false;
      state.intX = 0;
      state.intY = 0;
      curXA = 0;
      curYA = 0;
      uPwmX = 0;
      uPwmY = 0;
    } else if (params.mode === 'analog') {
      // Modo 1: Regulador analógico HCNT (PD ganancia fija: Kp = 22,0 A/m, Kd = 0,85 A·s/m)
      region = 'analogico';
      safetyCutoff = false;
      state.esferaEstable = distAdc < PLANT_CONSTANTS.adcSteadyThresh;
      state.intX = 0;
      state.intY = 0;
      curXA = Math.max(-iMaxA, Math.min(iMaxA, 22.0 * errXm - 0.85 * vxMs));
      curYA = Math.max(-iMaxA, Math.min(iMaxA, 22.0 * errYm - 0.85 * vyMs));
      uPwmX = (curXA / iMaxA) * pwmMax;
      uPwmY = (curYA / iMaxA) * pwmMax;
    } else {
      // Modo 2: ATmega328P + L298N + PID con Ganancia Programada (3 regiones)
      if (distAdc > PLANT_CONSTANTS.adcCutoff) {
        region = 'termica';
        safetyCutoff = true;
        state.esferaEstable = false;
        state.intX = 0;
        state.intY = 0;
        state.errPrevX = errAdcX;
        state.errPrevY = errAdcY;
        state.tEstableMs = tMs;
        curXA = 0;
        curYA = 0;
        uPwmX = 0;
        uPwmY = 0;
      } else {
        safetyCutoff = false;
        if (distAdc < PLANT_CONSTANTS.adcSteadyThresh) {
          if (tMs - state.tEstableMs >= PLANT_CONSTANTS.steadyHoldMs) {
            state.esferaEstable = true;
          }
        } else {
          state.tEstableMs = tMs;
          state.esferaEstable = false;
        }

        const inCapture = params.gainScheduling && !state.esferaEstable;
        region = state.esferaEstable ? 'estacionaria' : 'captura';

        const kpSI = params.kpBase * kpScaleSI * (inCapture ? params.kpMultCap : 1.0);
        const kdSI = params.kdBase * kdScaleSI * (inCapture ? params.kdMultCap : 1.0);
        const kiSI = state.esferaEstable ? params.kiBase * kiScaleSI : 0.0;

        if (state.esferaEstable) {
          state.intX = Math.max(-0.025, Math.min(0.025, state.intX + errXm * dt));
          state.intY = Math.max(-0.025, Math.min(0.025, state.intY + errYm * dt));
        } else {
          state.intX = 0;
          state.intY = 0;
        }

        let iCmdX = kpSI * errXm + kiSI * state.intX - kdSI * vxMs;
        let iCmdY = kpSI * errYm + kiSI * state.intY - kdSI * vyMs;

        // Excitación senoidal en cuadratura (Ec. 7) para rotación axial controlada
        if (state.esferaEstable && params.ampGiro > 0.5) {
          state.angGiro += params.omegaGiro * dt;
          if (state.angGiro >= Math.PI * 2) state.angGiro -= Math.PI * 2;
          const quadAmpA = (params.ampGiro / pwmMax) * iMaxA * 0.28; // pequeño torque sin perturbar el centro
          iCmdX += quadAmpA * Math.sin(state.angGiro);
          iCmdY += quadAmpA * Math.cos(state.angGiro);
          state.spinVisualAngle += params.omegaGiro * dt;
        }

        curXA = Math.max(-iMaxA, Math.min(iMaxA, iCmdX));
        curYA = Math.max(-iMaxA, Math.min(iMaxA, iCmdY));
        uPwmX = (curXA / iMaxA) * pwmMax;
        uPwmY = (curYA / iMaxA) * pwmMax;
        state.errPrevX = errAdcX;
        state.errPrevY = errAdcY;
      }
    }

    // Dinámica física en SI (Ec. 2) convertida a cm y cm/s para el render 3D
    const pxM = state.px / 100.0;
    const pyM = state.py / 100.0;
    const axMs2 = (kxNm * pxM + kiNA * curXA - cNsm * vxMs) / masaKg;
    const ayMs2 = (kxNm * pyM + kiNA * curYA - cNsm * vyMs) / masaKg;

    // Eje vertical Z: sustentación pasiva del imán anular de ferrita en z0 = 18,5 mm
    const fzN = kMagZ / Math.pow(Math.max(state.pz, 0.7), 3) - masaKg * gMs2 - 0.35 * (state.vz / 100.0);
    const azCmS2 = (fzN / masaKg) * 100.0;

    state.vx += axMs2 * 100.0 * dt;
    state.vy += ayMs2 * 100.0 * dt;
    state.vz += azCmS2 * dt;
    state.px += state.vx * dt;
    state.py += state.vy * dt;
    state.pz = Math.max(0.95, Math.min(3.5, state.pz + state.vz * dt));

    // Colisión con el borde interior/exterior del imán anular de ferrita
    const rCm = Math.hypot(state.px, state.py);
    if (rCm >= PLANT_CONSTANTS.collisionRadiusCm) {
      state.collided = true;
      const scale = PLANT_CONSTANTS.collisionRadiusCm / rCm;
      state.px *= scale;
      state.py *= scale;
      state.vx *= -0.25;
      state.vy *= -0.25;
    }

    // Telemetría Serial Plotter cada 30 ms (~33 Hz)
    if (tMs - state.tLastTelemetryMs >= 30) {
      state.tLastTelemetryMs = tMs;
      if (params.mode === 'atmega') {
        const line = `ErrX:${errAdcX.toFixed(1)},ErrY:${errAdcY.toFixed(1)},PWMx:${Math.round(uPwmX)}`;
        state.serialLog.push(line);
        if (state.serialLog.length > 14) state.serialLog.shift();
      }
    }
  }

  const chX = excitarBobinaChannels(uPwmX);
  const chY = excitarBobinaChannels(uPwmY);
  const radialMm = Math.hypot(state.px, state.py) * 10.0;
  const distAdcNow = Math.hypot(state.centroX - latestAdc.adcX, state.centroY - latestAdc.adcY);

  state.pwmX = uPwmX;
  state.pwmY = uPwmY;
  state.pwmZ = 0;

  state.hardware = {
    adcX: latestAdc.adcX,
    adcY: latestAdc.adcY,
    centroX: state.centroX,
    centroY: state.centroY,
    distAdc: Number(distAdcNow.toFixed(1)),
    in1XPos: chX.pos,
    in2XNeg: chX.neg,
    in3YPos: chY.pos,
    in4YNeg: chY.neg,
    coilXp: uPwmX,
    coilXn: -uPwmX,
    coilYp: uPwmY,
    coilYn: -uPwmY,
    region,
    esferaEstable: state.esferaEstable,
    enCaptura: region === 'captura',
    safetyCutoff,
    wirelessLedIntensity: Math.max(0.2, Math.min(1, 1.0 - radialMm / 45.0)),
  };

  state.trail.push({ x: state.px, y: state.py, z: state.pz });
  if (state.trail.length > 80) state.trail.shift();

  state.history.push({
    t: Number(state.tSim.toFixed(3)),
    posXmm: Number((state.px * 10.0).toFixed(2)),
    posYmm: Number((state.py * 10.0).toFixed(2)),
    deltaZmm: Number(((state.pz - zEqCm) * 10.0).toFixed(2)),
    refXmm: 0,
    refYmm: 0,
    errXmm: Number((-state.px * 10.0).toFixed(2)),
    errYmm: Number((-state.py * 10.0).toFixed(2)),
    radialErrMm: Number(radialMm.toFixed(2)),
    pwmX: Number(uPwmX.toFixed(1)),
    pwmY: Number(uPwmY.toFixed(1)),
    pwmZ: 0,
    currentXA: Number(curXA.toFixed(3)),
    currentYA: Number(curYA.toFixed(3)),
  });
  if (state.history.length > 360) state.history.shift();
}
