import { AgentCreditPool } from '../engine/credit-pool.js';
import { RepaymentResult } from '../types/index.js';

export interface X402RevenueSplitConfig {
  repaymentSplitRatio: number;
  minRepaymentXLM?: number;
}

export interface X402RevenueEvent {
  agentAddress: string;
  grossPayoutXLM: number;
  paymentRef: string;
}

export interface X402SplitSettlement {
  paymentRef: string;
  grossPayoutXLM: number;
  redirectedToDebtXLM: number;
  netToAgentXLM: number;
  repayment?: RepaymentResult;
}

export function createX402RevenueSplitHook(
  pool: AgentCreditPool,
  config: X402RevenueSplitConfig = { repaymentSplitRatio: 0.35, minRepaymentXLM: 0.0001 }
) {
  if (config.repaymentSplitRatio <= 0 || config.repaymentSplitRatio > 1) {
    throw new Error('repaymentSplitRatio must be between 0 (exclusive) and 1 (inclusive).');
  }
  const minRepay = config.minRepaymentXLM ?? 0.0001;

  return function onX402Settlement(event: X402RevenueEvent): X402SplitSettlement {
    if (event.grossPayoutXLM <= 0) {
      throw new Error('grossPayoutXLM must be positive.');
    }
    const line = pool.getCreditLine(event.agentAddress);
    if (!line || line.drawnXLM <= 0) {
      return {
        paymentRef: event.paymentRef,
        grossPayoutXLM: event.grossPayoutXLM,
        redirectedToDebtXLM: 0,
        netToAgentXLM: event.grossPayoutXLM,
      };
    }

    const targetSplit = Number((event.grossPayoutXLM * config.repaymentSplitRatio).toFixed(6));
    const repayAmount = Math.min(line.drawnXLM, targetSplit);

    if (repayAmount < minRepay) {
      return {
        paymentRef: event.paymentRef,
        grossPayoutXLM: event.grossPayoutXLM,
        redirectedToDebtXLM: 0,
        netToAgentXLM: event.grossPayoutXLM,
      };
    }

    const repayment = pool.repay(event.agentAddress, repayAmount);
    return {
      paymentRef: event.paymentRef,
      grossPayoutXLM: event.grossPayoutXLM,
      redirectedToDebtXLM: repayAmount,
      netToAgentXLM: Number((event.grossPayoutXLM - repayAmount).toFixed(6)),
      repayment,
    };
  };
}
