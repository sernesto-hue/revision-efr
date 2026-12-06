import {
  EfrInterpretationResult,
  EfrInterpretationStep,
  LongitudinalVisit,
  PatientTrackingDossier,
  SemanticTone,
  SpirometrySimulationParams,
  SpirometryTableRow,
} from '../types/efr';

// Reference adult theoretical values used for the interactive simulator
const REF_THEO_CVF_L = 4.50;
const REF_THEO_VEMS_L = 3.65; // Tiffeneau théorique ~ 81.1%

export function interpretEfrParams(params: SpirometrySimulationParams): EfrInterpretationResult {
  const cvfAbsL = +(REF_THEO_CVF_L * (params.cvfPct / 100)).toFixed(2);
  const vemsAbsL = +(REF_THEO_VEMS_L * (params.vemsPct / 100)).toFixed(2);
  const estimatedTiffeneau = cvfAbsL > 0 ? +((vemsAbsL / cvfAbsL) * 100).toFixed(1) : 0;

  const postBdVemsL = +(vemsAbsL * (1 + params.postBdGainPct / 100)).toFixed(2);
  const postBdGainMl = Math.round((postBdVemsL - vemsAbsL) * 1000);
  const postBdGainTheoPct = +(((postBdVemsL - vemsAbsL) / REF_THEO_VEMS_L) * 100).toFixed(1);

  const isObstructive = estimatedTiffeneau < 70;
  const isRestrictive = params.cptPct < 80;
  const isMixed = isObstructive && isRestrictive;
  const hasTrapping = params.vrPct > 120;
  const isReversibleAts2005 = params.postBdGainPct >= 12 && postBdGainMl >= 200;
  const isReversibleErs2022 = postBdGainTheoPct > 10;

  // Syndrome classification
  let primarySyndrome = 'Exploration ventilatoire normale';
  let tone: SemanticTone = 'nominal';

  if (isMixed) {
    primarySyndrome = 'Trouble ventilatoire mixte (TVO + TVR)';
    tone = 'critical';
  } else if (isObstructive) {
    primarySyndrome = 'Trouble ventilatoire obstructif (TVO)';
    tone = params.vemsPct < 50 ? 'critical' : 'warning';
  } else if (isRestrictive) {
    primarySyndrome = 'Trouble ventilatoire restrictif (TVR)';
    tone = params.cptPct < 60 ? 'critical' : 'warning';
  } else if (params.dlcoPct < 75) {
    primarySyndrome = 'Altération isolée de la diffusion (DLCO)';
    tone = 'warning';
  }

  // Severity (ATS/ERS for TVO based on VEMS%, or TVR based on CPT%)
  let severityLabel = 'Aucune anomalie';
  if (isObstructive) {
    if (params.vemsPct >= 70) severityLabel = 'Léger (VEMS ≥ 70 % théo)';
    else if (params.vemsPct >= 60) severityLabel = 'Modéré (VEMS 60–69 %)';
    else if (params.vemsPct >= 50) severityLabel = 'Modéré à sévère (VEMS 50–59 %)';
    else if (params.vemsPct >= 35) severityLabel = 'Sévère (VEMS 35–49 %)';
    else severityLabel = 'Très sévère (VEMS < 35 %)';
  } else if (isRestrictive) {
    if (params.cptPct >= 70) severityLabel = 'Restriction légère (CPT 70–79 %)';
    else if (params.cptPct >= 50) severityLabel = 'Restriction modérée (CPT 50–69 %)';
    else severityLabel = 'Restriction sévère (CPT < 50 %)';
  }

  // Reversibility
  let reversibilityLabel = 'Non testée / absente';
  if (params.postBdGainPct === 0) {
    reversibilityLabel = 'Aucune variation post-BD (0 %)';
  } else if (isReversibleAts2005 || isReversibleErs2022) {
    reversibilityLabel = `Significative (+${params.postBdGainPct}% / +${postBdGainMl} mL)`;
  } else {
    reversibilityLabel = `Non significative (+${params.postBdGainPct}% / +${postBdGainMl} mL)`;
  }

  // Trapping / Distension
  let trappingLabel = 'Volumes statiques équilibrés';
  if (params.cptPct > 120 && params.vrPct > 120) {
    trappingLabel = 'Distension thoracique (CPT & VR > 120 %)';
  } else if (hasTrapping) {
    trappingLabel = 'Piégeage gazeux (VR > 120 %)';
  } else if (params.cptPct < 80) {
    trappingLabel = 'Amputation des volumes (CPT < 80 %)';
  }

  // Diffusion
  let diffusionLabel = 'Normale (DLCO ≥ 80 %)';
  if (params.dlcoPct < 40) diffusionLabel = 'Altération sévère (DLCO < 40 %)';
  else if (params.dlcoPct < 60) diffusionLabel = 'Altération modérée (DLCO 40–59 %)';
  else if (params.dlcoPct < 80) diffusionLabel = 'Altération légère (DLCO 60–79 %)';

  const steps: EfrInterpretationStep[] = [
    {
      stepNumber: '01',
      title: 'Rapport de Tiffeneau / Gaensler',
      metricLabel: 'VEMS / CVF',
      metricValue: `${estimatedTiffeneau.toFixed(1)} %`,
      conclusion: isObstructive
        ? 'Inférieur à 70 % : confirme un trouble ventilatoire obstructif (TVO).'
        : 'Supérieur ou égal à 70 % : pas d’obstruction bronchique patente.',
      tone: isObstructive ? 'warning' : 'nominal',
    },
    {
      stepNumber: '02',
      title: 'Capacité Pulmonaire Totale (Pléthysmographie)',
      metricLabel: 'CPT (% théo)',
      metricValue: `${params.cptPct} %`,
      conclusion: isRestrictive
        ? 'CPT < 80 % : confirme un trouble ventilatoire restrictif (TVR).'
        : params.cptPct > 120
        ? 'CPT > 120 % : distension pulmonaire totale.'
        : 'CPT normale (80–120 %) : pas de syndrome restrictif.',
      tone: isRestrictive ? 'critical' : params.cptPct > 120 ? 'warning' : 'nominal',
    },
    {
      stepNumber: '03',
      title: 'Volume Résiduel & Piégeage',
      metricLabel: 'VR (% théo)',
      metricValue: `${params.vrPct} %`,
      conclusion: hasTrapping
        ? 'VR > 120 % : piégeage gazeux (air trapping) fréquent dans la BPCO ou l’asthme.'
        : 'VR dans les limites physiologiques.',
      tone: hasTrapping ? 'warning' : 'nominal',
    },
    {
      stepNumber: '04',
      title: 'Test de Réversibilité aux Bronchodilatateurs',
      metricLabel: 'Δ VEMS',
      metricValue: `+${postBdGainMl} mL (+${params.postBdGainPct}%)`,
      conclusion:
        isReversibleAts2005 || isReversibleErs2022
          ? `Critères positifs (${isReversibleAts2005 ? 'ATS 2005 : ≥ +12% et +200 mL' : ''}${
              isReversibleAts2005 && isReversibleErs2022 ? ' · ' : ''
            }${isReversibleErs2022 ? `ERS 2022 : +${postBdGainTheoPct}% théo > 10%` : ''}).`
          : 'Réversibilité non significative (< +12% ou < +200 mL et ≤ 10% théo).',
      tone: isReversibleAts2005 || isReversibleErs2022 ? 'info' : 'nominal',
    },
    {
      stepNumber: '05',
      title: 'Transfert du Monoxyde de Carbone',
      metricLabel: 'DLCO (% théo)',
      metricValue: `${params.dlcoPct} %`,
      conclusion:
        params.dlcoPct < 80
          ? `${diffusionLabel} : évoque emphysème, pneumopathie interstitielle ou atteinte vasculaire.`
          : 'Échanges alvéolo-capillaires préservés.',
      tone: params.dlcoPct < 60 ? 'critical' : params.dlcoPct < 80 ? 'warning' : 'nominal',
    },
  ];

  return {
    primarySyndrome,
    severityLabel,
    reversibilityLabel,
    trappingLabel,
    diffusionLabel,
    tone,
    estimatedTiffeneau,
    vemsAbsL,
    cvfAbsL,
    postBdVemsL,
    postBdGainMl,
    postBdGainTheoPct,
    isReversibleAts2005,
    isReversibleErs2022,
    steps,
  };
}

