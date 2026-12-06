import React, { useMemo, useState } from 'react';
import { SpirometrySimulationParams } from '../types/efr';
import { interpretEfrParams } from '../utils/efrCalculations';

interface FlowVolumeChartProps {
  params: SpirometrySimulationParams;
  compact?: boolean;
}

type ChartMode = 'flow-volume' | 'volume-time' | 'both';

function generateFlowVolumePoints(
  cvfL: number,
  vemsPct: number,
  tiffeneau: number,
  peakFactor = 1
): { exp: [number, number][]; insp: [number, number][] } {
  const safeCvf = Math.max(1.2, Math.min(6.2, cvfL));
  // Theoretical DEP ~ 9.2 L/s, scaled smoothly with VEMS% & obstruction
  const obstructionRatio = Math.max(0.25, Math.min(1.15, tiffeneau / 80));
  const dep = Math.max(1.8, Math.min(11.2, 9.2 * (vemsPct / 100) * peakFactor * (0.75 + 0.25 * obstructionRatio)));
  const peakVol = safeCvf * 0.14;

  // Concavity factor: < 70% tiffeneau creates strong inward scooping
  const concavity = tiffeneau < 75 ? Math.min(2.6, 1 + ((75 - tiffeneau) / 35) * 1.55) : 0.92;

  const exp: [number, number][] = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const v = t * safeCvf;
    let flow = 0;
    if (v <= peakVol) {
      const rise = v / peakVol;
      flow = dep * Math.sin((rise * Math.PI) / 2);
    } else {
      const rem = (v - peakVol) / (safeCvf - peakVol);
      flow = dep * Math.pow(1 - rem, concavity);
    }
    exp.push([v, Math.max(0, flow)]);
  }

  // Inspiratory loop (semi-elliptical below axis)
  const pif = Math.max(2.0, Math.min(7.2, 5.6 * (0.55 + 0.45 * (vemsPct / 100))));
  const insp: [number, number][] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const v = safeCvf * (1 - t);
    const flow = -pif * Math.sin(t * Math.PI);
    insp.push([v, flow]);
  }

  return { exp, insp };
}

function generateVolumeTimePoints(cvfL: number, vemsL: number): [number, number][] {
  const safeCvf = Math.max(1.0, cvfL);
  const safeVems = Math.min(safeCvf * 0.96, Math.max(0.3, vemsL));
  // Exponential saturation V(t) = CVF * (1 - exp(-k * t)), calibrated so V(1) ≈ VEMS
  const ratio = Math.min(0.95, Math.max(0.25, safeVems / safeCvf));
  const k = -Math.log(1 - ratio);
  const pts: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * 6;
    const vol = safeCvf * (1 - Math.exp(-k * t));
    pts.push([t, vol]);
  }
  return pts;
}

