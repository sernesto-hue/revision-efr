import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { EFR_PARAMETERS_GLOSSARY, QUALITY_CRITERIA, SYNDROMES_MATRIX } from '../data/efrData';

type RevisionTab = 'all' | 'parameters' | 'syndromes' | 'formulas';

export const RevisionSheetSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<RevisionTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredGlossary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return EFR_PARAMETERS_GLOSSARY;
    return EFR_PARAMETERS_GLOSSARY.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q) ||
        item.clinicalSignificance.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const showParameters = activeTab === 'all' || activeTab === 'parameters';
  const showSyndromes = activeTab === 'all' || activeTab === 'syndromes';
  const showFormulas = activeTab === 'all' || activeTab === 'formulas';

  return (
    <section id="fiche-revision" className="scroll-mt-20">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">
            02. Modèle de révision structuré
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Fiche de synthèse EFR : volumes, syndromes et seuils
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Référentiel complet pour mémoriser les définitions physiologiques, les valeurs seuils GLI/ERS, l’orientation étiologique et les critères de validité d’une spirométrie.
          </p>
        </div>

        {/* Sub-navigation filter & search */}
        <div className="flex flex-wrap items-center gap-3 no-print">
          <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-lg">
            {[
              { id: 'all', label: 'Tout voir' },
              { id: 'parameters', label: 'Paramètres' },
              { id: 'syndromes', label: 'Syndromes' },
              { id: 'formulas', label: 'Qualité & Formules' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as RevisionTab)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* A. Glossary Table */}
        {showParameters && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-slate-200 bg-slate-50/60">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  A. Paramètres clés : spirométrie, pléthysmographie & DLCO
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Les valeurs théoriques sont calculées selon les équations de référence GLI (âge, sexe, taille, ethnie).
                </p>
              </div>
              <div className="relative w-full sm:w-64 no-print">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrer un paramètre (ex. CPT, DLCO)..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4 whitespace-nowrap">Sigle</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Paramètre & Catégorie</th>
                    <th className="py-2.5 px-4">Définition physiologique</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Norme / Seuil</th>
                    <th className="py-2.5 px-4">Intérêt clinique</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredGlossary.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Aucun paramètre ne correspond à « {searchQuery} ».
                      </td>
                    </tr>
                  ) : (
                    filteredGlossary.map((item) => (
                      <tr key={item.code} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 align-top font-mono font-semibold text-sky-800 whitespace-nowrap">
                          {item.code}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="font-semibold text-slate-900">{item.fullName}</div>
                          <div className="text-slate-500 mt-0.5">
                            {item.category} · {item.unit}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top text-slate-700 leading-relaxed max-w-xs">
                          {item.definition}
                        </td>
                        <td className="py-3 px-4 align-top font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          {item.normalThreshold}
                        </td>
                        <td className="py-3 px-4 align-top text-slate-600 leading-relaxed max-w-sm">
                          {item.clinicalSignificance}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* B. Syndromes Diagnostic Matrix */}
        {showSyndromes && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
            <div className="px-4 sm:px-5 py-4 border-b border-slate-200 bg-slate-50/60">
              <h3 className="text-base font-semibold text-slate-900">
                B. Matrice comparative des syndromes ventilatoires
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Profils attendus sur l’EFR complète (Spirométrie + Pléthysmographie + Diffusion).
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4 whitespace-nowrap">Profil fonctionnel</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">VEMS / CVF</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">CVF</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">VEMS</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">CPT</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">VR</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">DLCO</th>
                    <th className="py-2.5 px-4">Étiologies typiques</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {SYNDROMES_MATRIX.map((row) => (
                    <tr key={row.syndrome} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-900">{row.syndrome}</div>
                        <div className="text-slate-500 mt-0.5 max-w-[230px] leading-snug">
                          {row.mechanisms}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top font-mono tabular-nums font-medium text-slate-800 whitespace-nowrap">
                        {row.tiffeneau}
                      </td>
                      <td className="py-3 px-3 align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {row.cvf}
                      </td>
                      <td className="py-3 px-3 align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {row.vems}
                      </td>
                      <td className="py-3 px-3 align-top font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {row.cpt}
                      </td>
                      <td className="py-3 px-3 align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {row.vr}
                      </td>
                      <td className="py-3 px-3 align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {row.dlco}
                      </td>
                      <td className="py-3 px-4 align-top text-slate-600 max-w-xs leading-relaxed">
                        {row.examples}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* C. Formulas, Severity & Quality Criteria */}
        {showFormulas && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 print-break-inside-avoid">
            {/* Formulas & Severity */}
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="text-sm font-semibold text-slate-900 pb-3 mb-3 border-b border-slate-100">
                Formules & échelles de sévérité
              </h3>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-md space-y-1.5 font-mono tabular-nums text-slate-800">
                  <div>CPT = CV + VR = CI + CRF</div>
                  <div>CRF = VRE + VR</div>
                  <div>Index de Tiffeneau = VEMS / CVL</div>
                  <div>Index de Gaensler = VEMS / CVF</div>
                </div>

                <div>
                  <div className="font-semibold text-slate-900 mb-1.5">
                    Classification GOLD du TVO (VEMS post-BD)
                  </div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="text-slate-700">GOLD 1 · Léger</span>
                      <span className="font-mono tabular-nums font-medium">≥ 80 % théo</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="text-slate-700">GOLD 2 · Modéré</span>
                      <span className="font-mono tabular-nums font-medium">50 – 79 % théo</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="text-slate-700">GOLD 3 · Sévère</span>
                      <span className="font-mono tabular-nums font-medium">30 – 49 % théo</span>
                    </div>
                    <div className="flex justify-between px-3 py-1.5">
                      <span className="text-slate-700">GOLD 4 · Très sévère</span>
                      <span className="font-mono tabular-nums font-medium">&lt; 30 % théo</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-slate-900 mb-1">
                    Réversibilité aux bronchodilatateurs
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    <strong>ATS/ERS 2005 :</strong> Δ VEMS ou Δ CVF ≥ +12 % <em>et</em> ≥ +200 mL par rapport à la valeur initiale.
                    <br />
                    <strong>ERS/ATS 2022 :</strong> Δ VEMS ou Δ CVF &gt; +10 % de la valeur <em>théorique</em> prédite.
                  </p>
                </div>
              </div>
            </div>

            {/* Quality & Pearls */}
            {QUALITY_CRITERIA.slice(0, 2).map((block) => (
              <div key={block.category} className="bg-white border border-slate-200 rounded-lg p-5">
                <h3 className="text-sm font-semibold text-slate-900 pb-3 mb-3 border-b border-slate-100">
                  {block.category}
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                  {block.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-sky-700 font-semibold shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Exam Pitfalls full width on bottom if needed */}
            <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="text-sm font-semibold text-slate-900 pb-3 mb-3 border-b border-slate-100">
                {QUALITY_CRITERIA[2].category}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-700 leading-relaxed">
                {QUALITY_CRITERIA[2].items.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-amber-700 font-semibold shrink-0">
                      !
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
