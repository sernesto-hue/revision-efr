import React, { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal, CheckCircle2, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { SIMULATION_PRESETS } from '../data/efrData';
import { SemanticTone, SpirometrySimulationParams } from '../types/efr';
import { interpretEfrParams } from '../utils/efrCalculations';
import { FlowVolumeChart } from './FlowVolumeChart';

function ToneBadgeText({ tone, text }: { tone: SemanticTone; text: string }) {
  const styles: Record<SemanticTone, string> = {
    nominal: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    warning: 'text-amber-800 bg-amber-50 border-amber-200',
    critical: 'text-rose-800 bg-rose-50 border-rose-200',
    info: 'text-sky-800 bg-sky-50 border-sky-200',
  };

  const Icon =
    tone === 'nominal'
      ? CheckCircle2
      : tone === 'warning'
      ? AlertTriangle
      : tone === 'critical'
      ? AlertCircle
      : Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${styles[tone]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{text}</span>
    </span>
  );
}

export const SimulatorSection: React.FC = () => {
  const [activePresetId, setActivePresetId] = useState<string>('normal');
  const [params, setParams] = useState<SpirometrySimulationParams>(SIMULATION_PRESETS[0].params);

  const interpretation = useMemo(() => interpretEfrParams(params), [params]);

  const handleSelectPreset = (presetId: string) => {
    const found = SIMULATION_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setActivePresetId(found.id);
      setParams({ ...found.params });
    }
  };

  const handleSliderChange = (key: keyof SpirometrySimulationParams, value: number) => {
    setActivePresetId('custom');
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const activePreset = SIMULATION_PRESETS.find((p) => p.id === activePresetId);

  return (
    <section id="simulateur" className="scroll-mt-20">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">
            01. Simulateur physiopathologique interactif
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Courbe débit-volume & raisonnement ATS/ERS
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Sélectionnez un profil clinique type ou ajustez les paramètres ventilatoires pour observer la déformation de la boucle et la démarche diagnostique pas à pas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleSelectPreset('normal')}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors self-start md:self-auto whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Réinitialiser (Normal)</span>
        </button>
      </div>

      {/* Clinical Preset Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 border border-slate-200/80 rounded-lg mb-5">
        {SIMULATION_PRESETS.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
        {activePresetId === 'custom' && (
          <span className="px-2.5 py-1 text-xs font-medium text-sky-800 whitespace-nowrap shrink-0">
            · Paramètres personnalisés
          </span>
        )}
      </div>

      {/* Main Two-Zone Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left/Top Interactive Stage (7 cols) */}
        <div className="xl:col-span-7 space-y-4">
          <FlowVolumeChart params={params} />

          {/* Active Interpretation Banner */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <div className="text-xs font-medium text-slate-500">
                Conclusion fonctionnelle automatisée
              </div>
              <ToneBadgeText tone={interpretation.tone} text={interpretation.primarySyndrome} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block">Sévérité</span>
                <span className="font-semibold text-slate-900">{interpretation.severityLabel}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Réversibilité post-BD</span>
                <span className="font-semibold text-slate-900">{interpretation.reversibilityLabel}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Volumes statiques</span>
                <span className="font-semibold text-slate-900">{interpretation.trappingLabel}</span>
              </div>
            </div>

            {activePreset && (
              <p className="text-xs text-slate-600 mt-3 pt-3 border-t border-slate-100">
                <span className="font-semibold text-slate-800">{activePreset.shortTitle} :</span>{' '}
                {activePreset.description}
              </p>
            )}
          </div>
        </div>

        {/* Right Control & Reasoning Deck (5 cols) */}
        <div className="xl:col-span-5 space-y-4">
          {/* Parameter Controls */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sky-700" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Paramètres spirométriques & pléthysmographiques
                </h3>
              </div>
            </div>

            <div className="space-y-4">
              {/* VEMS % */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-vems" className="font-medium text-slate-700">
                    VEMS (% théorique)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {params.vemsPct} % ({interpretation.vemsAbsL.toFixed(2)} L)
                  </span>
                </div>
                <input
                  id="slider-vems"
                  type="range"
                  min={25}
                  max={125}
                  step={1}
                  value={params.vemsPct}
                  onChange={(e) => handleSliderChange('vemsPct', Number(e.target.value))}
                  className="efr-slider w-full"
                />
              </div>

              {/* CVF % */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-cvf" className="font-medium text-slate-700">
                    CVF (% théorique)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {params.cvfPct} % ({interpretation.cvfAbsL.toFixed(2)} L)
                  </span>
                </div>
                <input
                  id="slider-cvf"
                  type="range"
                  min={35}
                  max={125}
                  step={1}
                  value={params.cvfPct}
                  onChange={(e) => handleSliderChange('cvfPct', Number(e.target.value))}
                  className="efr-slider w-full"
                />
              </div>

              {/* CPT % */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-cpt" className="font-medium text-slate-700">
                    CPT — Capacité Pulmonaire Totale (% théo)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {params.cptPct} %
                  </span>
                </div>
                <input
                  id="slider-cpt"
                  type="range"
                  min={40}
                  max={145}
                  step={1}
                  value={params.cptPct}
                  onChange={(e) => handleSliderChange('cptPct', Number(e.target.value))}
                  className="efr-slider w-full"
                />
              </div>

              {/* VR % */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-vr" className="font-medium text-slate-700">
                    VR — Volume Résiduel (% théo)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {params.vrPct} %
                  </span>
                </div>
                <input
                  id="slider-vr"
                  type="range"
                  min={45}
                  max={210}
                  step={1}
                  value={params.vrPct}
                  onChange={(e) => handleSliderChange('vrPct', Number(e.target.value))}
                  className="efr-slider w-full"
                />
              </div>

              {/* Post-BD Gain % */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-bd" className="font-medium text-slate-700">
                    Réponse Bronchodilatateurs (Δ VEMS %)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-emerald-700">
                    +{params.postBdGainPct} % (+{interpretation.postBdGainMl} mL)
                  </span>
                </div>
                <input
                  id="slider-bd"
                  type="range"
                  min={0}
                  max={35}
                  step={1}
                  value={params.postBdGainPct}
                  onChange={(e) => handleSliderChange('postBdGainPct', Number(e.target.value))}
                  className="efr-slider w-full"
                />
              </div>

              {/* DLCO % */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-dlco" className="font-medium text-slate-700">
                    DLCO — Diffusion du CO (% théo)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {params.dlcoPct} %
                  </span>
                </div>
                <input
                  id="slider-dlco"
                  type="range"
                  min={25}
                  max={125}
                  step={1}
                  value={params.dlcoPct}
                  onChange={(e) => handleSliderChange('dlcoPct', Number(e.target.value))}
                  className="efr-slider w-full"
                />
              </div>
            </div>
          </div>

          {/* Step-by-step Diagnostic Algorithm */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-slate-900 pb-3 mb-3 border-b border-slate-100">
              Algorithme d’interprétation en 5 étapes
            </h3>
            <div className="divide-y divide-slate-100">
              {interpretation.steps.map((step) => {
                const dotColor =
                  step.tone === 'critical'
                    ? 'text-rose-700'
                    : step.tone === 'warning'
                    ? 'text-amber-700'
                    : step.tone === 'info'
                    ? 'text-sky-700'
                    : 'text-emerald-700';

                return (
                  <div key={step.stepNumber} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-900">
                        <span className="font-mono text-slate-400 mr-1.5">{step.stepNumber}.</span>
                        {step.title}
                      </div>
                      <span className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${dotColor}`}>
                        {step.metricValue}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.conclusion}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
