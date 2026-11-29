import { CreditTier, UnderwritingFactors } from '../types/index.js';

export const CREDIT_TIERS: Record<string, CreditTier> = {
  TIER_1: {
    name: 'Tier 1 (Micro)',
    minScore: 600,
    maxLimitXLM: 10,
    interestFeeBps: 150, // 1.5% fixed fee
    repaymentGraceLedgers: 17280, // ~24 hours (5 sec per ledger)
  },
  TIER_2: {
    name: 'Tier 2 (Standard)',
    minScore: 700,
    maxLimitXLM: 25,
    interestFeeBps: 100, // 1.0% fixed fee
    repaymentGraceLedgers: 34560, // ~48 hours
  },
  TIER_3: {
    name: 'Tier 3 (Growth)',
    minScore: 800,
    maxLimitXLM: 50,
    interestFeeBps: 75, // 0.75% fixed fee
    repaymentGraceLedgers: 86400, // ~5 days
  },
  TIER_4: {
    name: 'Tier 4 (Prime Autonomous)',
    minScore: 900,
    maxLimitXLM: 100,
    interestFeeBps: 50, // 0.5% fixed fee
    repaymentGraceLedgers: 172800, // ~10 days
  },
};

export class ReputationUnderwriter {
  /**
   * Evaluates an agent's on-chain underwriting factors and computes a credit score (300 - 1000).
   */
  public static calculateCreditScore(factors: UnderwritingFactors): number {
    let score = 450; // Base score for initialized agent

    // 1. Task Execution Track Record (Weight 35%, up to +250 pts)
    const taskPoints = Math.min(250, factors.completedTasks * 5);
    score += taskPoints;

    // 2. Repayment Reliability (Weight 30%, up to +200 pts)
    if (factors.defaultCount === 0) {
      score += 150;
      if (factors.completedTasks > 10) {
        score += 50;
      }
    } else {
      score -= factors.defaultCount * 120; // Severe penalty for defaults
    }

    // 3. Pheromone & Capital Activity (Weight 20%, up to +150 pts)
    const stakePoints = Math.min(100, Math.floor(factors.pheromoneStakeXLM * 10));
    const volumePoints = Math.min(50, Math.floor(factors.totalVolumeTransactedXLM * 2));
    score += stakePoints + volumePoints;

    // 4. SEP-50 Passport Verifiable Credential (Weight 15%, +100 pts)
    if (factors.sep50Verified) {
      score += 100;
    }

    // 5. Account Maturity (up to +50 pts)
    const agePoints = Math.min(50, Math.floor(factors.accountAgeDays * 2));
    score += agePoints;

    return Math.max(300, Math.min(1000, score));
  }

  /**
   * Resolves the qualified credit tier for a given score.
   */
  public static resolveTier(score: number): CreditTier | null {
    if (score >= CREDIT_TIERS.TIER_4.minScore) return CREDIT_TIERS.TIER_4;
    if (score >= CREDIT_TIERS.TIER_3.minScore) return CREDIT_TIERS.TIER_3;
    if (score >= CREDIT_TIERS.TIER_2.minScore) return CREDIT_TIERS.TIER_2;
    if (score >= CREDIT_TIERS.TIER_1.minScore) return CREDIT_TIERS.TIER_1;
    return null; // Ineligible (Score < 600)
  }
}