export const FlowVolumeChart: React.FC<FlowVolumeChartProps> = ({ params, compact = false }) => {
  const [mode, setMode] = useState<ChartMode>('both');
  const [hoverVolume, setHoverVolume] = useState<number | null>(null);

  const interpretation = useMemo(() => interpretEfrParams(params), [params]);

  const theoreticalLoop = useMemo(() => generateFlowVolumePoints(4.5, 100, 81.1), []);
  const measuredLoop = useMemo(
    () => generateFlowVolumePoints(interpretation.cvfAbsL, params.vemsPct, interpretation.estimatedTiffeneau),
    [interpretation.cvfAbsL, params.vemsPct, interpretation.estimatedTiffeneau]
  );
  const postBdLoop = useMemo(() => {
    if (params.postBdGainPct <= 0) return null;
    const postCvf = interpretation.cvfAbsL * (1 + Math.min(0.15, (params.postBdGainPct / 100) * 0.45));
    const postVemsPct = params.vemsPct * (1 + params.postBdGainPct / 100);
    const postTiff = Math.min(86, interpretation.estimatedTiffeneau * (1 + (params.postBdGainPct / 100) * 0.55));
    return generateFlowVolumePoints(postCvf, postVemsPct, postTiff, 1.03);
  }, [interpretation.cvfAbsL, interpretation.estimatedTiffeneau, params.postBdGainPct, params.vemsPct]);

  // Volume-Time points
  const theoVt = useMemo(() => generateVolumeTimePoints(4.5, 3.65), []);
  const measVt = useMemo(
    () => generateVolumeTimePoints(interpretation.cvfAbsL, interpretation.vemsAbsL),
    [interpretation.cvfAbsL, interpretation.vemsAbsL]
  );
  const postVt = useMemo(() => {
    if (params.postBdGainPct <= 0) return null;
    const postCvf = interpretation.cvfAbsL * (1 + Math.min(0.15, (params.postBdGainPct / 100) * 0.45));
    return generateVolumeTimePoints(postCvf, interpretation.postBdVemsL);
  }, [interpretation.cvfAbsL, interpretation.postBdVemsL, params.postBdGainPct]);

  // SVG dimensions for Flow-Volume
  const fvW = 520;
  const fvH = compact ? 250 : 320;
  const padL = 48;
  const padR = 20;
  const padT = 22;
  const padB = 38;
  const maxVol = 6.0;
  const minFlow = -7.0;
  const maxFlow = 11.5;

  const mapX = (v: number) => padL + (v / maxVol) * (fvW - padL - padR);
  const mapY = (f: number) => padT + ((maxFlow - f) / (maxFlow - minFlow)) * (fvH - padT - padB);

  const toPath = (pts: [number, number][]) =>
    pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(x).toFixed(1)} ${mapY(y).toFixed(1)}`).join(' ');

  const fullLoopPath = (loop: { exp: [number, number][]; insp: [number, number][] }) =>
    `${toPath(loop.exp)} ${loop.insp
      .map(([x, y]) => `L ${mapX(x).toFixed(1)} ${mapY(y).toFixed(1)}`)
      .join(' ')} Z`;

  // SVG dimensions for Volume-Time
  const vtW = 340;
  const vtH = compact ? 250 : 320;
  const vtPadL = 44;
  const vtPadR = 16;
  const vtPadT = 22;
  const vtPadB = 38;
  const mapVtX = (t: number) => vtPadL + (t / 6) * (vtW - vtPadL - vtPadR);
  const mapVtY = (v: number) => vtPadT + ((5.5 - v) / 5.5) * (vtH - vtPadT - vtPadB);
  const toVtPath = (pts: [number, number][]) =>
    pts.map(([t, v], idx) => `${idx === 0 ? 'M' : 'L'} ${mapVtX(t).toFixed(1)} ${mapVtY(v).toFixed(1)}`).join(' ');

  const measuredColor =
    interpretation.tone === 'critical'
      ? '#DC2626'
      : interpretation.tone === 'warning'
      ? '#D97706'
      : '#0284C7';

  // Hover calculation for Flow-Volume
  const hoverMeasuredFlow = useMemo(() => {
    if (hoverVolume === null) return null;
    const closest = measuredLoop.exp.reduce((prev, curr) =>
      Math.abs(curr[0] - hoverVolume) < Math.abs(prev[0] - hoverVolume) ? curr : prev
    );
    return closest;
  }, [hoverVolume, measuredLoop.exp]);

  const showFv = mode === 'flow-volume' || mode === 'both';
  const showVt = mode === 'volume-time' || mode === 'both';

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Tracés spirométriques en temps réel
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Courbe théorique adulte de référence (pointillés) vs courbe mesurée Pré-BD et Post-BD
          </p>
        </div>

        {!compact && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setMode('both')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                mode === 'both'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vue combinée
            </button>
            <button
              type="button"
              onClick={() => setMode('flow-volume')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                mode === 'flow-volume'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Débit-Volume
            </button>
            <button
              type="button"
              onClick={() => setMode('volume-time')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                mode === 'volume-time'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Volume-Temps
            </button>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="inline-block w-5 border-t-2 border-dashed border-slate-400" />
          <span>Théorique (100 %)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block w-5 border-t-2" style={{ borderColor: measuredColor }} />
          <span className="font-medium text-slate-800">Mesurée Pré-BD</span>
        </div>
        {params.postBdGainPct > 0 && (
          <div className="flex items-center gap-2">
            <span className="inline-block w-5 border-t-2 border-emerald-600" />
            <span className="font-medium text-emerald-700">
              Post-BD (+{params.postBdGainPct} % VEMS)
            </span>
          </div>
        )}
      </div>

      {/* Charts Grid */}
      <div
        className={`grid gap-4 ${
          showFv && showVt && !compact ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {showFv && (
          <div className={showVt && !compact ? 'lg:col-span-7' : 'col-span-1'}>
            <div className="relative bg-slate-50/70 border border-slate-200/80 rounded-md p-2">
              <div className="flex items-center justify-between px-2 pt-1 pb-1">
                <span className="text-xs font-medium text-slate-700">
                  Boucle Débit-Volume (L/s vs L)
                </span>
                {hoverMeasuredFlow && (
                  <span className="text-xs font-mono tabular-nums text-sky-700">
                    V: {hoverMeasuredFlow[0].toFixed(2)} L · Débit: {hoverMeasuredFlow[1].toFixed(2)} L/s
                  </span>
                )}
              </div>

              <svg
                viewBox={`0 0 ${fvW} ${fvH}`}
                className="w-full h-auto cursor-crosshair select-none"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = ((e.clientX - rect.left) / rect.width) * fvW;
                  const vol = ((relX - padL) / (fvW - padL - padR)) * maxVol;
                  if (vol >= 0 && vol <= maxVol) setHoverVolume(vol);
                  else setHoverVolume(null);
                }}
                onMouseLeave={() => setHoverVolume(null)}
              >
                {/* Horizontal grid lines */}
                {[-5, 0, 2.5, 5, 7.5, 10].map((flowTick) => (
                  <g key={flowTick}>
                    <line
                      x1={padL}
                      x2={fvW - padR}
                      y1={mapY(flowTick)}
                      y2={mapY(flowTick)}
                      stroke={flowTick === 0 ? '#94A3B8' : '#E2E8F0'}
                      strokeWidth={flowTick === 0 ? 1.25 : 1}
                    />
                    <text
                      x={padL - 8}
                      y={mapY(flowTick) + 3.5}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {flowTick}
                    </text>
                  </g>
                ))}

                {/* Vertical grid lines */}
                {[0, 1, 2, 3, 4, 5, 6].map((volTick) => (
                  <g key={volTick}>
                    <line
                      x1={mapX(volTick)}
                      x2={mapX(volTick)}
                      y1={padT}
                      y2={fvH - padB}
                      stroke={volTick === 0 ? '#94A3B8' : '#E2E8F0'}
                      strokeWidth={volTick === 0 ? 1.25 : 1}
                    />
                    <text
                      x={mapX(volTick)}
                      y={fvH - padB + 15}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {volTick}
                    </text>
                  </g>
                ))}

                {/* Axis Labels */}
                <text
                  x={14}
                  y={(fvH - padB + padT) / 2}
                  textAnchor="middle"
                  transform={`rotate(-90, 14, ${(fvH - padB + padT) / 2})`}
                  className="fill-slate-500 text-[10px] font-medium"
                >
                  Débit (L/s)
                </text>
                <text
                  x={(fvW + padL - padR) / 2}
                  y={fvH - 6}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-medium"
                >
                  Volume expiré / inspiré (L)
                </text>

                {/* Quadrant annotations */}
                <text x={fvW - padR - 4} y={padT + 12} textAnchor="end" className="fill-slate-400 text-[9px]">
                  Expiration
                </text>
                <text x={fvW - padR - 4} y={fvH - padB - 6} textAnchor="end" className="fill-slate-400 text-[9px]">
                  Inspiration
                </text>

                {/* Theoretical Loop */}
                <path
                  d={fullLoopPath(theoreticalLoop)}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth={1.6}
                  strokeDasharray="4 4"
                />

                {/* Post-BD Loop */}
                {postBdLoop && (
                  <path
                    d={fullLoopPath(postBdLoop)}
                    fill="#10B981"
                    fillOpacity={0.07}
                    stroke="#059669"
                    strokeWidth={2}
                  />
                )}

                {/* Measured Loop */}
                <path
                  d={fullLoopPath(measuredLoop)}
                  fill={measuredColor}
                  fillOpacity={0.08}
                  stroke={measuredColor}
                  strokeWidth={2.4}
                />

                {/* Hover vertical crosshair */}
                {hoverMeasuredFlow && (
                  <g>
                    <line
                      x1={mapX(hoverMeasuredFlow[0])}
                      x2={mapX(hoverMeasuredFlow[0])}
                      y1={padT}
                      y2={fvH - padB}
                      stroke="#0284C7"
                      strokeWidth={1}
                      strokeDasharray="2 2"
                    />
                    <circle
                      cx={mapX(hoverMeasuredFlow[0])}
                      cy={mapY(hoverMeasuredFlow[1])}
                      r={4}
                      fill={measuredColor}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  </g>
                )}
              </svg>
            </div>
          </div>
        )}

        {showVt && !compact && (
          <div className={showFv ? 'lg:col-span-5' : 'col-span-1'}>
            <div className="bg-slate-50/70 border border-slate-200/80 rounded-md p-2 h-full flex flex-col justify-between">
              <div className="flex items-center justify-between px-2 pt-1 pb-1">
                <span className="text-xs font-medium text-slate-700">
                  Spirogramme Volume-Temps (0–6 s)
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  VEMS 1s : {interpretation.vemsAbsL.toFixed(2)} L
                </span>
              </div>

              <svg viewBox={`0 0 ${vtW} ${vtH}`} className="w-full h-auto select-none">
                {/* Horizontal Volume lines */}
                {[0, 1, 2, 3, 4, 5].map((vol) => (
                  <g key={vol}>
                    <line
                      x1={vtPadL}
                      x2={vtW - vtPadR}
                      y1={mapVtY(vol)}
                      y2={mapVtY(vol)}
                      stroke={vol === 0 ? '#94A3B8' : '#E2E8F0'}
                      strokeWidth={vol === 0 ? 1.25 : 1}
                    />
                    <text
                      x={vtPadL - 7}
                      y={mapVtY(vol) + 3.5}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {vol}
                    </text>
                  </g>
                ))}

                {/* Vertical Time lines */}
                {[0, 1, 2, 3, 4, 5, 6].map((sec) => (
                  <g key={sec}>
                    <line
                      x1={mapVtX(sec)}
                      x2={mapVtX(sec)}
                      y1={vtPadT}
                      y2={vtH - vtPadB}
                      stroke={sec === 1 ? '#CBD5E1' : sec === 0 ? '#94A3B8' : '#E2E8F0'}
                      strokeWidth={sec === 1 ? 1.25 : 1}
                      strokeDasharray={sec === 1 ? '3 3' : undefined}
                    />
                    <text
                      x={mapVtX(sec)}
                      y={vtH - vtPadB + 15}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px] font-mono tabular-nums"
                    >
                      {sec}s
                    </text>
                  </g>
                ))}

                {/* Axis labels */}
                <text
                  x={13}
                  y={(vtH - vtPadB + vtPadT) / 2}
                  textAnchor="middle"
                  transform={`rotate(-90, 13, ${(vtH - vtPadB + vtPadT) / 2})`}
                  className="fill-slate-500 text-[10px] font-medium"
                >
                  Volume (L)
                </text>
                <text
                  x={(vtW + vtPadL - vtPadR) / 2}
                  y={vtH - 6}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-medium"
                >
                  Temps expiratoire (secondes)
                </text>

                {/* Theoretical V-T */}
                <path
                  d={toVtPath(theoVt)}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth={1.6}
                  strokeDasharray="4 4"
                />

                {/* Post-BD V-T */}
                {postVt && (
                  <path
                    d={toVtPath(postVt)}
                    fill="none"
                    stroke="#059669"
                    strokeWidth={2}
                  />
                )}

                {/* Measured V-T */}
                <path
                  d={toVtPath(measVt)}
                  fill="none"
                  stroke={measuredColor}
                  strokeWidth={2.4}
                />

                {/* VEMS marker at t = 1s */}
                <circle
                  cx={mapVtX(1)}
                  cy={mapVtY(interpretation.vemsAbsL)}
                  r={4}
                  fill={measuredColor}
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
                <text
                  x={mapVtX(1) + 7}
                  y={mapVtY(interpretation.vemsAbsL) + 12}
                  className="fill-slate-700 text-[10px] font-mono tabular-nums font-medium"
                >
                  VEMS = {interpretation.vemsAbsL.toFixed(2)} L
                </text>
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Metric Strip directly below the visual stage */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
        <div>
          <div className="text-xs text-slate-500">VEMS / CVF</div>
          <div className="text-lg font-mono font-semibold tabular-nums text-slate-900">
            {interpretation.estimatedTiffeneau.toFixed(1)} %
          </div>
          <div className="text-xs text-slate-500">Seuil obstructif &lt; 70 %</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">VEMS Pré / Post-BD</div>
          <div className="text-lg font-mono font-semibold tabular-nums text-slate-900">
            {interpretation.vemsAbsL.toFixed(2)} <span className="text-xs font-normal text-slate-400">→</span>{' '}
            {interpretation.postBdVemsL.toFixed(2)} L
          </div>
          <div className="text-xs text-slate-500">
            {params.vemsPct} % théo · Δ +{interpretation.postBdGainMl} mL
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">CVF / CPT</div>
          <div className="text-lg font-mono font-semibold tabular-nums text-slate-900">
            {params.cvfPct} % / {params.cptPct} %
          </div>
          <div className="text-xs text-slate-500">VR : {params.vrPct} % théo</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Diffusion DLCO</div>
          <div className="text-lg font-mono font-semibold tabular-nums text-slate-900">
            {params.dlcoPct} %
          </div>
          <div className="text-xs text-slate-500">{interpretation.diffusionLabel}</div>
        </div>
      </div>
    </div>
  );
};
