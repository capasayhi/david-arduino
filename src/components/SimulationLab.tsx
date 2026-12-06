import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Cpu, Radio, RotateCcw, Send, Sliders, Terminal } from 'lucide-react';
import {
  ControlMode,
  DEFAULT_LIVE_PARAMS,
  LiveSimParams,
  LiveSimState,
  TelemetryPoint,
  applyLateralPush,
  applyManuscriptDisplacement,
  createInitialLiveState,
  dropSphereFar,
  runFirmwareCalibration,
} from '../simulator/levitatorEngine';
import {
  DEFAULT_SIM_CONFIG,
  formatDecimalComma,
  runComparativeSimulation,
} from '../manuscript/physicsSim';
import { Levitator3DViewport } from './Levitator3DViewport';
import { D3PidTelemetryChart } from './D3PidTelemetryChart';

const MODE_OPTIONS: Array<{ id: ControlMode; label: string; subtitle: string }> = [
  {
    id: 'atmega',
    label: 'Modo 2: Digital ATmega328P',
    subtitle: 'PID + Ganancia Programada (L298N · 31,37 kHz)',
  },
  {
    id: 'analog',
    label: 'Modo 1: Analógico HCNT',
    subtitle: 'Referencia placa HCNT-SIM-E-B-V1.1 (PD fijo)',
  },
  {
    id: 'openloop',
    label: 'Lazo Abierto (Earnshaw)',
    subtitle: 'Sin control activo (polos +8,33 y −8,65 rad/s)',
  },
];

