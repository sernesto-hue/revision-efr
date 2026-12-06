import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { INITIAL_DOSSIERS } from '../data/efrData';
import {
  LongitudinalVisit,
  PatientTrackingDossier,
  SemanticTone,
  SpirometryTableRow,
} from '../types/efr';
import {
  computeRowMetrics,
  computeVisitDelta,
  exportDossierToCsv,
} from '../utils/efrCalculations';

const STORAGE_KEY = 'efr_revision_dossiers_v1';

function StatusLabel({ tone, text }: { tone: SemanticTone; text: string }) {
  const colorMap: Record<SemanticTone, string> = {
    nominal: 'text-emerald-700',
    warning: 'text-amber-700',
    critical: 'text-rose-700',
    info: 'text-sky-700',
  };
  return <span className={`font-medium whitespace-nowrap ${colorMap[tone]}`}>{text}</span>;
}

function parseNullableNumber(val: string): number | null {
  const trimmed = val.trim().replace(',', '.');
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export const TrackingTablesSection: React.FC = () => {
  const [dossiers, setDossiers] = useState<PatientTrackingDossier[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return INITIAL_DOSSIERS;
  });

  const [activeDossierId, setActiveDossierId] = useState<string>(dossiers[0]?.id ?? 'dossier-bpco');
  const [hoveredVisitIdx, setHoveredVisitIdx] = useState<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dossiers));
    } catch {
      // ignore storage write error
    }
  }, [dossiers]);

  const activeDossier = useMemo(
    () => dossiers.find((d) => d.id === activeDossierId) ?? dossiers[0],
    [dossiers, activeDossierId]
  );

  const updateActiveDossier = (updater: (d: PatientTrackingDossier) => PatientTrackingDossier) => {
    setDossiers((prev) => prev.map((d) => (d.id === activeDossier.id ? updater(d) : d)));
  };

  const handleRowFieldChange = (
    rowId: string,
    field: keyof Pick<SpirometryTableRow, 'theoretical' | 'lin' | 'preBd' | 'postBd'>,
    rawValue: string
  ) => {
    const num = parseNullableNumber(rawValue);
    updateActiveDossier((dossier) => ({
      ...dossier,
      detailedRows: dossier.detailedRows.map((row) =>
        row.id === rowId ? { ...row, [field]: num } : row
      ),
    }));
  };

  const handleVisitFieldChange = (
    visitId: string,
    field: keyof LongitudinalVisit,
    rawValue: string
  ) => {
    updateActiveDossier((dossier) => ({
      ...dossier,
      visits: dossier.visits.map((v) => {
        if (v.id !== visitId) return v;
        if (field === 'date' || field === 'context') {
          return { ...v, [field]: rawValue };
        }
        return { ...v, [field]: parseNullableNumber(rawValue) };
      }),
    }));
  };

  const handleAddVisit = () => {
    const newId = `visite-${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);
    const lastVisit = activeDossier.visits[activeDossier.visits.length - 1];
    const newVisit: LongitudinalVisit = {
      id: newId,
      date: today,
      context: `Visite de contrôle #${activeDossier.visits.length + 1}`,
      vemsL: lastVisit?.vemsL ?? null,
      vemsPct: lastVisit?.vemsPct ?? null,
      cvfL: lastVisit?.cvfL ?? null,
      cvfPct: lastVisit?.cvfPct ?? null,
      cptPct: lastVisit?.cptPct ?? null,
      dlcoPct: lastVisit?.dlcoPct ?? null,
    };
    updateActiveDossier((dossier) => ({
      ...dossier,
      visits: [...dossier.visits, newVisit],
    }));
  };

  const handleDeleteVisit = (visitId: string) => {
    if (activeDossier.visits.length <= 1) return;
    updateActiveDossier((dossier) => ({
      ...dossier,
      visits: dossier.visits.filter((v) => v.id !== visitId),
    }));
  };

  const handleResetActiveDossier = () => {
    const original = INITIAL_DOSSIERS.find((d) => d.id === activeDossier.id);
    if (!original) return;
    updateActiveDossier(() => structuredClone(original));
  };

  // Summary synthesis from Tableau 1
  const table1Summary = useMemo(() => {
    const findRow = (id: string) => activeDossier.detailedRows.find((r) => r.id === id);
    const tiff = findRow('tiffeneau');
    const vems = findRow('vems');
    const cpt = findRow('cpt');
    const dlco = findRow('dlco');

    const tiffVal = tiff?.preBd ?? null;
    const tiffLin = tiff?.lin ?? 70;
    const vemsMetrics = vems ? computeRowMetrics(vems) : null;
    const cptMetrics = cpt ? computeRowMetrics(cpt) : null;
    const dlcoMetrics = dlco ? computeRowMetrics(dlco) : null;

    if (tiffVal === null && (vems?.preBd ?? null) === null) {
      return 'Saisissez les valeurs mesurées Pré-BD / Post-BD dans le tableau pour obtenir la synthèse automatique.';
    }

    const parts: string[] = [];
    const hasTvo = tiffVal !== null && tiffVal < tiffLin;
    const hasTvr =
      cpt != null &&
      cpt.preBd !== null &&
      ((cpt.lin !== null && cpt.preBd < cpt.lin) ||
        (cptMetrics != null && cptMetrics.prePct !== null && cptMetrics.prePct < 80));

    if (hasTvo && hasTvr) parts.push('Trouble ventilatoire mixte (TVO + TVR)');
    else if (hasTvo && tiffVal !== null) parts.push(`TVO (VEMS/CVF = ${tiffVal.toFixed(1)} %)`);
    else if (hasTvr) parts.push(`TVR (CPT = ${cptMetrics?.prePct ?? '—'} % théo)`);
    else parts.push('Absence de TVO ou de TVR patent');

    if (vemsMetrics && vemsMetrics.deltaAbs !== null && vemsMetrics.deltaRelPct !== null) {
      const rev =
        (vemsMetrics.deltaRelPct >= 12 && vemsMetrics.deltaAbs >= 0.2) ||
        (vemsMetrics.deltaTheoPct !== null && vemsMetrics.deltaTheoPct > 10);
      parts.push(
        rev
          ? `Réversibilité significative (+${Math.round(vemsMetrics.deltaAbs * 1000)} mL / +${vemsMetrics.deltaRelPct} %)`
          : `Non réversible (+${Math.round(vemsMetrics.deltaAbs * 1000)} mL / +${vemsMetrics.deltaRelPct} %)`
      );
    }

    if (dlcoMetrics && dlcoMetrics.prePct !== null) {
      parts.push(`DLCO : ${dlcoMetrics.prePct} % théo`);
    }

    return parts.join(' · ');
  }, [activeDossier.detailedRows]);

  // Longitudinal SVG chart data
  const validVisits = useMemo(
    () =>
      activeDossier.visits.filter(
        (v) => v.vemsPct !== null || v.cvfPct !== null || v.dlcoPct !== null
      ),
    [activeDossier.visits]
  );

  const chartW = 760;
  const chartH = 210;
  const cPadL = 44;
  const cPadR = 24;
  const cPadT = 20;
  const cPadB = 34;

  const mapCX = (idx: number, total: number) => {
    if (total <= 1) return (cPadL + chartW - cPadR) / 2;
    return cPadL + (idx / (total - 1)) * (chartW - cPadL - cPadR);
  };
  const mapCY = (pct: number) => {
    const clamped = Math.max(20, Math.min(140, pct));
    return cPadT + ((140 - clamped) / 120) * (chartH - cPadT - cPadB);
  };

  const buildSeriesPath = (key: 'vemsPct' | 'cvfPct' | 'dlcoPct') => {
    const pts: string[] = [];
    validVisits.forEach((v, idx) => {
      const val = v[key];
      if (val !== null) {
        pts.push(`${pts.length === 0 ? 'M' : 'L'} ${mapCX(idx, validVisits.length).toFixed(1)} ${mapCY(val).toFixed(1)}`);
      }
    });
    return pts.join(' ');
  };

  const baselineVisit = activeDossier.visits[0];

  return (
    <section id="tableaux-suivi" className="scroll-mt-20">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">
            03. Tableaux de suivi spirométrique (éditables)
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Tableaux de suivi & bilan spirométrique complet
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Modifiez directement les valeurs mesurées ou sélectionnez le modèle vierge : les pourcentages théoriques, variations post-BD et tendances longitudinales se recalculent automatiquement.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => exportDossierToCsv(activeDossier)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimer</span>
          </button>
          <button
            type="button"
            onClick={handleResetActiveDossier}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser ce dossier</span>
          </button>
        </div>
      </div>

      {/* Dossier Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 border border-slate-200/80 rounded-lg mb-5 no-print">
        {dossiers.map((d) => {
          const isActive = d.id === activeDossier.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setActiveDossierId(d.id);
                setHoveredVisitIdx(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              {d.title}
            </button>
          );
        })}
      </div>

      {/* Editable Patient / Clinical Context Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{activeDossier.title}</h3>
            <p className="text-xs text-slate-500">{activeDossier.subtitle}</p>
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            ID : {activeDossier.patientCode} · {activeDossier.age} ans · {activeDossier.sex} · {activeDossier.heightCm} cm
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-slate-500 mb-1">Identifiant</label>
            <input
              type="text"
              value={activeDossier.patientCode}
              onChange={(e) =>
                updateActiveDossier((d) => ({ ...d, patientCode: e.target.value }))
              }
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Âge / Sexe</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                value={activeDossier.age}
                onChange={(e) =>
                  updateActiveDossier((d) => ({ ...d, age: Number(e.target.value) || 0 }))
                }
                className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded font-mono tabular-nums text-slate-900 focus:bg-white focus:outline-none focus:border-sky-600"
              />
              <select
                value={activeDossier.sex}
                onChange={(e) =>
                  updateActiveDossier((d) => ({ ...d, sex: e.target.value as 'H' | 'F' }))
                }
                className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-sky-600"
              >
                <option value="H">H</option>
                <option value="F">F</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Taille (cm) · Tabac (PA)</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                value={activeDossier.heightCm}
                onChange={(e) =>
                  updateActiveDossier((d) => ({ ...d, heightCm: Number(e.target.value) || 0 }))
                }
                className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded font-mono tabular-nums text-slate-900 focus:bg-white focus:outline-none focus:border-sky-600"
              />
              <input
                type="number"
                value={activeDossier.smokingPa}
                onChange={(e) =>
                  updateActiveDossier((d) => ({ ...d, smokingPa: Number(e.target.value) || 0 }))
                }
                title="Tabagisme en Paquets-Années"
                className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded font-mono tabular-nums text-slate-900 focus:bg-white focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
          <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">Hypothèse / Diagnostic EFR</label>
              <input
                type="text"
                value={activeDossier.diagnosis}
                onChange={(e) =>
                  updateActiveDossier((d) => ({ ...d, diagnosis: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Traitement de fond</label>
              <input
                type="text"
                value={activeDossier.treatment}
                onChange={(e) =>
                  updateActiveDossier((d) => ({ ...d, treatment: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-sky-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* TABLE 1: Bilan Spirométrique Détaillé Pré / Post-BD */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden mb-8">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Tableau 1 · Bilan spirométrique détaillé (Pré & Post-Bronchodilatateur)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Champs éditables : Théorique (GLI), LIN, Pré-BD et Post-BD. Les ratios et deltas se calculent en direct.
            </p>
          </div>
          <div className="text-xs font-medium text-sky-800">{table1Summary}</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-3 whitespace-nowrap">Paramètre</th>
                <th className="py-2.5 px-2 whitespace-nowrap">Unité</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Théorique</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">LIN</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Pré-BD</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">% Théo</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Post-BD</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">% Théo</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Δ Post-BD</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Interprétation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {activeDossier.detailedRows.map((row) => {
                const m = computeRowMetrics(row);
                const isRatio = row.code === 'VEMS/CVF';

                return (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2 px-3">
                      <div className="font-mono font-semibold text-slate-900">{row.code}</div>
                      <div className="text-[11px] text-slate-500">{row.name}</div>
                    </td>
                    <td className="py-2 px-2 font-mono text-slate-500 whitespace-nowrap">
                      {row.unit}
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="0.01"
                        aria-label={`${row.code} Théorique`}
                        value={row.theoretical ?? ''}
                        onChange={(e) => handleRowFieldChange(row.id, 'theoretical', e.target.value)}
                        className="w-16 px-1.5 py-1 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-800 focus:bg-white focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="0.01"
                        aria-label={`${row.code} LIN`}
                        value={row.lin ?? ''}
                        onChange={(e) => handleRowFieldChange(row.id, 'lin', e.target.value)}
                        className="w-16 px-1.5 py-1 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-600 focus:bg-white focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="0.01"
                        aria-label={`${row.code} Pré-BD`}
                        value={row.preBd ?? ''}
                        onChange={(e) => handleRowFieldChange(row.id, 'preBd', e.target.value)}
                        placeholder="—"
                        className="w-16 px-1.5 py-1 text-right font-mono tabular-nums font-semibold bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums font-medium text-slate-700 whitespace-nowrap">
                      {isRatio ? '—' : m.prePct !== null ? `${m.prePct.toFixed(0)} %` : '—'}
                    </td>
                    <td className="py-2 px-2 text-right">
                      {row.category === 'Spirométrie forcée' ? (
                        <input
                          type="number"
                          step="0.01"
                          aria-label={`${row.code} Post-BD`}
                          value={row.postBd ?? ''}
                          onChange={(e) => handleRowFieldChange(row.id, 'postBd', e.target.value)}
                          placeholder="—"
                          className="w-16 px-1.5 py-1 text-right font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
                        />
                      ) : (
                        <span className="text-slate-400 font-mono">—</span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {isRatio || row.category !== 'Spirométrie forcée'
                        ? '—'
                        : m.postPct !== null
                        ? `${m.postPct.toFixed(0)} %`
                        : '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {m.deltaAbs !== null && m.deltaRelPct !== null ? (
                        row.unit === 'L' ? (
                          <span>
                            {m.deltaAbs >= 0 ? '+' : ''}
                            {Math.round(m.deltaAbs * 1000)} mL ({m.deltaRelPct >= 0 ? '+' : ''}
                            {m.deltaRelPct} %)
                          </span>
                        ) : (
                          <span>
                            {m.deltaAbs >= 0 ? '+' : ''}
                            {m.deltaAbs} {row.unit}
                          </span>
                        )
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <StatusLabel tone={m.statusTone} text={m.statusText} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* TABLE 2 + CHART: Suivi Longitudinal Multi-Visites */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Tableau 2 · Suivi spirométrique longitudinal (évolution multi-visites)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Suivez la trajectoire du VEMS, de la CVF et de la DLCO dans le temps par rapport à la visite de référence (J0).
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddVisit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-sky-700 rounded-md hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 no-print"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ajouter une visite</span>
          </button>
        </div>

        {/* Longitudinal Trend SVG Chart */}
        {validVisits.length > 0 && (
          <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/40">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-4 border-t-2 border-sky-600" />
                  <span className="font-medium text-slate-800">VEMS (% théo)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block w-4 border-t-2 border-emerald-600" />
                  <span className="font-medium text-slate-800">CVF (% théo)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block w-4 border-t-2 border-amber-600" />
                  <span className="font-medium text-slate-800">DLCO (% théo)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block w-4 border-t border-dashed border-slate-400" />
                  <span>Seuil normal (80 %)</span>
                </div>
              </div>

              {hoveredVisitIdx !== null && validVisits[hoveredVisitIdx] && (
                <div className="text-xs font-mono tabular-nums text-slate-700">
                  {validVisits[hoveredVisitIdx].date} · VEMS:{' '}
                  {validVisits[hoveredVisitIdx].vemsPct ?? '—'}% · CVF:{' '}
                  {validVisits[hoveredVisitIdx].cvfPct ?? '—'}% · DLCO:{' '}
                  {validVisits[hoveredVisitIdx].dlcoPct ?? '—'}%
                </div>
              )}
            </div>

            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto max-h-56 select-none">
              {/* Horizontal percentage lines */}
              {[40, 60, 80, 100, 120].map((pct) => (
                <g key={pct}>
                  <line
                    x1={cPadL}
                    x2={chartW - cPadR}
                    y1={mapCY(pct)}
                    y2={mapCY(pct)}
                    stroke={pct === 80 ? '#94A3B8' : '#E2E8F0'}
                    strokeWidth={pct === 80 ? 1.25 : 1}
                    strokeDasharray={pct === 80 ? '4 4' : undefined}
                  />
                  <text
                    x={cPadL - 8}
                    y={mapCY(pct) + 3.5}
                    textAnchor="end"
                    className="fill-slate-500 text-[10px] font-mono tabular-nums"
                  >
                    {pct}%
                  </text>
                </g>
              ))}

              {/* Lines */}
              <path d={buildSeriesPath('cvfPct')} fill="none" stroke="#059669" strokeWidth={2} />
              <path d={buildSeriesPath('dlcoPct')} fill="none" stroke="#D97706" strokeWidth={2} />
              <path d={buildSeriesPath('vemsPct')} fill="none" stroke="#0284C7" strokeWidth={2.5} />

              {/* Points & Date Labels */}
              {validVisits.map((v, idx) => {
                const cx = mapCX(idx, validVisits.length);
                return (
                  <g
                    key={v.id}
                    onMouseEnter={() => setHoveredVisitIdx(idx)}
                    onMouseLeave={() => setHoveredVisitIdx(null)}
                    className="cursor-pointer"
                  >
                    <line
                      x1={cx}
                      x2={cx}
                      y1={cPadT}
                      y2={chartH - cPadB}
                      stroke={hoveredVisitIdx === idx ? '#CBD5E1' : 'transparent'}
                      strokeWidth={1}
                    />
                    {v.cvfPct !== null && (
                      <circle cx={cx} cy={mapCY(v.cvfPct)} r={3.5} fill="#059669" stroke="#FFF" strokeWidth={1.5} />
                    )}
                    {v.dlcoPct !== null && (
                      <circle cx={cx} cy={mapCY(v.dlcoPct)} r={3.5} fill="#D97706" stroke="#FFF" strokeWidth={1.5} />
                    )}
                    {v.vemsPct !== null && (
                      <circle cx={cx} cy={mapCY(v.vemsPct)} r={4} fill="#0284C7" stroke="#FFF" strokeWidth={1.5} />
                    )}
                    <text
                      x={cx}
                      y={chartH - 12}
                      textAnchor="middle"
                      className="fill-slate-600 text-[10px] font-mono tabular-nums"
                    >
                      {v.date}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Longitudinal Visits Editable Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Contexte clinique / Traitement</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">VEMS (L)</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">VEMS (%)</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">CVF (L)</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">CVF (%)</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">VEMS/CVF</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">CPT (%)</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">DLCO (%)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Δ VEMS vs J0</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Tendance</th>
                <th className="py-2.5 px-2 no-print" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {activeDossier.visits.map((visit) => {
                const vd = computeVisitDelta(visit, baselineVisit);
                return (
                  <tr key={visit.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2 px-3 whitespace-nowrap">
                      <input
                        type="date"
                        aria-label="Date de visite"
                        value={visit.date}
                        onChange={(e) => handleVisitFieldChange(visit.id, 'date', e.target.value)}
                        className="px-2 py-1 font-mono tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-800 focus:bg-white focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-3 min-w-[190px]">
                      <input
                        type="text"
                        aria-label="Contexte clinique"
                        value={visit.context}
                        onChange={(e) => handleVisitFieldChange(visit.id, 'context', e.target.value)}
                        className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-slate-800 focus:bg-white focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="0.01"
                        aria-label="VEMS en litres"
                        value={visit.vemsL ?? ''}
                        onChange={(e) => handleVisitFieldChange(visit.id, 'vemsL', e.target.value)}
                        placeholder="—"
                        className="w-15 px-1.5 py-1 text-right font-mono tabular-nums font-semibold bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="1"
                        aria-label="VEMS en pourcentage"
                        value={visit.vemsPct ?? ''}
                        onChange={(e) => handleVisitFieldChange(visit.id, 'vemsPct', e.target.value)}
                        placeholder="—"
                        className="w-14 px-1.5 py-1 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-800 focus:bg-white focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="0.01"
                        aria-label="CVF en litres"
                        value={visit.cvfL ?? ''}
                        onChange={(e) => handleVisitFieldChange(visit.id, 'cvfL', e.target.value)}
                        placeholder="—"
                        className="w-15 px-1.5 py-1 text-right font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="1"
                        aria-label="CVF en pourcentage"
                        value={visit.cvfPct ?? ''}
                        onChange={(e) => handleVisitFieldChange(visit.id, 'cvfPct', e.target.value)}
                        placeholder="—"
                        className="w-14 px-1.5 py-1 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-800 focus:bg-white focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {vd.tiffeneau !== null ? `${vd.tiffeneau.toFixed(1)} %` : '—'}
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="1"
                        aria-label="CPT en pourcentage"
                        value={visit.cptPct ?? ''}
                        onChange={(e) => handleVisitFieldChange(visit.id, 'cptPct', e.target.value)}
                        placeholder="—"
                        className="w-14 px-1.5 py-1 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-800 focus:bg-white focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        step="1"
                        aria-label="DLCO en pourcentage"
                        value={visit.dlcoPct ?? ''}
                        onChange={(e) => handleVisitFieldChange(visit.id, 'dlcoPct', e.target.value)}
                        placeholder="—"
                        className="w-14 px-1.5 py-1 text-right font-mono tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-800 focus:bg-white focus:outline-none focus:border-sky-600"
                      />
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {vd.deltaMl !== null && vd.deltaPct !== null ? (
                        <span>
                          {vd.deltaMl >= 0 ? '+' : ''}
                          {vd.deltaMl} mL ({vd.deltaPct >= 0 ? '+' : ''}
                          {vd.deltaPct} %)
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <StatusLabel tone={vd.trendTone} text={vd.trendLabel} />
                    </td>
                    <td className="py-2 px-2 text-right no-print">
                      {activeDossier.visits.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteVisit(visit.id)}
                          title="Supprimer cette visite"
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