export interface ComputedRowMetrics {
  prePct: number | null;
  postPct: number | null;
  deltaAbs: number | null;
  deltaRelPct: number | null;
  deltaTheoPct: number | null;
  statusText: string;
  statusTone: SemanticTone;
}

export function computeRowMetrics(row: SpirometryTableRow): ComputedRowMetrics {
  const prePct =
    row.preBd !== null && row.theoretical !== null && row.theoretical > 0
      ? +((row.preBd / row.theoretical) * 100).toFixed(1)
      : null;

  const postPct =
    row.postBd !== null && row.theoretical !== null && row.theoretical > 0
      ? +((row.postBd / row.theoretical) * 100).toFixed(1)
      : null;

  const deltaAbs =
    row.preBd !== null && row.postBd !== null ? +(row.postBd - row.preBd).toFixed(2) : null;

  const deltaRelPct =
    row.preBd !== null && row.postBd !== null && row.preBd > 0
      ? +(((row.postBd - row.preBd) / row.preBd) * 100).toFixed(1)
      : null;

  const deltaTheoPct =
    row.preBd !== null && row.postBd !== null && row.theoretical !== null && row.theoretical > 0
      ? +(((row.postBd - row.preBd) / row.theoretical) * 100).toFixed(1)
      : null;

  let statusText = 'À renseigner';
  let statusTone: SemanticTone = 'info';

  if (row.preBd === null) {
    return { prePct, postPct, deltaAbs, deltaRelPct, deltaTheoPct, statusText, statusTone };
  }

  // Check reversibility first for VEMS / CVF
  const isVemsReversible =
    row.code === 'VEMS' &&
    deltaAbs !== null &&
    deltaRelPct !== null &&
    ((deltaRelPct >= 12 && deltaAbs >= 0.2) || (deltaTheoPct !== null && deltaTheoPct > 10));

  if (row.rule === 'ratio_low_is_abnormal') {
    const threshold = row.lin ?? 70;
    if (row.preBd < threshold) {
      statusText = `▼ Bas (< ${row.lin !== null ? 'LIN' : '70 %'})`;
      statusTone = 'warning';
    } else {
      statusText = '● Normal';
      statusTone = 'nominal';
    }
  } else if (row.rule === 'high_is_trapping') {
    const maxPct = row.normalMaxPct ?? 120;
    if (prePct !== null && prePct > maxPct) {
      statusText = '▲ Distension';
      statusTone = 'warning';
    } else if (row.lin !== null && row.preBd < row.lin) {
      statusText = '▼ Bas (< LIN)';
      statusTone = 'warning';
    } else {
      statusText = '● Normal';
      statusTone = 'nominal';
    }
  } else if (row.rule === 'both_bounds') {
    const maxPct = row.normalMaxPct ?? 120;
    const minPct = row.normalMinPct ?? 80;
    if ((row.lin !== null && row.preBd < row.lin) || (prePct !== null && prePct < minPct)) {
      statusText = '▼ Restrictif';
      statusTone = 'critical';
    } else if (prePct !== null && prePct > maxPct) {
      statusText = '▲ Distension';
      statusTone = 'warning';
    } else {
      statusText = '● Normal';
      statusTone = 'nominal';
    }
  } else {
    // low_is_abnormal
    const minPct = row.normalMinPct ?? 80;
    if ((row.lin !== null && row.preBd < row.lin) || (prePct !== null && prePct < minPct)) {
      if (isVemsReversible) {
        statusText = '✓ Réversible';
        statusTone = 'info';
      } else {
        statusText = '▼ Diminué';
        statusTone = prePct !== null && prePct < 50 ? 'critical' : 'warning';
      }
    } else if (isVemsReversible) {
      statusText = '✓ Réversible';
      statusTone = 'info';
    } else {
      statusText = '● Normal';
      statusTone = 'nominal';
    }
  }

  return {
    prePct,
    postPct,
    deltaAbs,
    deltaRelPct,
    deltaTheoPct,
    statusText,
    statusTone,
  };
}

