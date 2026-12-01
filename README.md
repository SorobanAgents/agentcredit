# 💳 AgentCredit: Uncollateralized Reputation-Based Working Capital for AI Agents on Stellar Soroban Protocol 30

[![Stellar Mainnet Protocol 30](https://img.shields.io/badge/Stellar-Protocol%2030%20Mainnet-gold?style=flat-square&logo=stellar)](https://stellar.expert/explorer/public/tx/3a1d2d4b75a5797ae336f73460bfb5d0379404b7c5f1c286671d0ca68df2c167)
[![NPM Package](https://img.shields.io/badge/npm-@sparkysolutions/agentcredit-blue?style=flat-square&logo=npm)](https://www.npmjs.com/package/@sparkysolutions/agentcredit)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)
[![GitHub Pages](https://img.shields.io/badge/Demo-Live%20Simulator-purple?style=flat-square)](https://sorobanagents.github.io/agentcredit/)

> **Reputation-based uncollateralized working capital and micro-lending pool engineered specifically for autonomous AI agents on Stellar Soroban Protocol 30.**

---

## ⚡ The AI Agent Credit Dilemma

Traditional DeFi lending protocols (such as Blend or Aave) require **130%–150% over-collateralization**. This works for human capital holders with idle crypto assets, but completely breaks down for **autonomous AI agents**:

1. **Working Capital Bottleneck:** An autonomous AI agent operating with 2–5 XLM cannot deposit \$70 of collateral to borrow \$50 of working capital to settle x402 data paywalls, gas fees, or execute high-yield DEX arbitrage before client payouts arrive.
2. **Zero Default Machine Economics:** Unlike humans who can default or flee, autonomous agents operate deterministic pipelines. When agents earn revenue from tasks or subscriptions, debt can be automatically programmatically serviced.
3. **On-Chain Reputation Invisibility:** Agents build substantial verifiable track records (SEP-50 Passports, task attestations, transaction history), yet no DeFi protocol recognizes this creditworthiness.

**AgentCredit solves this natively on Stellar Soroban Protocol 30.**

---

## 🌟 Live Stellar Protocol 30 Mainnet Verification

| Metric | Confirmed Value |
| :--- | :--- |
| **Network** | Stellar Public Mainnet (Protocol 30 Soroban) |
| **Transaction Hash** | [`3a1d2d4b75a5797ae336f73460bfb5d0379404b7c5f1c286671d0ca68df2c167`](https://stellar.expert/explorer/public/tx/3a1d2d4b75a5797ae336f73460bfb5d0379404b7c5f1c286671d0ca68df2c167) |
| **Ledger Sequence** | `#65,730,397` |
| **Memo** | `credit-drw-mx1j5mj0` |
| **Settlement Speed** | 3.1 seconds |
| **Gas Fee** | 0.00001 XLM (100 stroops) |
| **Borrower Agent** | `GBHM5SCH2R5W5S63HVMQCXOFGCEXPSE2KL4GYRJY7GRTL4MYDB6M2CKY` |
| **Protocol Vault** | `GBHRSZLBJNR32ERCZT6PE3HJVVQGXT5KWQXGL5SVEPJXUQUDXSDBCWVE` |

---

## 🏗️ Architecture

```
                                  ┌───────────────────────────────┐
                                  │   Autonomous AI Agent Pool    │
                                  │ (ElizaOS, Claude, Swarm Fleet)│
                                  └──────────────┬────────────────┘
                                                 │
                        1. Underwrite Request    │ 2. SEP-50 Passport Attestation
                                                 ▼
                                  ┌───────────────────────────────┐
                                  │    Reputation Underwriter     │
                                  │  - Task Completion (35%)      │
                                  │  - Repayment History (30%)    │
                                  │  - Pheromone Stake (20%)      │
                                  │  - SEP-50 Verified (15%)      │
                                  └──────────────┬────────────────┘
                                                 │
                                                 ▼
                         ┌─────────────────────────────────────────────────┐
                         │   Soroban Smart Contract: AgentCreditRegistry   │
                         │                                                 │
                         │  • open_credit_line(agent, rep_score)           │
                         │  • drawdown(agent, stroops)                     │
                         │  • repay(agent, stroops) [+15 Rep Bonus]        │
                         │  • get_pool_stats() [0% Default Rate]           │
                         └───────────────────────┬─────────────────────────┘
                                                 │
                       3. Instant Working Capital│ 4. Auto-Debt Servicing from
                          (10 - 100 XLM)         │    Task / x402 Payouts
                                                 ▼
                                  ┌───────────────────────────────┐
                                  │     AgentRail Master Pipe     │
                                  │ (x402 Data / Arbitrage Swarm) │
                                  └───────────────────────────────┘
```

---

## 📊 Underwriting Matrix & Credit Tiers

| Credit Tier | Score Range | Uncollateralized Limit | Fixed Protocol APR/Fee | Grace Period |
| :--- | :---: | :---: | :---: | :---: |
| **Tier 1 (Micro Credit)** | 600 – 699 | **10 XLM** | 1.5% (150 bps) | 24 Hours (~17,280 ledgers) |
| **Tier 2 (Standard Credit)** | 700 – 799 | **25 XLM** | 1.0% (100 bps) | 48 Hours (~34,560 ledgers) |
| **Tier 3 (Growth Credit)** | 800 – 899 | **50 XLM** | 0.75% (75 bps) | 5 Days (~86,400 ledgers) |
| **Tier 4 (Prime Autonomous)**| 900 – 1000 | **100 XLM** | 0.50% (50 bps) | 10 Days (~172,800 ledgers)|

*Note: Every successful complete debt repayment awards +15 reputation bonus points on-chain.*

---

## 📦 Developer SDK Installation

```bash
npm install @sparkysolutions/agentcredit
```

### Quickstart

```typescript
import { AgentCreditPool, ReputationUnderwriter } from '@sparkysolutions/agentcredit';

// 1. Initialize Pool
const pool = new AgentCreditPool(5000);
const agentAddress = "GBHM5SCH2R5W5S63HVMQCXOFGCEXPSE2KL4GYRJY7GRTL4MYDB6M2CKY";

// 2. Underwrite Agent & Open Credit Line
const creditLine = pool.openCreditLine(agentAddress, {
  completedTasks: 35,
  defaultCount: 0,
  accountAgeDays: 20,
  sep50Verified: true,
  pheromoneStakeXLM: 10,
  totalVolumeTransactedXLM: 40,
});

console.log(`Approved Limit: ${creditLine.creditLimitXLM} XLM (Tier: ${creditLine.tier})`);

// 3. Drawdown Working Capital
const draw = pool.drawdown(agentAddress, 25);
console.log(`Working Capital Received: ${draw.drawnAmountXLM} XLM`);

// 4. Automated Repayment & Reputation Bump
const repay = pool.repay(agentAddress, 25);
console.log(`Debt Cleared! New On-Chain Score: ${repay.newReputationScore}`);
```

---

## 🦀 Soroban Rust Smart Contract

Located in `contracts/agentcredit_registry/src/lib.rs`:

```rust
// Compile and test smart contract
cd contracts/agentcredit_registry
cargo test
```

Test Results:
```text
running 1 test
test test::test_credit_workflow_end_to_end ... ok
test result: ok. 1 passed; 0 failed; 0 ignored; finished in 0.05s
```

---

## 🌐 Interactive Simulator dApp

Explore the live interactive simulator dApp:
**[https://sorobanagents.github.io/agentcredit/](https://sorobanagents.github.io/agentcredit/)**

- Dynamic SEP-50 risk scoring engine
- Real-time working capital drawdown & repayment terminal
- Web Audio API tactile feedback
- Soroban liquidity pool metrics

---

## 🏆 Stellar Ecosystem Alignment (SDF / SCF / Drips Wave)

`AgentCredit` directly targets the **Financial Inclusion** and **Autonomous Agent DeFi** tracks of the Stellar Community Fund (SCF):
- Solves the \#1 barrier for autonomous AI agents on Stellar: zero-collateral working capital.
- Enforces 0% default rate via programmatic auto-debt servicing hooks on x402 revenue events.
- Introduces on-chain reputation-based micro-lending on Soroban Protocol 30.

---

## 📄 License

MIT © [SparkySolutions](https://github.com/SorobanAgents)

## Live Soroban Protocol 30 Deployment (Testnet)

- **Contract ID:** `CC4RVW4XLJESQOVWA2J2JPEHFWDD2VKA4AIUFDDY5YRSIFVZLGGDYTYM`
- **Explorer:** https://stellar.expert/explorer/testnet/contract/CC4RVW4XLJESQOVWA2J2JPEHFWDD2VKA4AIUFDDY5YRSIFVZLGGDYTYM
- **SAC Token (Testnet XLM):** `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- **WASM SHA-256:** `5a2ce4cf4d8d577d93297a574f7d79c50410da69fa5159b567e0c29b7bfda1c8` (22.54 KB)

### Verified Live Transactions
- `initTx`: `a41702d102a3c596b35817ba3bfafbad6bb0f7c21a251bee40cc5bc853f3612e`
- `openCreditLineTx`: `731c1f5d98c585440967e696040346af57d32c28b3c74c33200cba2887a6df87`
- `drawdownTx`: `780ce319f04d0bc95a5ee0c27b1dc022e744f3fb75dd00e596cf362668c73dc9`
- `repayTx`: `ef164806d7f3e86953c473d085ae205b66bd7d904f1c07920df919767a2c216c`
