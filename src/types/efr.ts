export interface SpirometrySimulationParams {
  vemsPct: number; // % of predicted (30 - 130)
  cvfPct: number; // % of predicted (35 - 130)
  cptPct: number; // % of predicted (40 - 150)
  vrPct: number; // % of predicted (50 - 220)
  postBdGainPct: number; // % improvement on VEMS relative to pre-BD (0 - 35)
  dlcoPct: number; // % of predicted (25 - 125)
}

export interface SimulationPreset {
  id: string;
  label: string;
  shortTitle: string;
  description: string;
  params: SpirometrySimulationParams;
}

export type SemanticTone = 'nominal' | 'warning' | 'critical' | 'info';

export interface EfrInterpretationStep {
  stepNumber: string;
  title: string;
  metricLabel: string;
  metricValue: string;
  conclusion: string;
  tone: SemanticTone;
}

export interface EfrInterpretationResult {
  primarySyndrome: string;
  severityLabel: string;
  reversibilityLabel: string;
  trappingLabel: string;
  diffusionLabel: string;
  tone: SemanticTone;
  estimatedTiffeneau: number;
  vemsAbsL: number;
  cvfAbsL: number;
  postBdVemsL: number;
  postBdGainMl: number;
  postBdGainTheoPct: number;
  isReversibleAts2005: boolean;
  isReversibleErs2022: boolean;
  steps: EfrInterpretationStep[];
}

export type ParameterRule =
  | 'low_is_abnormal'
  | 'ratio_low_is_abnormal'
  | 'high_is_trapping'
  | 'both_bounds';

export interface SpirometryTableRow {
  id: string;
  code: string;
  name: string;
  category: 'Spirométrie forcée' | 'Volumes statiques' | 'Diffusion alvéolo-capillaire';
  unit: string;
  theoretical: number | null;
  lin: number | null;
  preBd: number | null;
  postBd: number | null;
  rule: ParameterRule;
  normalMinPct?: number;
  normalMaxPct?: number;
}

export interface LongitudinalVisit {
  id: string;
  date: string;
  context: string;
  vemsL: number | null;
  vemsPct: number | null;
  cvfL: number | null;
  cvfPct: number | null;
  cptPct: number | null;
  dlcoPct: number | null;
}

export interface PatientTrackingDossier {
  id: string;
  title: string;
  subtitle: string;
  patientCode: string;
  age: number;
  sex: 'H' | 'F';
  heightCm: number;
  smokingPa: number;
  diagnosis: string;
  treatment: string;
  detailedRows: SpirometryTableRow[];
  visits: LongitudinalVisit[];
}

export interface ParameterGlossaryItem {
  code: string;
  fullName: string;
  category: 'Débits & Volumes forcés' | 'Volumes statiques (Pléthysmographie)' | 'Transfert gazeux (DLCO)';
  unit: string;
  definition: string;
  normalThreshold: string;
  clinicalSignificance: string;
}

export interface SyndromeMatrixItem {
  syndrome: string;
  tiffeneau: string;
  cvf: string;
  vems: string;
  cpt: string;
  vr: string;
  dlco: string;
  mechanisms: string;
  examples: string;
}

export interface ClinicalCase {
  id: string;
  title: string;
  vignette: string;
  params: SpirometrySimulationParams;
  metrics: {
    label: string;
    unit: string;
    theo: string;
    lin: string;
    pre: string;
    prePct: string;
    post?: string;
    postPct?: string;
    delta?: string;
  }[];
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}
