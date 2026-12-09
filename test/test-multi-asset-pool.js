import assert from 'node:assert/strict';
import { MultiAssetCreditPoolManager, SUPPORTED_CREDIT_ASSETS } from '../dist/index.js';

const mgr = new MultiAssetCreditPoolManager({ XLM: 1000, USDC: 10000, EURC: 8000 });
const agent = 'GBHM5SCH2R5W5S63HVMQCXOFGCEXPSE2KL4GYRJY7GRTL4MYDB6M2CKY';
const factors = { completedTasks: 35, defaultCount: 0, accountAgeDays: 25, sep50Verified: true, pheromoneStakeXLM: 10, totalVolumeTransactedXLM: 50 };

mgr.openCreditLine('USDC', agent, factors);
mgr.openCreditLine('EURC', agent, factors);

const dUsdc = mgr.drawdown('USDC', agent, 40);
const dEurc = mgr.drawdown('EURC', agent, 25);
assert.strictEqual(dUsdc.drawnAmountXLM, 40);
assert.strictEqual(dEurc.drawnAmountXLM, 25);

// Pools remain isolated
const stats = mgr.getAllPoolStats();
assert.strictEqual(stats.USDC.totalDrawnXLM, 40);
assert.strictEqual(stats.EURC.totalDrawnXLM, 25);
assert.strictEqual(stats.XLM.totalDrawnXLM, 0);
assert.strictEqual(stats.USDC.tokenContractId, SUPPORTED_CREDIT_ASSETS.USDC.tokenContractId);
assert.strictEqual(stats.EURC.tokenContractId, SUPPORTED_CREDIT_ASSETS.EURC.tokenContractId);

const rUsdc = mgr.repay('USDC', agent, 40);
assert.strictEqual(rUsdc.remainingDebtXLM, 0);
assert.strictEqual(mgr.getAllPoolStats().EURC.totalDrawnXLM, 25);
console.log('✅ Multi-asset USDC and EURC isolated working capital pools verified!');
