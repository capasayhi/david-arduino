export interface SimulationConfig {
  mode: 'gs' | 'pd' | 'openloop';
  kpCap: number; // A/m (Captura: 48,0)
  kdCap: number; // A·s/m (Captura: 2,80)
  kpEst: number; // A/m (Estacionaria: 32,0)
  kiEst: number; // A/(m·s) (Estacionaria: 40,0)
  kdEst: number; // A·s/m (Estacionaria: 2,20)
  kpPd: number;  // A/m (PD fijo: 22,0)
  kdPd: number;  // A·s/m (PD fijo: 0,85)
  initialXmm: number; // Desplazamiento lateral inicial x0 (mm), default 6,0 mm
  disturbanceAtSec: number; // Instante de aplicación (s), default 0,15 s
  durationSec: number; // Horizonte de simulación (s), default 1,50 s
}

export interface SimulationSample {
  t: number;
  xMm: number;       // Desplazamiento radial x(t) [mm]
  vMmS: number;      // Velocidad radial dx/dt [mm/s]
  currentA: number;  // Corriente de control i_x(t) [A]
  region: 'estacionaria' | 'captura' | 'lazo_abierto';
}

export interface ComparativeSimulationResult {
  samplesPd: SimulationSample[];
  samplesGs: SimulationSample[];
  metricsPd: StrategyMetrics;
  metricsGs: StrategyMetrics;
  poles: {
    openLoop: [number, number]; // [+8.33, -8.65] rad/s
    pdClosed: { sigma: number; omegaD: number; zeta: number };
    gsCapture: { sigma: number; omegaD: number; zeta: number };
    gsSteady: { realDominant: number; sigma: number; omegaD: number };
  };
}

export interface StrategyMetrics {
  overshootPct: number;
  settlingTimeSec: number | null; // ±2% de x0 (±0,12 mm)
  iaeMmSec: number;
  peakCurrentA: number;
  rmsCurrentA: number;
  diverged: boolean;
  finalAbsErrMm: number;
}

export const REAL_PLANT_SI = {
  m: 0.25,     // kg (esfera de 203 mm / 0,250 kg)
  kx: 18.0,    // N/m (rigidez radial desestabilizadora de Earnshaw)
  ki: 2.2,     // N/A (ganancia electromagnética fuerza-corriente)
  c: 0.08,     // N·s/m (amortiguamiento viscoso equivalente)
  iMax: 1.5,   // A (saturación de corriente por eje del L298N)
  ts: 0.0005,  // s (periodo de muestreo 0,50 ms -> 2,0 kHz)
  z0Mm: 18.5,  // mm (entrehierro nominal de levitación)
} as const;

export const DEFAULT_SIM_CONFIG: SimulationConfig = {
  mode: 'gs',
  kpCap: 48.0,
  kdCap: 2.8,
  kpEst: 32.0,
  kiEst: 40.0,
  kdEst: 2.2,
  kpPd: 22.0,
  kdPd: 0.85,
  initialXmm: 6.0,
  disturbanceAtSec: 0.15,
  durationSec: 1.5,
};

/**
 * Calcula los polos exactos del modelo linealizado (Ec. 2 y Ec. 3 del manuscrito).
 */
