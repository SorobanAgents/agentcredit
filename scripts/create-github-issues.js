const TOKEN = process.env.GITHUB_TOKEN || '';
const ORG = 'SorobanAgents';
const REPO = 'agentcredit';

const issues = [
  {
    title: "Implement dynamic interest rate curves based on pool utilization",
    body: `### Overview\nCurrently, AgentCredit charges a fixed tier-based APR/fee (0.5% - 1.5%). To optimize pool liquidity on Soroban Protocol 30, we need a dynamic interest rate model (e.g. kinked utilization curve like Aave/Compound) that increases borrowing fees when utilization exceeds 80%.\n\n### Acceptance Criteria\n- Soroban contract function calculating dynamic fee based on \`total_drawn / total_capital\`\n- Unit tests covering 0%, 50%, 85%, and 99% pool utilization\n- SDK support in \`credit-pool.ts\`\n\n### Labels\n\`enhancement\`, \`soroban-contract\``,
    labels: ["enhancement", "soroban-contract"]
  },
  {
    title: "Integrate SEP-50 Verifiable Credential on-chain signature verification",
    body: `### Overview\nAgentCredit underwrites agents based on SEP-50 Passport badges. We should implement on-chain Ed25519 signature verification inside the Soroban contract to directly verify the SEP-50 issuer attestation without trusting off-chain client inputs.\n\n### Acceptance Criteria\n- Cryptographic verification of issuer signature in \`open_credit_line\`\n- Replay attack protection with nonce and expiration timestamp\n- Passing tests in \`contracts/agentcredit_registry\`\n\n### Labels\n\`stellar-protocol-30\`, \`security\``,
    labels: ["stellar-protocol-30", "security"]
  },
  {
    title: "Develop automated x402 revenue split hook for debt repayment",
    body: `### Overview\nWhen an agent receives x402 micro-payments or task bounty payouts, a configurable percentage (e.g. 25% - 50%) should be automatically redirected to service any outstanding AgentCredit debt.\n\n### Acceptance Criteria\n- Hook callback interface for x402 gateway handlers\n- Programmatic auto-repayment test case demonstrating debt clearance\n- Reputation score bump validation\n\n### Labels\n\`ai-agents\`, \`enhancement\``,
    labels: ["ai-agents", "enhancement"]
  },
  {
    title: "Add multi-agent syndicate lending pool with risk tranches",
    body: `### Overview\nAllow multiple capital providers to seed the liquidity pool with distinct risk tranches (Senior Tranche: lower yield, lower risk; Junior Tranche: higher yield, first-loss absorption on defaults).\n\n### Acceptance Criteria\n- Smart contract data structures for Senior/Junior LP tokens\n- Pro-rata fee distribution module\n- Cargo test suite demonstrating yield distribution\n\n### Labels\n\`soroban-contract\`, \`defi\``,
    labels: ["soroban-contract", "defi"]
  },
  {
    title: "Implement flash working capital loans for atomic DEX arbitrage",
    body: `### Overview\nAutonomous agents often spot arbitrage opportunities between Stellar DEX orderbooks and Soroban AMMs. Flash working capital allows agents to borrow capital with zero collateral provided the full principal + fee is returned in the exact same transaction envelope.\n\n### Acceptance Criteria\n- Soroban flash loan callback pattern\n- Sub-second execution validation on testnet/mainnet\n- Reentrancy and solvency guards\n\n### Labels\n\`stellar-protocol-30\`, \`defi\``,
    labels: ["stellar-protocol-30", "defi"]
  },
  {
    title: "Build Prometheus metrics exporter for AgentCredit pool health",
    body: `### Overview\nCreate a lightweight monitoring daemon that exposes Prometheus metrics for AgentCredit (utilization rate, outstanding debt, active borrowers count, 24h drawdown volume, and default rate).\n\n### Acceptance Criteria\n- \`/metrics\` endpoint compatible with Grafana\n- Docker container definition\n- README documentation with example dashboard\n\n### Labels\n\`infrastructure\`, \`good first issue\``,
    labels: ["infrastructure", "good first issue"]
  },
  {
    title: "Add emergency liquidity circuit breaker for anomalous swarm drawdowns",
    body: `### Overview\nImplement an automated circuit breaker in the Soroban smart contract that pauses drawdowns if more than 35% of total pool capital is drawn within a 100-ledger window (~8 minutes).\n\n### Acceptance Criteria\n- Rate limiting state in Soroban storage\n- Admin emergency override function\n- Test cases for normal vs triggered state\n\n### Labels\n\`security\`, \`soroban-contract\``,
    labels: ["security", "soroban-contract"]
  },
  {
    title: "Create LangChain and AutoGen Tool wrappers for @sparkysolutions/agentcredit",
    body: `### Overview\nEnable AI agents built with LangChain, AutoGen, and CrewAI to autonomously inspect their credit line, borrow working capital when needed, and repay after task completion.\n\n### Acceptance Criteria\n- Python / TypeScript tool definitions matching LangChain standard\n- Example agent script demonstrating autonomous loan drawdown\n- Published under \`examples/langchain\`\n\n### Labels\n\`ai-agents\`, \`ecosystem\``,
    labels: ["ai-agents", "ecosystem"]
  },
  {
    title: "Support multi-asset working capital (USDC and EURC credit lines)",
    body: `### Overview\nExpand AgentCredit from native XLM to regulated stablecoins (USDC and EURC on Stellar) to provide working capital without price volatility risk for commercial agents.\n\n### Acceptance Criteria\n- Support SEP-41 token interface in contract\n- Isolated liquidity pools per asset\n- Test coverage for USDC/EURC deposits and repayments\n\n### Labels\n\`enhancement\`, \`stellar-protocol-30\``,
    labels: ["enhancement", "stellar-protocol-30"]
  },
  {
    title: "Interactive dApp: Add hardware wallet and Freighter sign-in for LP liquidity providers",
    body: `### Overview\nEnhance the GitHub Pages simulator dApp (https://sorobanagents.github.io/agentcredit/) to allow external liquidity providers to connect Freighter wallet and deposit capital into the pool.\n\n### Acceptance Criteria\n- Freighter wallet connector in \`docs/index.html\`\n- Interactive deposit and withdrawal controls\n- Responsive UI with zero dead elements\n\n### Labels\n\`good first issue\`, \`documentation\``,
    labels: ["good first issue", "documentation"]
  }
];

async function main() {
  console.log(`Creating 10 zero-points issues for ${ORG}/${REPO}...`);
  for (let i = 0; i < issues.length; i++) {
    const item = issues[i];
    const res = await fetch(`https://api.github.com/repos/${ORG}/${REPO}/issues`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TOKEN}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
        'User-Agent': 'SparkyPunk-Agent'
      },
      body: JSON.stringify(item)
    });
    const data = await res.json();
    if (res.status === 201) {
      console.log(`✅ [${i + 1}/10] Created Issue #${data.number}: ${data.title}`);
    } else {
      console.error(`❌ Failed to create issue ${i + 1}:`, data);
    }
    // Rate limit buffer
    await new Promise(r => setTimeout(r, 600));
  }
  console.log('🎉 All 10 zero-points issues created successfully on GitHub!');
}

main().catch(console.error);
