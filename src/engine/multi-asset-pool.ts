import { AgentCreditPool } from './credit-pool.js';
import { CreditLineRecord, DrawdownResult, PoolStatsRecord, RepaymentResult, UnderwritingFactors } from '../types/index.js';

export type WorkingCapitalAsset = 'XLM' | 'USDC' | 'EURC';

export interface Sep41PoolAsset {
  code: WorkingCapitalAsset;
  tokenContractId: string;
  issuer?: string;
}

export const SUPPORTED_CREDIT_ASSETS: Record<WorkingCapitalAsset, Sep41PoolAsset> = {
  XLM: { code: 'XLM', tokenContractId: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC' },
  USDC: { code: 'USDC', tokenContractId: 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75', issuer: 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN' },
  EURC: { code: 'EURC', tokenContractId: 'CDTKPWPLOURQA2SGTKTUQOWRCBZEORB4BWBOMJ3D3ZTQQSGE5F6WQL37', issuer: 'GDHU6WRG4IEQXM5NZ4BMPKOXHW76MZM4Y2IEMFDVXBSDP6SJY4ITNPP2' },
};

/**
 * Isolated per-asset liquidity pools for XLM, USDC, and EURC working capital lines.
 */
export class MultiAssetCreditPoolManager {
  private readonly pools: Map<WorkingCapitalAsset, AgentCreditPool> = new Map();

  constructor(initialCapitalByAsset: Partial<Record<WorkingCapitalAsset, number>> = { XLM: 5000, USDC: 25000, EURC: 20000 }) {
    for (const [asset, cap] of Object.entries(initialCapitalByAsset)) {
      this.pools.set(asset as WorkingCapitalAsset, new AgentCreditPool(cap));
    }
  }

  public getPool(asset: WorkingCapitalAsset): AgentCreditPool {
    const pool = this.pools.get(asset);
    if (!pool) throw new Error(`No isolated liquidity pool configured for asset ${asset}`);
    return pool;
  }

  public openCreditLine(asset: WorkingCapitalAsset, agentAddress: string, factors: UnderwritingFactors): CreditLineRecord {
    return this.getPool(asset).openCreditLine(agentAddress, factors);
  }

  public drawdown(asset: WorkingCapitalAsset, agentAddress: string, amount: number): DrawdownResult {
    return this.getPool(asset).drawdown(agentAddress, amount);
  }

  public repay(asset: WorkingCapitalAsset, agentAddress: string, amount: number): RepaymentResult {
    return this.getPool(asset).repay(agentAddress, amount);
  }

  public getAllPoolStats(): Record<string, PoolStatsRecord & { tokenContractId: string }> {
    const out: Record<string, PoolStatsRecord & { tokenContractId: string }> = {};
    for (const [asset, pool] of this.pools.entries()) {
      out[asset] = {
        ...pool.getPoolStats(),
        tokenContractId: SUPPORTED_CREDIT_ASSETS[asset].tokenContractId,
      };
    }
    return out;
  }
}