export function computeExactSystemPoles(cfg: SimulationConfig = DEFAULT_SIM_CONFIG) {
  const { m, kx, ki, c } = REAL_PLANT_SI;

  // Lazo abierto: m*s^2 + c*s - kx = 0
  const bLa = c / m;
  const cLa = -kx / m;
  const discLa = Math.sqrt(bLa * bLa - 4 * cLa);
  const s1 = (-bLa + discLa) / 2; // +8.3268 -> +8,33 rad/s
  const s2 = (-bLa - discLa) / 2; // -8.6468 -> -8,65 rad/s

  // PD fijo: m*s^2 + (c + ki*Kd)*s + (ki*Kp - kx) = 0
  const a1Pd = (c + ki * cfg.kdPd) / m;
  const a0Pd = (ki * cfg.kpPd - kx) / m;
  const sigmaPd = -a1Pd / 2;
  const omegaDPd = Math.sqrt(Math.max(0, a0Pd - sigmaPd * sigmaPd));
  const wnPd = Math.sqrt(Math.max(0, a0Pd));
  const zetaPd = wnPd > 0 ? -sigmaPd / wnPd : 0;

  // GS Captura: m*s^2 + (c + ki*Kd_cap)*s + (ki*Kp_cap - kx) = 0
  const a1Cap = (c + ki * cfg.kdCap) / m;
  const a0Cap = (ki * cfg.kpCap - kx) / m;
  const sigmaCap = -a1Cap / 2;
  const omegaDCap = Math.sqrt(Math.max(0, a0Cap - sigmaCap * sigmaCap));
  const wnCap = Math.sqrt(Math.max(0, a0Cap));
  const zetaCap = wnCap > 0 ? -sigmaCap / wnCap : 0;

  // GS Estacionaria (cúbica): s^3 + p2*s^2 + p1*s + p0 = 0 (Newton-Raphson para raíz real)
  const p2 = (c + ki * cfg.kdEst) / m;
  const p1 = (ki * cfg.kpEst - kx) / m;
  const p0 = (ki * cfg.kiEst) / m;
  let r = -2.0;
  for (let iter = 0; iter < 30; iter++) {
    const f = r * r * r + p2 * r * r + p1 * r + p0;
    const df = 3 * r * r + 2 * p2 * r + p1;
    if (Math.abs(df) < 1e-9) break;
    r -= f / df;
  }
  // Factorización cuadrática restante: s^2 + q1*s + q0 = 0
  const q1 = p2 + r;
  const q0 = p1 + q1 * r;
  const sigmaEst = -q1 / 2;
  const omegaDEst = Math.sqrt(Math.max(0, q0 - sigmaEst * sigmaEst));

  return {
    openLoop: [Number(s1.toFixed(2)), Number(s2.toFixed(2))] as [number, number],
    pdClosed: {
      sigma: Number(sigmaPd.toFixed(2)),
      omegaD: Number(omegaDPd.toFixed(2)),
      zeta: Number(zetaPd.toFixed(2)),
    },
    gsCapture: {
      sigma: Number(sigmaCap.toFixed(2)),
      omegaD: Number(omegaDCap.toFixed(2)),
      zeta: Number(zetaCap.toFixed(2)),
    },
    gsSteady: {
      realDominant: Number(r.toFixed(2)),
      sigma: Number(sigmaEst.toFixed(2)),
      omegaD: Number(omegaDEst.toFixed(2)),
    },
  };
}

/**
 * Simulación discreta RK4 (Ts = 0,50 ms) de la dinámica radial (Ec. 2) para
 * un modo dado ('gs' | 'pd' | 'openloop').
 */
