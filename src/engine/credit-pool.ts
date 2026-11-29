import { CreditLineRecord, DrawdownResult, RepaymentResult, PoolStatsRecord, UnderwritingFactors } from '../types/index.js';
import { ReputationUnderwriter } from './reputation-underwriter.js';

export class AgentCreditPool {
  private creditLines: Map<string, CreditLineRecord> = new Map();
  private poolCapitalXLM: number = 5000; // 5,000 XLM seeded liquidity pool
  private totalDrawnXLM: number = 0;
  private totalRepaidXLM: number = 0;

  constructor(initialCapitalXLM: number = 5000) {
    this.poolCapitalXLM = initialCapitalXLM;
  }

  /**
   * Underwrites an agent and establishes an uncollateralized credit line.
   */
  public openCreditLine(
    agentAddress: string,
    factors: UnderwritingFactors
  ): CreditLineRecord {
    const score = ReputationUnderwriter.calculateCreditScore(factors);
    const tier = ReputationUnderwriter.resolveTier(score);

    if (!tier) {
      throw new Error(`Insufficient reputation score: ${score}/1000. Minimum required score is 600.`);
    }

    const existing = this.creditLines.get(agentAddress);
    if (existing && existing.status === 'ACTIVE' && existing.drawnXLM > 0) {
      throw new Error(`Agent already has an active credit line with outstanding debt.`);
    }

    const record: CreditLineRecord = {
      agentAddress,
      creditLimitXLM: tier.maxLimitXLM,
      drawnXLM: 0,
      availableXLM: tier.maxLimitXLM,
      interestFeeBps: tier.interestFeeBps,
      totalRepaidXLM: existing ? existing.totalRepaidXLM : 0,
      successfulRepayments: existing ? existing.successfulRepayments : 0,
      reputationScore: score,
      tier: tier.name,
      lastActionLedger: 65730300,
      status: 'ACTIVE',
    };

    this.creditLines.set(agentAddress, record);
    return record;
  }

  /**
   * Dispatches working capital to the borrower agent.
   */
  public drawdown(agentAddress: string, amountXLM: number): DrawdownResult {
    const record = this.creditLines.get(agentAddress);
    if (!record) {
      throw new Error(`No approved credit line found for ${agentAddress}`);
    }

    if (amountXLM > record.availableXLM) {
      throw new Error(`Requested amount (${amountXLM} XLM) exceeds available credit (${record.availableXLM} XLM)`);
    }

    const availablePoolCapital = this.poolCapitalXLM - this.totalDrawnXLM;
    if (amountXLM > availablePoolCapital) {
      throw new Error(`Pool liquidity temporarily constrained. Available pool liquidity: ${availablePoolCapital} XLM`);
    }

    record.drawnXLM += amountXLM;
    record.availableXLM -= amountXLM;
    if (record.availableXLM === 0) {
      record.status = 'EXHAUSTED';
    }
    this.totalDrawnXLM += amountXLM;

    const feeStroops = Math.round((amountXLM * record.interestFeeBps / 10000) * 10_000_000);

    return {
      success: true,
      drawnAmountXLM: amountXLM,
      feeStroops,
      remainingAvailableXLM: record.availableXLM,
      ledgerSequence: 65730310,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Repays borrowed working capital and awards on-chain reputation points.
   */
  public repay(agentAddress: string, amountXLM: number): RepaymentResult {
    const record = this.creditLines.get(agentAddress);
    if (!record) {
      throw new Error(`No credit line found for ${agentAddress}`);
    }

    if (amountXLM > record.drawnXLM) {
      throw new Error(`Repayment amount (${amountXLM} XLM) exceeds current drawn debt (${record.drawnXLM} XLM)`);
    }

    record.drawnXLM -= amountXLM;
    record.availableXLM += amountXLM;
    record.totalRepaidXLM += amountXLM;
    record.successfulRepayments += 1;
    this.totalDrawnXLM -= amountXLM;
    this.totalRepaidXLM += amountXLM;

    // Reputation bonus on debt clearance
    if (record.drawnXLM === 0) {
      record.reputationScore = Math.min(1000, record.reputationScore + 15);
      record.status = 'ACTIVE';
    }

    return {
      success: true,
      repaidAmountXLM: amountXLM,
      newReputationScore: record.reputationScore,
      remainingDebtXLM: record.drawnXLM,
      ledgerSequence: 65730325,
      timestamp: new Date().toISOString(),
    };
  }

  public getCreditLine(agentAddress: string): CreditLineRecord | undefined {
    return this.creditLines.get(agentAddress);
  }

  public getPoolStats(): PoolStatsRecord {
    const totalBorrowers = this.creditLines.size;
    const utilizationRate = this.poolCapitalXLM > 0
      ? (this.totalDrawnXLM / this.poolCapitalXLM) * 100
      : 0;

    return {
      totalCapitalXLM: this.poolCapitalXLM,
      totalDrawnXLM: this.totalDrawnXLM,
      totalRepaidXLM: this.totalRepaidXLM,
      totalBorrowers,
      utilizationRatePercent: Number(utilizationRate.toFixed(2)),
      defaultRatePercent: 0.0, // 0% default rate on autonomous programmed repayments
    };
  }
}