export const SimulationLab: React.FC = () => {
  const [params, setParams] = useState<LiveSimParams>(DEFAULT_LIVE_PARAMS);
  const [paused, setPaused] = useState(false);
  const [serialInput, setSerialInput] = useState('g15');
  const simStateRef = useRef<LiveSimState>(createInitialLiveState());

  const [telemetry, setTelemetry] = useState<{
    tSim: number;
    pxMm: number;
    pyMm: number;
    pzMm: number;
    deltaZmm: number;
    pwmX: number;
    pwmY: number;
    pwmZ: number;
    collided: boolean;
    hardware: LiveSimState['hardware'];
    history: TelemetryPoint[];
    serialLog: string[];
  }>(() => ({
    tSim: 0,
    pxMm: 6.0,
    pyMm: -2.5,
    pzMm: 18.5,
    deltaZmm: 0,
    pwmX: 0,
    pwmY: 0,
    pwmZ: 0,
    collided: false,
    hardware: simStateRef.current.hardware,
    history: [],
    serialLog: simStateRef.current.serialLog,
  }));

  // Comparativa RK4 exacta del manuscrito (Tabla 2 / Figura 5)
  const rk4Ref = useMemo(() => runComparativeSimulation(DEFAULT_SIM_CONFIG), []);

  const handleSelectMode = (mode: ControlMode) => {
    setParams((prev) => ({ ...prev, mode }));
    applyManuscriptDisplacement(simStateRef.current, 6.0);
  };

  const handleManuscriptTest = useCallback(() => {
    applyManuscriptDisplacement(simStateRef.current, 6.0);
  }, []);

  const handleDropFar = useCallback(() => {
    dropSphereFar(simStateRef.current);
  }, []);

  const handleFingerPush = useCallback(() => {
    applyLateralPush(simStateRef.current);
  }, []);

  const handleCalibrate = useCallback(() => {
    runFirmwareCalibration(simStateRef.current, params.sensorNoise);
  }, [params.sensorNoise]);

  const handleReset = useCallback(() => {
    simStateRef.current = createInitialLiveState();
  }, []);

  const handleSendSerialCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmdStr = serialInput.trim();
    if (!cmdStr) return;
    const cmd = cmdStr[0].toLowerCase();
    const val = parseFloat(cmdStr.slice(1));
    if (cmd === 'p' && !Number.isNaN(val) && val >= 0) {
      setParams((prev) => ({ ...prev, kpBase: Math.min(6, val) }));
    } else if (cmd === 'd' && !Number.isNaN(val) && val >= 0) {
      setParams((prev) => ({ ...prev, kdBase: Math.min(30, val) }));
    } else if (cmd === 'i' && !Number.isNaN(val) && val >= 0) {
      setParams((prev) => ({ ...prev, kiBase: Math.min(0.1, val) }));
    } else if (cmd === 'g' && !Number.isNaN(val) && val >= 0) {
      setParams((prev) => ({ ...prev, ampGiro: Math.min(45, val) }));
    } else if (cmd === 'c') {
      runFirmwareCalibration(simStateRef.current, params.sensorNoise);
    }
    simStateRef.current.serialLog.push(`> ${cmdStr}`);
    if (simStateRef.current.serialLog.length > 14) simStateRef.current.serialLog.shift();
    setSerialInput('');
  };

  const activeModeLabel =
    MODE_OPTIONS.find((m) => m.id === params.mode)?.label ?? 'Modo 2: Digital ATmega328P';

  return (
    <div className="space-y-6">
      {/* Selector 4PDT Virtual */}
      <div className="bg-white border border-[#E5DFD5] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#57534E]">
            Banco Digital Gemelo · Placa HCNT-SIM-E-B-V1.1 + Selector 4PDT + ATmega328P + L298N
          </p>
          <h1 className="font-display text-lg sm:text-xl font-semibold text-[#1C1917] mt-0.5">
            Simulador 3D y Osciloscopio PID en Tiempo Real (m = 0,250 kg · z₀ = 18,5 mm)
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#EFECE4] p-1 rounded-lg">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectMode(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                params.mode === opt.id
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'text-[#44403C] hover:bg-white/70'
              }`}
              title={opt.subtitle}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Layout Principal: Viewport 3D + D3 Telemetry (izquierda) y Panel ATmega328P (derecha) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-5">
          <Levitator3DViewport
            simStateRef={simStateRef}
            params={params}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onManuscriptTest={handleManuscriptTest}
            onDropFar={handleDropFar}
            onFingerPush={handleFingerPush}
            onCalibrate={handleCalibrate}
            onReset={handleReset}
            onTelemetryTick={setTelemetry}
          />

          <D3PidTelemetryChart history={telemetry.history} modeLabel={activeModeLabel} />
        </div>

        {/* Columna derecha: Sintonización ATmega328P, Registros Hardware y Serial Plotter */}
        <div className="xl:col-span-4 space-y-4">
          {/* Parámetros PID + Gain Scheduling */}
          <div className="bg-white border border-[#E5DFD5] p-4 space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#EFECE4] pb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] uppercase tracking-wide">
                <Sliders className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
                Sintonización ATmega328P
              </div>
              <button
                type="button"
                onClick={() => setParams(DEFAULT_LIVE_PARAMS)}
                className="inline-flex items-center gap-1 text-[11px] text-[#57534E] hover:text-[#1C1917] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Nominales
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-medium text-[#1C1917]">
                  <span>Kp_base (Estacionaria)</span>
                  <span className="font-code text-[#1E3A8A]">
                    {formatDecimalComma(params.kpBase, 2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={5.0}
                  step={0.1}
                  value={params.kpBase}
                  onChange={(e) => setParams({ ...params, kpBase: parseFloat(e.target.value) })}
                  className="w-full accent-[#1E3A8A] mt-1"
                  disabled={params.mode !== 'atmega'}
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-[#1C1917]">
                  <span>Ki_base (Anti-windup ±220)</span>
                  <span className="font-code text-[#1E3A8A]">
                    {formatDecimalComma(params.kiBase, 3)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.05}
                  step={0.005}
                  value={params.kiBase}
                  onChange={(e) => setParams({ ...params, kiBase: parseFloat(e.target.value) })}
                  className="w-full accent-[#1E3A8A] mt-1"
                  disabled={params.mode !== 'atmega'}
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-[#1C1917]">
                  <span>Kd_base (Amortiguamiento)</span>
                  <span className="font-code text-[#1E3A8A]">
                    {formatDecimalComma(params.kdBase, 1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={4.0}
                  max={24.0}
                  step={0.5}
                  value={params.kdBase}
                  onChange={(e) => setParams({ ...params, kdBase: parseFloat(e.target.value) })}
                  className="w-full accent-[#1E3A8A] mt-1"
                  disabled={params.mode !== 'atmega'}
                />
              </div>

              <div>
                <div className="flex justify-between font-medium text-[#1C1917]">
                  <span>Rotación en cuadratura (g · ω=2,5 rad/s)</span>
                  <span className="font-code text-[#1E3A8A]">{Math.round(params.ampGiro)} PWM</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  value={params.ampGiro}
                  onChange={(e) => setParams({ ...params, ampGiro: parseFloat(e.target.value) })}
                  className="w-full accent-[#1E3A8A] mt-1"
                  disabled={params.mode !== 'atmega'}
                />
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-[#EFECE4]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.gainScheduling}
                    onChange={(e) =>
                      setParams({ ...params, gainScheduling: e.target.checked })
                    }
                    disabled={params.mode !== 'atmega'}
                    className="accent-[#1E3A8A]"
                  />
                  <span>Ganancia programada (×1,65 / ×1,75)</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.sensorNoise}
                    onChange={(e) => setParams({ ...params, sensorNoise: e.target.checked })}
                    className="accent-[#1E3A8A]"
                  />
                  <span>Ruido Hall</span>
                </label>
              </div>
            </div>
          </div>

          {/* Monitor de Registros Hardware ATmega328P + L298N */}
          <div className="bg-white border border-[#E5DFD5] p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917] uppercase tracking-wide border-b border-[#EFECE4] pb-2">
              <Cpu className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
              Registros ATmega328P &amp; L298N
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-code tabular-nums">
              <div className="bg-[#FAF9F6] border border-[#EFECE4] p-2">
                <span className="text-[10px] text-[#78716C] block">A0 / A1 (ADC 10-bit)</span>
                <span className="text-[#1C1917] font-semibold">
                  {telemetry.hardware.adcX} / {telemetry.hardware.adcY}
                </span>
              </div>
              <div className="bg-[#FAF9F6] border border-[#EFECE4] p-2">
                <span className="text-[10px] text-[#78716C] block">Norma e_r (corte &gt;340)</span>
                <span className="text-[#1E3A8A] font-semibold">
                  {formatDecimalComma(telemetry.hardware.distAdc, 1)} ADC
                </span>
              </div>
              <div className="bg-[#FAF9F6] border border-[#EFECE4] p-2">
                <span className="text-[10px] text-[#78716C] block">Timer 1 D9/D10 (X)</span>
                <span className="text-[#1C1917]">
                  {telemetry.hardware.in1XPos} / {telemetry.hardware.in2XNeg}
                </span>
              </div>
              <div className="bg-[#FAF9F6] border border-[#EFECE4] p-2">
                <span className="text-[10px] text-[#78716C] block">Timer 2 D3/D11 (Y)</span>
                <span className="text-[#1C1917]">
                  {telemetry.hardware.in3YPos} / {telemetry.hardware.in4YNeg}
                </span>
              </div>
            </div>

            <div className="text-[11px] bg-[#FAF9F6] border border-[#EFECE4] px-2.5 py-2 flex items-center justify-between">
              <span className="text-[#57534E]">Estado PID + GS:</span>
              <span className="font-semibold text-[#1C1917] uppercase font-code">
                {telemetry.hardware.region}
              </span>
            </div>
          </div>

          {/* Consola Serial No Bloqueante (115.200 bps) */}
          <div className="bg-[#0F141C] border border-[#263042] p-3.5 space-y-2.5 text-[#E2E8F0]">
            <div className="flex items-center justify-between text-[11px] border-b border-[#222D40] pb-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Terminal className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                Serial Plotter (115.200 bps · 33 Hz)
              </span>
              <span className="text-[10px] text-[#94A3B8] font-code">p / i / d / g / c</span>
            </div>

            <div className="font-code text-[10.5px] leading-relaxed h-28 overflow-y-auto space-y-0.5 text-[#94A3B8]">
              {telemetry.serialLog.map((line, idx) => (
                <div
                  key={idx}
                  className={
                    line.startsWith('>')
                      ? 'text-[#38BDF8]'
                      : line.startsWith('[')
                      ? 'text-[#FBBF24]'
                      : 'text-[#CBD5E1]'
                  }
                >
                  {line}
                </div>
              ))}
            </div>

            <form onSubmit={handleSendSerialCommand} className="flex gap-1.5">
              <input
                type="text"
                value={serialInput}
                onChange={(e) => setSerialInput(e.target.value)}
                placeholder="Ej: p2.5, d14, g15, c"
                className="flex-1 bg-[#161E2C] border border-[#2A3548] px-2.5 py-1 text-xs font-code text-white rounded-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1E3A8A] hover:bg-[#2549AD] text-white text-xs rounded-xs cursor-pointer"
              >
                <Send className="w-3 h-3" aria-hidden="true" />
                Enviar
              </button>
            </form>
          </div>

          {/* Referencia analítica RK4 exacta (Sección 3.1 y Tabla 2) */}
          <div className="bg-white border border-[#E5DFD5] p-4 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-[#1C1917] uppercase tracking-wide border-b border-[#EFECE4] pb-2">
              <Radio className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
              Referencia Analítica RK4 (Tabla 2)
            </div>
            <div className="grid grid-cols-2 gap-y-1.5 text-[11px] font-code">
              <span className="text-[#57534E]">Polos lazo abierto:</span>
              <span className="text-right text-[#9A3412] font-semibold">
                +{formatDecimalComma(rk4Ref.poles.openLoop[0], 2)} / {formatDecimalComma(rk4Ref.poles.openLoop[1], 2)} rad/s
              </span>
              <span className="text-[#57534E]">Polo dominante GS:</span>
              <span className="text-right text-[#14532D] font-semibold">
                {formatDecimalComma(rk4Ref.poles.gsSteady.realDominant, 2)} rad/s
              </span>
              <span className="text-[#57534E]">Sobrepaso PD → GS:</span>
              <span className="text-right text-[#1C1917]">
                {formatDecimalComma(rk4Ref.metricsPd.overshootPct, 1)}% → {formatDecimalComma(rk4Ref.metricsGs.overshootPct, 1)}%
              </span>
              <span className="text-[#57534E]">Establec. PD → GS:</span>
              <span className="text-right text-[#1C1917]">
                {formatDecimalComma(rk4Ref.metricsPd.settlingTimeSec ?? 0, 2)} s → {formatDecimalComma(rk4Ref.metricsGs.settlingTimeSec ?? 0, 2)} s
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
