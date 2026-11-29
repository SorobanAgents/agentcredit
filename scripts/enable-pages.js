const TOKEN = process.env.GITHUB_TOKEN || '';
const ORG = 'SorobanAgents';
const REPO = 'agentcredit';

async function main() {
  const res = await fetch(`https://api.github.com/repos/${ORG}/${REPO}/pages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Accept': 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      'User-Agent': 'SparkyPunk-Agent'
    },
    body: JSON.stringify({
      source: {
        branch: 'main',
        path: '/docs'
      }
    })
  });
  const data = await res.json();
  console.log('GitHub Pages status:', res.status, data);
}

main().catch(console.error);
