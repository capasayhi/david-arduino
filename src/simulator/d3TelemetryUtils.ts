import { PLANT_CONSTANTS, TelemetryPoint } from './levitatorEngine';

export type TelemetryWindowSec = 1.6 | 3.2 | 6.4;

export interface TelemetryWindowSlice {
  points: TelemetryPoint[];
  tMin: number;
  tMax: number;
  posDomain: [number, number];
  errDomain: [number, number];
  pwmDomain: [number, number];
}

export interface LivePidMetrics {
  currentPosXmm: number;
  currentPosYmm: number;
  currentDeltaZmm: number;
  currentRadialErrMm: number;
  rmsRadialErrMm: number;
  peakPwmAbs: number;
  peakPwmDutyPct: number;
  peakCurrentA: number;
  inEquilibriumBand: boolean;
}

export function buildTelemetryWindow(
  history: TelemetryPoint[],
  windowSec: TelemetryWindowSec
): TelemetryWindowSlice {
  if (history.length === 0) {
    return {
      points: [],
      tMin: 0,
      tMax: windowSec,
      posDomain: [-15, 15],
      errDomain: [-15, 15],
      pwmDomain: [-275, 275],
    };
  }

  const latestT = history[history.length - 1].t;
  const tMax = Math.max(windowSec, latestT);
  const tMin = Math.max(0, tMax - windowSec);
  const points = history.filter((pt) => pt.t >= tMin - 0.05);

  let maxPosAbs = 8;
  let maxErrAbs = 8;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    maxPosAbs = Math.max(
      maxPosAbs,
      Math.abs(p.posXmm),
      Math.abs(p.posYmm),
      Math.abs(p.deltaZmm)
    );
    maxErrAbs = Math.max(
      maxErrAbs,
      Math.abs(p.errXmm),
      Math.abs(p.errYmm),
      p.radialErrMm
    );
  }

  const posLim = Math.min(45, Math.ceil((maxPosAbs * 1.15) / 5) * 5);
  const errLim = Math.min(45, Math.ceil((maxErrAbs * 1.15) / 5) * 5);

  return {
    points,
    tMin,
    tMax,
    posDomain: [-posLim, posLim],
    errDomain: [-errLim, errLim],
    pwmDomain: [-275, 275], // 8-bit PWM (±255 cuentas + margen visual)
  };
}

export function computeLivePidMetrics(points: TelemetryPoint[]): LivePidMetrics {
  if (points.length === 0) {
    return {
      currentPosXmm: 0,
      currentPosYmm: 0,
      currentDeltaZmm: 0,
      currentRadialErrMm: 0,
      rmsRadialErrMm: 0,
      peakPwmAbs: 0,
      peakPwmDutyPct: 0,
      peakCurrentA: 0,
      inEquilibriumBand: true,
    };
  }

  const last = points[points.length - 1];
  let sqErrSum = 0;
  let peakPwmAbs = 0;
  let peakCurrentA = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    sqErrSum += p.radialErrMm * p.radialErrMm;
    peakPwmAbs = Math.max(peakPwmAbs, Math.abs(p.pwmX), Math.abs(p.pwmY));
    peakCurrentA = Math.max(peakCurrentA, Math.abs(p.currentXA), Math.abs(p.currentYA));
  }

  const rmsRadialErrMm = Math.sqrt(sqErrSum / points.length);
  const peakPwmDutyPct = (peakPwmAbs / PLANT_CONSTANTS.pwmMax) * 100;

  return {
    currentPosXmm: Number(last.posXmm.toFixed(2)),
    currentPosYmm: Number(last.posYmm.toFixed(2)),
    currentDeltaZmm: Number(last.deltaZmm.toFixed(2)),
    currentRadialErrMm: Number(last.radialErrMm.toFixed(2)),
    rmsRadialErrMm: Number(rmsRadialErrMm.toFixed(2)),
    peakPwmAbs: Math.round(peakPwmAbs),
    peakPwmDutyPct: Number(peakPwmDutyPct.toFixed(1)),
    peakCurrentA: Number(peakCurrentA.toFixed(2)),
    inEquilibriumBand: last.radialErrMm <= 1.6, // 28 cuentas ADC ≈ 1,6 mm
  };
}

export function fmtEs(value: number, decimals = 1): string {
  return value.toFixed(decimals).replace('.', ',');
}
