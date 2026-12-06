import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { TelemetryPoint } from '../simulator/levitatorEngine';
import {
  TelemetryWindowSec,
  buildTelemetryWindow,
  computeLivePidMetrics,
  fmtEs,
} from '../simulator/d3TelemetryUtils';

interface D3PidTelemetryChartProps {
  history: TelemetryPoint[];
  modeLabel: string;
}

const WINDOW_OPTIONS: TelemetryWindowSec[] = [1.6, 3.2, 6.4];

const SVG_W = 720;
const SVG_H = 442;
const MARGIN = { left: 54, right: 18, top: 18, bottom: 28 };
const PLOT_W = SVG_W - MARGIN.left - MARGIN.right;

const PANELS = {
  position: { top: 18, height: 118, title: '1. Posición actual de la esfera (mm)' },
  error: { top: 162, height: 112, title: '2. Error de posición PID (mm · umbral 1,6 mm = 28 ADC)' },
  pwm: { top: 300, height: 112, title: '3. Salida del control PWM (ATmega328P 8 bits · ±255 @ 31,37 kHz)' },
} as const;

const bisectTime = d3.bisector<TelemetryPoint, number>((d) => d.t).center;

export const D3PidTelemetryChart: React.FC<D3PidTelemetryChartProps> = ({
  history,
  modeLabel,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [windowSec, setWindowSec] = useState<TelemetryWindowSec>(3.2);
  const [showZ, setShowZ] = useState(true);
  const [hoveredSample, setHoveredSample] = useState<TelemetryPoint | null>(null);

  const slice = useMemo(() => buildTelemetryWindow(history, windowSec), [history, windowSec]);
  const metrics = useMemo(() => computeLivePidMetrics(slice.points), [slice.points]);

  const sliceRef = useRef(slice);
  sliceRef.current = slice;

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');
    const errGrad = defs
      .append('linearGradient')
      .attr('id', 'd3-err-area-grad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    errGrad.append('stop').attr('offset', '0%').attr('stop-color', '#F472B6').attr('stop-opacity', 0.32);
    errGrad.append('stop').attr('offset', '100%').attr('stop-color', '#F472B6').attr('stop-opacity', 0.02);

    (Object.keys(PANELS) as Array<keyof typeof PANELS>).forEach((key) => {
      const p = PANELS[key];
      defs
        .append('clipPath')
        .attr('id', `clip-${key}`)
        .append('rect')
        .attr('x', 0)
        .attr('y', 0)
        .attr('width', PLOT_W)
        .attr('height', p.height);
    });

    const buildPanelSkeleton = (key: keyof typeof PANELS) => {
      const p = PANELS[key];
      const g = svg
        .append('g')
        .attr('class', `panel-${key}`)
        .attr('transform', `translate(${MARGIN.left},${p.top})`);

      g.append('rect')
        .attr('width', PLOT_W)
        .attr('height', p.height)
        .attr('fill', '#111722')
        .attr('stroke', '#222D40')
        .attr('stroke-width', 1);

      g.append('text')
        .attr('x', 8)
        .attr('y', 13)
        .attr('fill', '#CBD5E1')
        .attr('font-size', '10px')
        .attr('font-weight', '600')
        .attr('font-family', 'Plus Jakarta Sans, sans-serif')
        .text(p.title);

      g.append('g').attr('class', 'grid-y');
      g.append('g').attr('class', 'axis-y');
      g.append('g').attr('class', 'axis-x').attr('transform', `translate(0,${p.height})`);

      const plotArea = g.append('g').attr('class', 'plot-area').attr('clip-path', `url(#clip-${key})`);
      return { g, plotArea };
    };

    // Panel 1: Position
    const posP = buildPanelSkeleton('position');
    posP.plotArea.append('rect').attr('class', 'eq-band').attr('fill', '#22C55E').attr('fill-opacity', 0.1);
    posP.plotArea.append('line').attr('class', 'zero-line').attr('x1', 0).attr('x2', PLOT_W).attr('stroke', '#334155').attr('stroke-width', 1);
    posP.plotArea.append('path').attr('class', 'line-delta-z').attr('fill', 'none').attr('stroke', '#FBBF24').attr('stroke-width', 1.4);
    posP.plotArea.append('path').attr('class', 'line-pos-y').attr('fill', 'none').attr('stroke', '#4ADE80').attr('stroke-width', 1.6);
    posP.plotArea.append('path').attr('class', 'line-pos-x').attr('fill', 'none').attr('stroke', '#38BDF8').attr('stroke-width', 1.9);

    // Panel 2: Position Error
    const errP = buildPanelSkeleton('error');
    errP.plotArea.append('line').attr('class', 'zero-line').attr('x1', 0).attr('x2', PLOT_W).attr('stroke', '#334155').attr('stroke-width', 1);
    errP.plotArea.append('line').attr('class', 'capture-threshold').attr('x1', 0).attr('x2', PLOT_W).attr('stroke', '#22C55E').attr('stroke-width', 1).attr('stroke-dasharray', '3,3');
    errP.plotArea.append('path').attr('class', 'area-err-rad').attr('fill', 'url(#d3-err-area-grad)');
    errP.plotArea.append('path').attr('class', 'line-err-x').attr('fill', 'none').attr('stroke', '#38BDF8').attr('stroke-width', 1.2).attr('stroke-opacity', 0.75).attr('stroke-dasharray', '3,2');
    errP.plotArea.append('path').attr('class', 'line-err-y').attr('fill', 'none').attr('stroke', '#4ADE80').attr('stroke-width', 1.2).attr('stroke-opacity', 0.75).attr('stroke-dasharray', '3,2');
    errP.plotArea.append('path').attr('class', 'line-err-rad').attr('fill', 'none').attr('stroke', '#F472B6').attr('stroke-width', 1.9);

    // Panel 3: PWM Control Output (±255)
    const pwmP = buildPanelSkeleton('pwm');
    pwmP.plotArea.append('line').attr('class', 'zero-line').attr('x1', 0).attr('x2', PLOT_W).attr('stroke', '#334155').attr('stroke-width', 1);
    pwmP.plotArea.append('line').attr('class', 'sat-pos').attr('x1', 0).attr('x2', PLOT_W).attr('stroke', '#EF4444').attr('stroke-opacity', 0.55).attr('stroke-width', 1).attr('stroke-dasharray', '4,3');
    pwmP.plotArea.append('line').attr('class', 'sat-neg').attr('x1', 0).attr('x2', PLOT_W).attr('stroke', '#EF4444').attr('stroke-opacity', 0.55).attr('stroke-width', 1).attr('stroke-dasharray', '4,3');
    pwmP.plotArea.append('path').attr('class', 'line-pwm-y').attr('fill', 'none').attr('stroke', '#A78BFA').attr('stroke-width', 1.6);
    pwmP.plotArea.append('path').attr('class', 'line-pwm-x').attr('fill', 'none').attr('stroke', '#F87171').attr('stroke-width', 1.8);

    const hoverLayer = svg
      .append('g')
      .attr('class', 'd3-hover-layer')
      .attr('transform', `translate(${MARGIN.left},0)`)
      .style('display', 'none');

    hoverLayer
      .append('line')
      .attr('class', 'crosshair-v')
      .attr('y1', PANELS.position.top)
      .attr('y2', PANELS.pwm.top + PANELS.pwm.height)
      .attr('stroke', '#E2E8F0')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '3,3')
      .attr('stroke-opacity', 0.75);

    hoverLayer.append('circle').attr('class', 'dot-pos-x').attr('r', 3.5).attr('fill', '#38BDF8').attr('stroke', '#0F141C').attr('stroke-width', 1.2);
    hoverLayer.append('circle').attr('class', 'dot-pos-y').attr('r', 3.5).attr('fill', '#4ADE80').attr('stroke', '#0F141C').attr('stroke-width', 1.2);
    hoverLayer.append('circle').attr('class', 'dot-err-rad').attr('r', 3.5).attr('fill', '#F472B6').attr('stroke', '#0F141C').attr('stroke-width', 1.2);
    hoverLayer.append('circle').attr('class', 'dot-pwm-x').attr('r', 3.5).attr('fill', '#F87171').attr('stroke', '#0F141C').attr('stroke-width', 1.2);

    svg
      .append('rect')
      .attr('class', 'd3-interaction-overlay')
      .attr('x', MARGIN.left)
      .attr('y', PANELS.position.top)
      .attr('width', PLOT_W)
      .attr('height', PANELS.pwm.top + PANELS.pwm.height - PANELS.position.top)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('pointermove', function (event: PointerEvent) {
        const cur = sliceRef.current;
        if (cur.points.length === 0) return;
        const [mx] = d3.pointer(event, this);
        const xScale = d3.scaleLinear().domain([cur.tMin, cur.tMax]).range([0, PLOT_W]);
        const tHover = xScale.invert(mx);
        const idx = Math.max(0, Math.min(cur.points.length - 1, bisectTime(cur.points, tHover)));
        const pt = cur.points[idx];
        setHoveredSample(pt);

        const yPos = d3.scaleLinear().domain(cur.posDomain).range([PANELS.position.height, 0]);
        const yErr = d3.scaleLinear().domain(cur.errDomain).range([PANELS.error.height, 0]);
        const yPwm = d3.scaleLinear().domain(cur.pwmDomain).range([PANELS.pwm.height, 0]);

        const cx = xScale(pt.t);
        hoverLayer.style('display', null);
        hoverLayer.select('.crosshair-v').attr('x1', cx).attr('x2', cx);
        hoverLayer.select('.dot-pos-x').attr('cx', cx).attr('cy', PANELS.position.top + yPos(pt.posXmm));
        hoverLayer.select('.dot-pos-y').attr('cx', cx).attr('cy', PANELS.position.top + yPos(pt.posYmm));
        hoverLayer.select('.dot-err-rad').attr('cx', cx).attr('cy', PANELS.error.top + yErr(pt.radialErrMm));
        hoverLayer.select('.dot-pwm-x').attr('cx', cx).attr('cy', PANELS.pwm.top + yPwm(pt.pwmX));
      })
      .on('pointerleave', () => {
        hoverLayer.style('display', 'none');
        setHoveredSample(null);
      });
  }, []);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    const { points, tMin, tMax, posDomain, errDomain, pwmDomain } = slice;

    const xScale = d3.scaleLinear().domain([tMin, tMax]).range([0, PLOT_W]);
    const yPos = d3.scaleLinear().domain(posDomain).range([PANELS.position.height, 0]);
    const yErr = d3.scaleLinear().domain(errDomain).range([PANELS.error.height, 0]);
    const yPwm = d3.scaleLinear().domain(pwmDomain).range([PANELS.pwm.height, 0]);

    const styleAxes = (sel: d3.Selection<SVGGElement, unknown, null, undefined>) => {
      sel.selectAll('path, line').attr('stroke', '#334155');
      sel.selectAll('text').attr('fill', '#94A3B8').attr('font-size', '9.5px').attr('font-family', 'JetBrains Mono, monospace');
    };

    const drawGridAndAxes = (
      panelKey: keyof typeof PANELS,
      yScale: d3.ScaleLinear<number, number>,
      ticks: number[],
      showXLabels: boolean
    ) => {
      const panelG = svg.select<SVGGElement>(`.panel-${panelKey}`);
      panelG
        .select<SVGGElement>('.grid-y')
        .call(d3.axisLeft(yScale).tickValues(ticks).tickSize(-PLOT_W).tickFormat(() => ''))
        .call((g) => {
          g.select('.domain').remove();
          g.selectAll('line').attr('stroke', '#1E293B').attr('stroke-dasharray', '2,3');
        });

      panelG
        .select<SVGGElement>('.axis-y')
        .call(d3.axisLeft(yScale).tickValues(ticks).tickFormat((d) => String(d).replace('.', ',')))
        .call(styleAxes);

      panelG
        .select<SVGGElement>('.axis-x')
        .call(
          d3
            .axisBottom(xScale)
            .ticks(5)
            .tickFormat((d) => (showXLabels ? `${fmtEs(Number(d), 1)} s` : ''))
        )
        .call(styleAxes);
    };

    const posTickLim = posDomain[1];
    drawGridAndAxes('position', yPos, [-posTickLim, -posTickLim / 2, 0, posTickLim / 2, posTickLim], false);
    const errTickLim = errDomain[1];
    drawGridAndAxes('error', yErr, [-errTickLim, 0, errTickLim / 2, errTickLim], false);
    drawGridAndAxes('pwm', yPwm, [-255, -128, 0, 128, 255], true);

    // Panel 1
    const posG = svg.select('.panel-position .plot-area');
    posG
      .select('.eq-band')
      .attr('x', 0)
      .attr('width', PLOT_W)
      .attr('y', yPos(1.6))
      .attr('height', Math.max(0, yPos(-1.6) - yPos(1.6)));
    posG.select('.zero-line').attr('y1', yPos(0)).attr('y2', yPos(0));

    const linePosX = d3.line<TelemetryPoint>().x((d) => xScale(d.t)).y((d) => yPos(d.posXmm)).curve(d3.curveMonotoneX);
    const linePosY = d3.line<TelemetryPoint>().x((d) => xScale(d.t)).y((d) => yPos(d.posYmm)).curve(d3.curveMonotoneX);
    const lineDeltaZ = d3.line<TelemetryPoint>().x((d) => xScale(d.t)).y((d) => yPos(d.deltaZmm)).curve(d3.curveMonotoneX);

    posG.select('.line-pos-x').attr('d', linePosX(points) ?? '');
    posG.select('.line-pos-y').attr('d', linePosY(points) ?? '');
    posG.select('.line-delta-z').attr('d', showZ ? lineDeltaZ(points) ?? '' : '');

    // Panel 2
    const errG = svg.select('.panel-error .plot-area');
    errG.select('.zero-line').attr('y1', yErr(0)).attr('y2', yErr(0));
    errG.select('.capture-threshold').attr('y1', yErr(1.6)).attr('y2', yErr(1.6));

    const areaErrRad = d3.area<TelemetryPoint>().x((d) => xScale(d.t)).y0(yErr(0)).y1((d) => yErr(d.radialErrMm)).curve(d3.curveMonotoneX);
    const lineErrRad = d3.line<TelemetryPoint>().x((d) => xScale(d.t)).y((d) => yErr(d.radialErrMm)).curve(d3.curveMonotoneX);
    const lineErrX = d3.line<TelemetryPoint>().x((d) => xScale(d.t)).y((d) => yErr(d.errXmm)).curve(d3.curveMonotoneX);
    const lineErrY = d3.line<TelemetryPoint>().x((d) => xScale(d.t)).y((d) => yErr(d.errYmm)).curve(d3.curveMonotoneX);

    errG.select('.area-err-rad').attr('d', areaErrRad(points) ?? '');
    errG.select('.line-err-rad').attr('d', lineErrRad(points) ?? '');
    errG.select('.line-err-x').attr('d', lineErrX(points) ?? '');
    errG.select('.line-err-y').attr('d', lineErrY(points) ?? '');

    // Panel 3
    const pwmG = svg.select('.panel-pwm .plot-area');
    pwmG.select('.zero-line').attr('y1', yPwm(0)).attr('y2', yPwm(0));
    pwmG.select('.sat-pos').attr('y1', yPwm(255)).attr('y2', yPwm(255));
    pwmG.select('.sat-neg').attr('y1', yPwm(-255)).attr('y2', yPwm(-255));

    const linePwmX = d3.line<TelemetryPoint>().x((d) => xScale(d.t)).y((d) => yPwm(d.pwmX)).curve(d3.curveMonotoneX);
    const linePwmY = d3.line<TelemetryPoint>().x((d) => xScale(d.t)).y((d) => yPwm(d.pwmY)).curve(d3.curveMonotoneX);

    pwmG.select('.line-pwm-x').attr('d', linePwmX(points) ?? '');
    pwmG.select('.line-pwm-y').attr('d', linePwmY(points) ?? '');
  }, [slice, showZ]);

  const activeInspect = hoveredSample ?? (slice.points.length > 0 ? slice.points[slice.points.length - 1] : null);

  return (
    <section
      className="bg-[#0F141C] border border-[#263042] p-3.5 sm:p-4 space-y-3"
      aria-label="Visualización dinámica D3.js del sistema PID"
      data-testid="d3-pid-telemetry"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[#222D40] pb-2.5">
        <div>
          <h2 className="text-xs sm:text-sm font-semibold text-[#F8FAFC]">
            Osciloscopio Dinámico PID (D3.js) · {modeLabel}
          </h2>
          <p className="text-[11px] text-[#94A3B8] mt-0.5">
            Posición radial, error de seguimiento y salida PWM de 8 bits (31,37 kHz) en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <div className="flex items-center gap-1 bg-[#161E2C] border border-[#2A3548] p-0.5 rounded-xs">
            {WINDOW_OPTIONS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWindowSec(w)}
                className={`px-2 py-0.5 font-code rounded-xs cursor-pointer transition-colors ${
                  windowSec === w
                    ? 'bg-[#1E3A8A] text-white font-medium'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {fmtEs(w, 1)} s
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowZ((z) => !z)}
            aria-pressed={showZ}
            className={`px-2 py-1 rounded-xs border text-[11px] cursor-pointer transition-colors ${
              showZ
                ? 'bg-[#1E293B] border-[#FBBF24]/50 text-[#FDE68A]'
                : 'bg-[#161E2C] border-[#2A3548] text-[#94A3B8]'
            }`}
          >
            ΔZ pasivo: {showZ ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {activeInspect && (
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#141B27] border border-[#222D40] px-3 py-2 text-[11px] font-code tabular-nums"
          data-testid="d3-pid-readout"
        >
          <div>
            <span className="text-[#94A3B8] block text-[10px]">
              {hoveredSample ? `Cursor t = ${fmtEs(activeInspect.t, 2)} s` : `Tiempo t = ${fmtEs(activeInspect.t, 2)} s`}
            </span>
            <span className="text-[#38BDF8]">X:{fmtEs(activeInspect.posXmm, 1)}</span>{' '}
            <span className="text-[#4ADE80]">Y:{fmtEs(activeInspect.posYmm, 1)}</span>{' '}
            <span className="text-[#FBBF24]">ΔZ:{fmtEs(activeInspect.deltaZmm, 1)} mm</span>
          </div>
          <div>
            <span className="text-[#94A3B8] block text-[10px]">Error de posición</span>
            <span className="text-[#F472B6] font-semibold">
              ‖e‖ = {fmtEs(activeInspect.radialErrMm, 2)} mm
            </span>{' '}
            <span className="text-[#94A3B8]">(RMS {fmtEs(metrics.rmsRadialErrMm, 2)})</span>
          </div>
          <div>
            <span className="text-[#94A3B8] block text-[10px]">PWM (8 bits) / Corriente</span>
            <span className="text-[#F87171]">X:{Math.round(activeInspect.pwmX)}</span>{' '}
            <span className="text-[#A78BFA]">Y:{Math.round(activeInspect.pwmY)}</span>{' '}
            <span className="text-[#CBD5E1]">({fmtEs(activeInspect.currentXA, 2)} A)</span>
          </div>
          <div>
            <span className="text-[#94A3B8] block text-[10px]">Régimen ventana</span>
            <span className={metrics.inEquilibriumBand ? 'text-[#4ADE80]' : 'text-[#38BDF8]'}>
              {metrics.inEquilibriumBand ? 'Estacionaria ≤1,6 mm' : 'Captura'}
            </span>{' '}
            <span className="text-[#CBD5E1]">· {fmtEs(metrics.peakPwmDutyPct, 0)}%</span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-[#CBD5E1] font-code">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#38BDF8] inline-block" /> Pos X / e_x
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#4ADE80] inline-block" /> Pos Y / e_y
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#F472B6] inline-block" /> Error radial ‖e‖
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#F87171] inline-block" /> PWM X (D9/D10)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#A78BFA] inline-block" /> PWM Y (D3/D11)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#FBBF24] inline-block" /> ΔZ (pasivo)
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Gráfico dinámico en D3.js de posición actual de la esfera, error de posición PID y salida de control PWM de 8 bits"
        />
      </div>
    </section>
  );
};