export function computeVisitDelta(
  visit: LongitudinalVisit,
  baseline: LongitudinalVisit | undefined
): {
  tiffeneau: number | null;
  deltaMl: number | null;
  deltaPct: number | null;
  trendLabel: string;
  trendTone: SemanticTone;
} {
  const tiffeneau =
    visit.vemsL !== null && visit.cvfL !== null && visit.cvfL > 0
      ? +((visit.vemsL / visit.cvfL) * 100).toFixed(1)
      : null;

  if (!baseline || visit.id === baseline.id || visit.vemsL === null || baseline.vemsL === null) {
    return {
      tiffeneau,
      deltaMl: null,
      deltaPct: null,
      trendLabel: visit.id === baseline?.id ? '● Référence (J0)' : '—',
      trendTone: 'info',
    };
  }

  const deltaMl = Math.round((visit.vemsL - baseline.vemsL) * 1000);
  const deltaPct =
    baseline.vemsL > 0 ? +(((visit.vemsL - baseline.vemsL) / baseline.vemsL) * 100).toFixed(1) : null;

  let trendLabel = '● Stable';
  let trendTone: SemanticTone = 'nominal';

  if (deltaMl >= 200 || (deltaPct !== null && deltaPct >= 10)) {
    trendLabel = '▲ Amélioration';
    trendTone = 'info';
  } else if (deltaMl <= -150 || (deltaPct !== null && deltaPct <= -8)) {
    trendLabel = '▼ Déclin';
    trendTone = 'critical';
  }

  return {
    tiffeneau,
    deltaMl,
    deltaPct,
    trendLabel,
    trendTone,
  };
}

