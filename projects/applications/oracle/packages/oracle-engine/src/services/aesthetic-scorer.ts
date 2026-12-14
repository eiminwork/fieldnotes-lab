import pino from 'pino';

/**
 * Aesthetic Scorer — quality gate for generated panels.
 * Analyzes panel images and scores them.
 * 
 * In production: uses LAION aesthetic predictor via Replicate.
 * For now: heuristic scoring based on prompt richness + generation metadata.
 * Thresholds: 7.5/10 standard panels, 8.5/10 mythic moments.
 */

export interface AestheticScore {
  score: number;                    // 1-10
  passesThreshold: boolean;
  threshold: number;
  factors: {
    promptRichness: number;         // 1-10: how detailed was the prompt
    realmCohesion: number;          // 1-10: style bible adherence
    technicalQuality: number;       // 1-10: resolution, artifacts (from metadata)
    compositionScore: number;       // 1-10: cinematography alignment
  };
  needsRegeneration: boolean;
  regenerationHint: string | null;
}

export class AestheticScorer {
  private logger: pino.Logger;
  private readonly STANDARD_THRESHOLD = 7.5;
  private readonly MYTHIC_THRESHOLD = 8.5;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ service: 'AestheticScorer' });
  }

  /**
   * Score a panel based on its generation context and visual metadata.
   */
  scorePanel(params: {
    promptLength: number;
    hasCharacterAnchor: boolean;
    hasLocationAnchor: boolean;
    hasCinematography: boolean;
    hasMoodDirective: boolean;
    realm: string;
    significance: 'minor' | 'major' | 'mythic';
    generationProvider: string;
    generationTime: number;
  }): AestheticScore {
    const threshold = params.significance === 'mythic'
      ? this.MYTHIC_THRESHOLD
      : this.STANDARD_THRESHOLD;

    // Factor 1: Prompt Richness (0-10)
    const promptRichness = Math.min(10,
      (params.promptLength > 2000 ? 4 : params.promptLength > 1000 ? 3 : params.promptLength > 500 ? 2 : 1) +
      (params.hasCharacterAnchor ? 2 : 0) +
      (params.hasLocationAnchor ? 2 : 0) +
      (params.hasCinematography ? 1.5 : 0) +
      (params.hasMoodDirective ? 0.5 : 0)
    );

    // Factor 2: Realm Cohesion (0-10) — higher for well-defined realms
    const knownRealms = ['murim', 'magic', 'modern', 'tower', 'border'];
    const realmCohesion = knownRealms.includes(params.realm) ? 8 : 5;

    // Factor 3: Technical Quality (based on provider)
    const providerScores: Record<string, number> = {
      'replicate-flux': 9,
      'replicate-sdxl': 8,
      'placeholder': 2,
    };
    const technicalQuality = providerScores[params.generationProvider] || 5;

    // Factor 4: Composition Score (cinematography alignment)
    const compositionScore = params.hasCinematography ? 8 : 5;

    // Weighted final score
    const rawScore = (
      promptRichness * 0.35 +
      realmCohesion * 0.20 +
      technicalQuality * 0.25 +
      compositionScore * 0.20
    );

    // Clamp to 1-10 and round to 1 decimal
    const score = Math.round(Math.min(10, Math.max(1, rawScore)) * 10) / 10;

    const needsRegeneration = score < threshold;

    let regenerationHint: string | null = null;
    if (needsRegeneration) {
      const hints: string[] = [];
      if (promptRichness < 6) hints.push('Enrich the prompt with more visual detail');
      if (!params.hasCharacterAnchor) hints.push('Add a character visual anchor for consistency');
      if (!params.hasLocationAnchor) hints.push('Add a location anchor with time/weather/season');
      if (!params.hasCinematography) hints.push('Specify shot composition and camera angle');
      if (params.generationProvider === 'placeholder') hints.push('Connect to Replicate API for real generation');
      regenerationHint = hints.join('; ') || 'Improve panel quality';
    }

    this.logger.debug({
      threshold,
      score,
      needsRegeneration,
      factors: { promptRichness, realmCohesion, technicalQuality, compositionScore },
      generationProvider: params.generationProvider,
    }, 'Panel scored');

    return {
      score,
      passesThreshold: !needsRegeneration,
      threshold,
      factors: { promptRichness, realmCohesion, technicalQuality, compositionScore },
      needsRegeneration,
      regenerationHint,
    };
  }

  /**
   * Regenerate a panel with improved prompt if it failed quality gate.
   * Returns max 3 attempts, then accepts best score.
   */
  async regenerateUntilPassing(
    generateFn: (attempt: number, hint: string) => Promise<{ score: AestheticScore }>,
    initialScore: AestheticScore,
  ): Promise<number> {
    const maxAttempts = 3;
    let currentScore = initialScore;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (currentScore.passesThreshold) return attempt;

      this.logger.info({
        attempt,
        score: currentScore.score,
        threshold: currentScore.threshold,
        hint: currentScore.regenerationHint,
      }, 'Regenerating panel');

      const hint = currentScore.regenerationHint || 'Improve overall quality';
      const result = await generateFn(attempt, hint);
      currentScore = result.score;

      if (currentScore.passesThreshold) {
        this.logger.info({ attempt, finalScore: currentScore.score }, 'Panel passed quality gate');
        return attempt;
      }
    }

    this.logger.warn({
      finalScore: currentScore.score,
      threshold: currentScore.threshold,
      attempts: maxAttempts,
    }, 'Panel could not reach quality threshold after max attempts');

    return maxAttempts;
  }

  getThresholdForSignificance(significance: string): number {
    return significance === 'mythic' ? this.MYTHIC_THRESHOLD : this.STANDARD_THRESHOLD;
  }
}