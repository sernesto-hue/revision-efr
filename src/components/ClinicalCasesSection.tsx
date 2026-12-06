import React, { useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { CLINICAL_CASES } from '../data/efrData';
import { FlowVolumeChart } from './FlowVolumeChart';

export const ClinicalCasesSection: React.FC = () => {
  const [activeCaseIndex, setActiveCaseIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const activeCase = CLINICAL_CASES[activeCaseIndex];
  const chosenIndex = selectedAnswers[activeCase.id];
  const isAnswered = chosenIndex !== undefined;
  const isCorrect = chosenIndex === activeCase.correctIndex;

  const totalAnswered = Object.keys(selectedAnswers).length;
  const totalCorrect = CLINICAL_CASES.filter(
    (c) => selectedAnswers[c.id] === c.correctIndex
  ).length;

  const handleSelectOption = (optIndex: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [activeCase.id]: optIndex }));
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setActiveCaseIndex(0);
  };

  return (
    <section id="cas-pratiques" className="scroll-mt-20 no-print">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">
            04. Entraînement & auto-évaluation
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Cas cliniques d’interprétation EFR
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Analysez les données spirométriques et la courbe débit-volume correspondante pour tester votre maîtrise des critères diagnostiques et des pièges d’examen.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="font-mono tabular-nums text-slate-700">
            Progression : <strong>{totalAnswered}</strong> / {CLINICAL_CASES.length} · Réussite :{' '}
            <strong className="text-emerald-700">{totalCorrect}</strong>
          </span>
          {totalAnswered > 0 && (
            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recommencer</span>
            </button>
          )}
        </div>
      </div>

      {/* Case Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 border border-slate-200/80 rounded-lg mb-5">
        {CLINICAL_CASES.map((c, idx) => {
          const isCurrent = idx === activeCaseIndex;
          const ans = selectedAnswers[c.id];
          const answeredRight = ans !== undefined && ans === c.correctIndex;
          const answeredWrong = ans !== undefined && ans !== c.correctIndex;

          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCaseIndex(idx)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isCurrent
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <span>Cas 0{idx + 1}</span>
              {answeredRight && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              {answeredWrong && <XCircle className="w-3.5 h-3.5 text-rose-600" />}
            </button>
          );
        })}
      </div>

      {/* Case Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Vignette + Spirometric Table + Flow-Volume Preview */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-2">
              {activeCase.title}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed mb-4">
              {activeCase.vignette}
            </p>

            {/* Case Spirometric Results Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2 px-3">Paramètre</th>
                    <th className="py-2 px-2 text-right">Théo</th>
                    <th className="py-2 px-2 text-right">LIN</th>
                    <th className="py-2 px-2 text-right">Pré-BD</th>
                    <th className="py-2 px-2 text-right">% Théo</th>
                    <th className="py-2 px-2 text-right">Post-BD</th>
                    <th className="py-2 px-3 text-right">Δ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
                  {activeCase.metrics.map((m) => (
                    <tr key={m.label} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                        {m.label}{' '}
                        <span className="font-mono font-normal text-[11px] text-slate-400">
                          ({m.unit})
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right text-slate-600">{m.theo}</td>
                      <td className="py-2 px-2 text-right text-slate-500">{m.lin}</td>
                      <td className="py-2 px-2 text-right font-semibold text-slate-900">
                        {m.pre}
                      </td>
                      <td className="py-2 px-2 text-right text-slate-700">{m.prePct}</td>
                      <td className="py-2 px-2 text-right text-slate-800">
                        {m.post ?? '—'}
                      </td>
                      <td className="py-2 px-3 text-right text-sky-800 font-medium">
                        {m.delta ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <FlowVolumeChart params={activeCase.params} compact />
        </div>

        {/* Right: Question & Correction */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">
            Question diagnostique
          </div>
          <h4 className="text-sm font-semibold text-slate-900 leading-snug mb-4">
            {activeCase.question}
          </h4>

          <div className="space-y-2.5">
            {activeCase.options.map((opt, idx) => {
              const isSelected = chosenIndex === idx;
              const isRightOption = idx === activeCase.correctIndex;

              let optionClass =
                'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300';

              if (isAnswered) {
                if (isRightOption) {
                  optionClass = 'border-emerald-300 bg-emerald-50 text-emerald-950';
                } else if (isSelected && !isRightOption) {
                  optionClass = 'border-rose-300 bg-rose-50 text-rose-950';
                } else {
                  optionClass = 'border-slate-200 bg-slate-50/50 text-slate-500';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-left p-3.5 text-xs leading-relaxed border rounded-md transition-colors flex items-start gap-2.5 ${optionClass}`}
                >
                  <span className="font-mono font-semibold shrink-0 mt-0.5">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <span className="flex-1">{opt}</span>
                  {isAnswered && isRightOption && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  {isAnswered && isSelected && !isRightOption && (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div
                className={`text-xs font-semibold mb-1.5 ${
                  isCorrect ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {isCorrect
                  ? '● Réponse exacte'
                  : `✖ Réponse incorrecte — la bonne réponse est ${String.fromCharCode(
                      65 + activeCase.correctIndex
                    )}`}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {activeCase.explanation}
              </p>

              {activeCaseIndex < CLINICAL_CASES.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveCaseIndex((i) => i + 1)}
                  className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-sky-700 rounded-md hover:bg-sky-800 transition-colors"
                >
                  Passer au cas suivant
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
