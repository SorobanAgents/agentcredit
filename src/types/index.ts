export interface CreditTier {
  name: 'Tier 1 (Micro)' | 'Tier 2 (Standard)' | 'Tier 3 (Growth)' | 'Tier 4 (Prime Autonomous)';
  minScore: number;
  maxLimitXLM: number;
  interestFeeBps: number; // 100 bps = 1.0%
  repaymentGraceLedgers: number;
}

export interface UnderwritingFactors {
  completedTasks: number;
  defaultCount: number;
  accountAgeDays: number;
  sep50Verified: boolean;
  pheromoneStakeXLM: number;
  totalVolumeTransactedXLM: number;
}

export interface CreditLineRecord {
  agentAddress: string;
  creditLimitXLM: number;
  drawnXLM: number;
  availableXLM: number;
  interestFeeBps: number;
  totalRepaidXLM: number;
  successfulRepayments: number;
  reputationScore: number;
  tier: string;
  lastActionLedger: number;
  status: 'ACTIVE' | 'EXHAUSTED' | 'DELINQUENT';
}

export interface PoolStatsRecord {
  totalCapitalXLM: number;
  totalDrawnXLM: number;
  totalRepaidXLM: number;
  totalBorrowers: number;
  utilizationRatePercent: number;
  defaultRatePercent: number;
}

export interface DrawdownResult {
  success: boolean;
  txHash?: string;
  drawnAmountXLM: number;
  feeStroops: number;
  remainingAvailableXLM: number;
  ledgerSequence?: number;
  timestamp: string;
}

export interface RepaymentResult {
  success: boolean;
  txHash?: string;
  repaidAmountXLM: number;
  newReputationScore: number;
  remainingDebtXLM: number;
  ledgerSequence?: number;
  timestamp: string;
}