export function exportDossierToCsv(dossier: PatientTrackingDossier): void {
  const lines: string[] = [];
  const sep = ';';

  lines.push(`Dossier${sep}${dossier.title}`);
  lines.push(
    `Patient${sep}${dossier.patientCode}${sep}Âge${sep}${dossier.age} ans${sep}Sexe${sep}${dossier.sex}${sep}Taille${sep}${dossier.heightCm} cm`
  );
  lines.push(`Diagnostic${sep}${dossier.diagnosis}${sep}Traitement${sep}${dossier.treatment}`);
  lines.push('');

  // Table 1
  lines.push('BILAN SPIROMETRIQUE DETAILLE (PRE / POST-BRONCHODILATATEUR)');
  lines.push(
    [
      'Paramètre',
      'Libellé',
      'Unité',
      'Théorique',
      'LIN',
      'Pré-BD',
      '% Théo Pré',
      'Post-BD',
      '% Théo Post',
      'Delta Absolu',
      'Delta %',
      'Interprétation',
    ].join(sep)
  );

  for (const row of dossier.detailedRows) {
    const m = computeRowMetrics(row);
    lines.push(
      [
        row.code,
        row.name,
        row.unit,
        row.theoretical ?? '',
        row.lin ?? '',
        row.preBd ?? '',
        m.prePct ?? '',
        row.postBd ?? '',
        m.postPct ?? '',
        m.deltaAbs ?? '',
        m.deltaRelPct ?? '',
        m.statusText,
      ].join(sep)
    );
  }

  lines.push('');
  lines.push('SUIVI LONGITUDINAL DES VISITES');
  lines.push(
    [
      'Date',
      'Contexte / Traitement',
      'VEMS (L)',
      'VEMS (% théo)',
      'CVF (L)',
      'CVF (% théo)',
      'VEMS/CVF (%)',
      'CPT (% théo)',
      'DLCO (% théo)',
      'Delta VEMS vs J0 (mL)',
      'Statut',
    ].join(sep)
  );

  const baseline = dossier.visits[0];
  for (const visit of dossier.visits) {
    const vd = computeVisitDelta(visit, baseline);
    lines.push(
      [
        visit.date,
        visit.context,
        visit.vemsL ?? '',
        visit.vemsPct ?? '',
        visit.cvfL ?? '',
        visit.cvfPct ?? '',
        vd.tiffeneau ?? '',
        visit.cptPct ?? '',
        visit.dlcoPct ?? '',
        vd.deltaMl ?? '',
        vd.trendLabel,
      ].join(sep)
    );
  }

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `suivi_efr_${dossier.patientCode.toLowerCase().replace(/[^a-z0-9]/g, '_')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
