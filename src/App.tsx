import { Printer } from 'lucide-react';
import { ClinicalCasesSection } from './components/ClinicalCasesSection';
import { RevisionSheetSection } from './components/RevisionSheetSection';
import { SimulatorSection } from './components/SimulatorSection';
import { TrackingTablesSection } from './components/TrackingTablesSection';

export default function App() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 no-print">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Révision EFR
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#simulateur"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Simulateur
            </a>
            <a
              href="#fiche-revision"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Fiche de révision
            </a>
            <a
              href="#tableaux-suivi"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Tableaux de suivi
            </a>
            <a
              href="#cas-pratiques"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Cas pratiques
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-sky-700 rounded-md hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer la fiche</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Editorial Clinical Overview Header */}
        <div className="pb-8 mb-10 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
            <span>Pneumologie & Physiologie Respiratoire</span>
            <span aria-hidden="true">·</span>
            <span>Référentiel ATS / ERS & GOLD</span>
            <span aria-hidden="true">·</span>
            <span>Modèle interactif & suivi spirométrique</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-[1.15]">
                Modèle de révision des Épreuves Fonctionnelles Respiratoires & suivi spirométrique
              </h1>
              <p className="text-base text-slate-600 mt-3 max-w-3xl leading-relaxed">
                Un support complet pour réviser l’interprétation des courbes débit-volume, mémoriser les seuils diagnostiques (TVO, TVR, trouble mixte, DLCO) et consigner vos résultats spirométriques pré/post-bronchodilatateurs dans des tableaux de suivi éditables.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-2.5 no-print">
              <a
                href="#tableaux-suivi"
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Ouvrir les tableaux de suivi
              </a>
              <a
                href="#fiche-revision"
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                Consulter la fiche
              </a>
            </div>
          </div>
        </div>

        {/* 4 Core Workspace Sections */}
        <div className="space-y-16">
          <SimulatorSection />
          <hr className="border-slate-200" />
          <RevisionSheetSection />
          <hr className="border-slate-200" />
          <TrackingTablesSection />
          <hr className="border-slate-200" />
          <ClinicalCasesSection />
        </div>
      </main>

      {/* Quiet Clinical Footer */}
      <footer className="border-t border-slate-200 bg-white mt-16 no-print">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            Modèle pédagogique de révision EFR — Normes de référence indicatives (ATS/ERS & GOLD). À usage éducatif.
          </div>
          <div className="flex items-center gap-5">
            <a href="#simulateur" className="hover:text-slate-900 transition-colors">
              Simulateur
            </a>
            <a href="#fiche-revision" className="hover:text-slate-900 transition-colors">
              Fiche de révision
            </a>
            <a href="#tableaux-suivi" className="hover:text-slate-900 transition-colors">
              Tableaux de suivi
            </a>
            <a href="#cas-pratiques" className="hover:text-slate-900 transition-colors">
              Cas pratiques
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
