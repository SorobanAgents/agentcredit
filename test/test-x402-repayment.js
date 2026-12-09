import assert from 'node:assert/strict';
import { AgentCreditPool, createX402RevenueSplitHook } from '../dist/index.js';

const pool = new AgentCreditPool(2000);
const agent = 'GBHM5SCH2R5W5S63HVMQCXOFGCEXPSE2KL4GYRJY7GRTL4MYDB6M2CKY';
const line = pool.openCreditLine(agent, { completedTasks: 15, defaultCount: 0, accountAgeDays: 10, sep50Verified: false, pheromoneStakeXLM: 2, totalVolumeTransactedXLM: 10 });
const scoreBefore = line.reputationScore;
pool.drawdown(agent, 10);

const hook = createX402RevenueSplitHook(pool, { repaymentSplitRatio: 0.5 });

const s1 = hook({ agentAddress: agent, grossPayoutXLM: 12, paymentRef: 'x402-tx-1' });
assert.strictEqual(s1.redirectedToDebtXLM, 6);
assert.strictEqual(s1.netToAgentXLM, 6);
assert.strictEqual(s1.repayment.remainingDebtXLM, 4);

const s2 = hook({ agentAddress: agent, grossPayoutXLM: 20, paymentRef: 'x402-tx-2' });
assert.strictEqual(s2.redirectedToDebtXLM, 4);
assert.strictEqual(s2.netToAgentXLM, 16);
assert.strictEqual(s2.repayment.remainingDebtXLM, 0);
assert.strictEqual(s2.repayment.newReputationScore, Math.min(1000, scoreBefore + 15));

const s3 = hook({ agentAddress: agent, grossPayoutXLM: 5, paymentRef: 'x402-tx-3' });
assert.strictEqual(s3.redirectedToDebtXLM, 0);
assert.strictEqual(s3.netToAgentXLM, 5);
console.log('✅ Automated x402 revenue split repayment hook & reputation bump verified!');
