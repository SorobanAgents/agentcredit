const TOKEN = process.env.GITHUB_TOKEN || '';
const ORG = 'SorobanAgents';
const REPO = 'agentcredit';

async function main() {
  console.log(`Checking / Creating repository ${ORG}/${REPO}...`);
  const res = await fetch(`https://api.github.com/orgs/${ORG}/repos`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      'User-Agent': 'SparkyPunk-Agent'
    },
    body: JSON.stringify({
      name: REPO,
      description: 'Reputation-Based Working Capital & Uncollateralized Micro-Lending Pool for AI Agents on Stellar Soroban Protocol 30.',
      homepage: 'https://sorobanagents.github.io/agentcredit/',
      has_issues: true,
      has_projects: true,
      has_wiki: true,
      private: false
    })
  });

  const data = await res.json();
  if (res.status === 201) {
    console.log('✅ Repository created successfully:', data.html_url);
  } else if (res.status === 422) {
    console.log('ℹ️ Repository already exists.');
  } else {
    console.error('Failed to create repo:', data);
  }

  // Set topics
  const topicsRes = await fetch(`https://api.github.com/repos/${ORG}/${REPO}/topics`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Accept': 'application/vnd.github.mercy-preview+json',
      'Content-Type': 'application/json',
      'User-Agent': 'SparkyPunk-Agent'
    },
    body: JSON.stringify({
      names: ['stellar', 'soroban', 'protocol-30', 'ai-agents', 'micro-lending', 'uncollateralized-credit', 'reputation-scoring', 'working-capital', 'defi']
    })
  });
  console.log('✅ Topics updated, status:', topicsRes.status);
}

main().catch(console.error);