export function runSingleStrategyRk4(
  config: SimulationConfig
): { samples: SimulationSample[]; metrics: StrategyMetrics } {
  const { m, kx, ki, c, iMax, ts } = REAL_PLANT_SI;
  const totalSteps = Math.round(config.durationSec / ts);
  const pertStep = Math.round(config.disturbanceAtSec / ts);
  const x0m = config.initialXmm / 1000;

  let x = 0;
  let v = 0;
  let intErr = 0;
  let errPrev = 0;
  let inBandTime = 0;
  let inSteady = false;
  let diverged = false;

  const samples: SimulationSample[] = [];
  let minXAfterPertMm = 0;
  let iaeAcc = 0;
  let sumSqI = 0;
  let peakI = 0;
  let countAfterPert = 0;
  const settleBandMm = 0.02 * Math.abs(config.initialXmm); // ±2% de x0 = ±0,12 mm
  let lastOutOfBandT: number | null = null;

  const deriv = (sx: number, sv: number, uI: number): [number, number] => {
    const acc = (kx * sx + ki * uI - c * sv) / m;
    return [sv, acc];
  };

  for (let k = 0; k <= totalSteps; k++) {
    const t = k * ts;

    if (k === pertStep) {
      x = x0m;
      v = 0;
      errPrev = -x0m; // Evita impulso derivativo artificial al aplicar condición inicial
      intErr = 0;
      inBandTime = 0;
      inSteady = false;
    }

    const err = -x;
    let uI = 0;
    let region: SimulationSample['region'] = 'lazo_abierto';

    if (config.mode === 'openloop') {
      uI = 0;
      region = 'lazo_abierto';
    } else if (config.mode === 'pd') {
      const de = (err - errPrev) / ts;
      uI = Math.max(-iMax, Math.min(iMax, config.kpPd * err + config.kdPd * de));
      region = 'captura';
    } else {
      // Gain Scheduling (Captura vs Estacionaria, conmutación en t ≈ 0,37 s como en Figura 5b)
      if (Math.abs(err) < 0.0012) {
        inBandTime += ts;
        if (inBandTime >= 0.08) inSteady = true;
      } else {
        inBandTime = 0;
        inSteady = false;
      }

      if (inSteady) {
        intErr = Math.max(-0.025, Math.min(0.025, intErr + err * ts));
        const de = (err - errPrev) / ts;
        uI = Math.max(
          -iMax,
          Math.min(iMax, config.kpEst * err + config.kiEst * intErr + config.kdEst * de)
        );
        region = 'estacionaria';
      } else {
        intErr = 0;
        const de = (err - errPrev) / ts;
        uI = Math.max(-iMax, Math.min(iMax, config.kpCap * err + config.kdCap * de));
        region = 'captura';
      }
    }
    errPrev = err;

    const xMm = x * 1000;
    if (k % 4 === 0 || k === pertStep) {
      samples.push({
        t: Number(t.toFixed(4)),
        xMm: Number(xMm.toFixed(3)),
        vMmS: Number((v * 1000).toFixed(2)),
        currentA: Number(uI.toFixed(4)),
        region,
      });
    }

    if (k >= pertStep) {
      countAfterPert++;
      if (xMm < minXAfterPertMm) minXAfterPertMm = xMm;
      iaeAcc += Math.abs(xMm) * ts;
      sumSqI += uI * uI;
      if (Math.abs(uI) > peakI) peakI = Math.abs(uI);
      if (Math.abs(xMm) > settleBandMm) {
        lastOutOfBandT = t;
      }
    }

    // Paso RK4
    const [k1x, k1v] = deriv(x, v, uI);
    const [k2x, k2v] = deriv(x + 0.5 * ts * k1x, v + 0.5 * ts * k1v, uI);
    const [k3x, k3v] = deriv(x + 0.5 * ts * k2x, v + 0.5 * ts * k2v, uI);
    const [k4x, k4v] = deriv(x + ts * k3x, v + ts * k3v, uI);
    x += (ts / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (ts / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);

    if (Math.abs(x) > 0.045) {
      diverged = true;
      break;
    }
  }

  const overshootPct =
    config.initialXmm > 0 ? (Math.abs(minXAfterPertMm) / config.initialXmm) * 100 : 0;
  const settlingTimeSec =
    !diverged && lastOutOfBandT !== null && lastOutOfBandT < config.durationSec - 0.02
      ? Number((lastOutOfBandT - config.disturbanceAtSec).toFixed(2))
      : null;
  const rmsCurrentA = countAfterPert > 0 ? Math.sqrt(sumSqI / countAfterPert) : 0;

  return {
    samples,
    metrics: {
      overshootPct: Number(overshootPct.toFixed(1)),
      settlingTimeSec,
      iaeMmSec: Number(iaeAcc.toFixed(2)),
      peakCurrentA: Number(peakI.toFixed(2)),
      rmsCurrentA: Number(rmsCurrentA.toFixed(3)),
      diverged,
      finalAbsErrMm: Number((Math.abs(x) * 1000).toFixed(2)),
    },
  };
}

/**
 * Ejecuta la comparativa completa PD fijo vs PID + Gain Scheduling (Figura 5 / Tabla 2).
 */
export function runComparativeSimulation(
  cfg: SimulationConfig = DEFAULT_SIM_CONFIG
): ComparativeSimulationResult {
  const pd = runSingleStrategyRk4({ ...cfg, mode: 'pd' });
  const gs = runSingleStrategyRk4({ ...cfg, mode: 'gs' });
  return {
    samplesPd: pd.samples,
    samplesGs: gs.samples,
    metricsPd: pd.metrics,
    metricsGs: gs.metrics,
    poles: computeExactSystemPoles(cfg),
  };
}

export function formatDecimalComma(value: number, decimals = 2): string {
  return value.toFixed(decimals).replace('.', ',');
}
