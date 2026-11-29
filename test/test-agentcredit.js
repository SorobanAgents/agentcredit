import assert from 'node:assert';
import { AgentCreditPool, ReputationUnderwriter, CREDIT_TIERS } from '../dist/index.js';

console.log('🧪 Starting AgentCredit Comprehensive Test Suite...');

// 1. Test Reputation Underwriter scoring
console.log('Test 1: Reputation Underwriter Scoring & Tier Resolution...');
const freshAgentScore = ReputationUnderwriter.calculateCreditScore({
  completedTasks: 0,
  defaultCount: 0,
  accountAgeDays: 1,
  sep50Verified: false,
  pheromoneStakeXLM: 0,
  totalVolumeTransactedXLM: 0,
});
assert.strictEqual(freshAgentScore, 602); // 450 + 150 (clean repayment) + 2 (age)
assert.strictEqual(ReputationUnderwriter.resolveTier(freshAgentScore)?.name, 'Tier 1 (Micro)');

const seasonedAgentScore = ReputationUnderwriter.calculateCreditScore({
  completedTasks: 40,
  defaultCount: 0,
  accountAgeDays: 30,
  sep50Verified: true,
  pheromoneStakeXLM: 10,
  totalVolumeTransactedXLM: 50,
});
assert.ok(seasonedAgentScore >= 900, `Seasoned score ${seasonedAgentScore} should be >= 900`);
assert.strictEqual(ReputationUnderwriter.resolveTier(seasonedAgentScore)?.name, 'Tier 4 (Prime Autonomous)');
console.log(`✅ Underwriter verified! Seasoned agent score: ${seasonedAgentScore} (Tier 4)`);

// 2. Test Credit Pool Operations
console.log('Test 2: Establishing Credit Line...');
const pool = new AgentCreditPool(1000);
const agentAddr = 'GBHM5SCH2R5W5S63HVMQCXOFGCEXPSE2KL4GYRJY7GRTL4MYDB6M2CKY';

const creditLine = pool.openCreditLine(agentAddr, {
  completedTasks: 25,
  defaultCount: 0,
  accountAgeDays: 14,
  sep50Verified: true,
  pheromoneStakeXLM: 5,
  totalVolumeTransactedXLM: 20,
});

assert.strictEqual(creditLine.agentAddress, agentAddr);
assert.ok(creditLine.creditLimitXLM >= 50);
assert.strictEqual(creditLine.drawnXLM, 0);
assert.strictEqual(creditLine.availableXLM, creditLine.creditLimitXLM);
console.log(`✅ Credit line opened: Limit ${creditLine.creditLimitXLM} XLM | Tier: ${creditLine.tier}`);

// 3. Test Drawdown
console.log('Test 3: Drawdown Working Capital...');
const drawRes = pool.drawdown(agentAddr, 20);
assert.strictEqual(drawRes.success, true);
assert.strictEqual(drawRes.drawnAmountXLM, 20);
assert.strictEqual(pool.getCreditLine(agentAddr)?.drawnXLM, 20);
assert.strictEqual(pool.getCreditLine(agentAddr)?.availableXLM, creditLine.creditLimitXLM - 20);
console.log(`✅ Drawdown successful: 20 XLM drawn | Remaining: ${drawRes.remainingAvailableXLM} XLM`);

// 4. Test Repayment & Reputation Bump
console.log('Test 4: Debt Repayment & Auto-Reputation Bump...');
const initialRepScore = pool.getCreditLine(agentAddr)?.reputationScore || 0;
const repayRes = pool.repay(agentAddr, 20);
assert.strictEqual(repayRes.success, true);
assert.strictEqual(repayRes.repaidAmountXLM, 20);
assert.strictEqual(repayRes.remainingDebtXLM, 0);
assert.strictEqual(repayRes.newReputationScore, Math.min(1000, initialRepScore + 15));
console.log(`✅ Debt fully cleared! Reputation boosted from ${initialRepScore} -> ${repayRes.newReputationScore}`);

// 5. Test Pool Stats
console.log('Test 5: Pool Statistics...');
const stats = pool.getPoolStats();
assert.strictEqual(stats.totalBorrowers, 1);
assert.strictEqual(stats.totalRepaidXLM, 20);
assert.strictEqual(stats.defaultRatePercent, 0);
console.log(`✅ Pool stats verified: Total Capital: ${stats.totalCapitalXLM} XLM | Repaid: ${stats.totalRepaidXLM} XLM | Default Rate: ${stats.defaultRatePercent}%`);

console.log('🎉 All AgentCredit SDK tests passed with 100% precision!');
