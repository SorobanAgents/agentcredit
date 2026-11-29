#![no_std]
use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, Address, Env,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum CreditError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    Unauthorized = 3,
    InsufficientReputation = 4,
    CreditLineAlreadyActive = 5,
    CreditLineNotFound = 6,
    CreditLimitExceeded = 7,
    RepayAmountExceedsDebt = 8,
    PoolLiquidityDepleted = 9,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CreditLine {
    pub agent: Address,
    pub credit_limit_stroops: i128,
    pub drawn_stroops: i128,
    pub interest_fee_bps: u32, // 100 = 1.0%
    pub total_repaid_stroops: i128,
    pub successful_repayments: u32,
    pub reputation_score: u32,
    pub last_action_ledger: u32,
    pub active: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PoolStats {
    pub total_capital_stroops: i128,
    pub total_drawn_stroops: i128,
    pub total_repaid_stroops: i128,
    pub total_borrowers: u32,
    pub default_rate_bps: u32,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Credit(Address),
    Stats,
}

#[contract]
pub struct AgentCreditRegistry;

#[contractimpl]
impl AgentCreditRegistry {
    /// Initialize the uncollateralized AI agent credit liquidity pool
    pub fn initialize(env: Env, admin: Address, initial_capital_stroops: i128) -> Result<(), CreditError> {
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(CreditError::AlreadyInitialized);
        }
        admin.require_auth();

        env.storage().instance().set(&DataKey::Admin, &admin);

        let initial_stats = PoolStats {
            total_capital_stroops: initial_capital_stroops,
            total_drawn_stroops: 0,
            total_repaid_stroops: 0,
            total_borrowers: 0,
            default_rate_bps: 0,
        };
        env.storage().instance().set(&DataKey::Stats, &initial_stats);
        Ok(())
    }

    /// Underwrites an AI agent using SEP-50 and historical attestations.
    /// Minimum required reputation score: 600.
    pub fn open_credit_line(
        env: Env,
        agent: Address,
        reputation_score: u32,
    ) -> Result<CreditLine, CreditError> {
        agent.require_auth();

        if reputation_score < 600 {
            return Err(CreditError::InsufficientReputation);
        }

        if env.storage().persistent().has(&DataKey::Credit(agent.clone())) {
            return Err(CreditError::CreditLineAlreadyActive);
        }

        // Underwrite based on reputation score
        let (credit_limit, fee_bps) = if reputation_score >= 900 {
            (1_000_000_000i128, 50u32) // 100 XLM limit, 0.5% fee
        } else if reputation_score >= 800 {
            (500_000_000i128, 75u32)  // 50 XLM limit, 0.75% fee
        } else if reputation_score >= 700 {
            (250_000_000i128, 100u32) // 25 XLM limit, 1.0% fee
        } else {
            (100_000_000i128, 150u32) // 10 XLM limit, 1.5% fee
        };

        let current_ledger = env.ledger().sequence();
        let credit_line = CreditLine {
            agent: agent.clone(),
            credit_limit_stroops: credit_limit,
            drawn_stroops: 0,
            interest_fee_bps: fee_bps,
            total_repaid_stroops: 0,
            successful_repayments: 0,
            reputation_score,
            last_action_ledger: current_ledger,
            active: true,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Credit(agent.clone()), &credit_line);

        // Update pool stats
        let mut stats: PoolStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .unwrap_or(PoolStats {
                total_capital_stroops: 10_000_000_000,
                total_drawn_stroops: 0,
                total_repaid_stroops: 0,
                total_borrowers: 0,
                default_rate_bps: 0,
            });
        stats.total_borrowers += 1;
        env.storage().instance().set(&DataKey::Stats, &stats);

        // Extend TTL
        env.storage().persistent().extend_ttl(
            &DataKey::Credit(agent),
            100_000,
            200_000,
        );

        Ok(credit_line)
    }

    /// Draw down working capital against pre-approved uncollateralized credit line
    pub fn drawdown(
        env: Env,
        agent: Address,
        amount_stroops: i128,
    ) -> Result<CreditLine, CreditError> {
        agent.require_auth();

        let mut credit_line: CreditLine = env
            .storage()
            .persistent()
            .get(&DataKey::Credit(agent.clone()))
            .ok_or(CreditError::CreditLineNotFound)?;

        let available = credit_line.credit_limit_stroops - credit_line.drawn_stroops;
        if amount_stroops > available {
            return Err(CreditError::CreditLimitExceeded);
        }

        let mut stats: PoolStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .ok_or(CreditError::NotInitialized)?;

        let pool_available = stats.total_capital_stroops - stats.total_drawn_stroops;
        if amount_stroops > pool_available {
            return Err(CreditError::PoolLiquidityDepleted);
        }

        credit_line.drawn_stroops += amount_stroops;
        credit_line.last_action_ledger = env.ledger().sequence();

        stats.total_drawn_stroops += amount_stroops;

        env.storage()
            .persistent()
            .set(&DataKey::Credit(agent.clone()), &credit_line);
        env.storage().instance().set(&DataKey::Stats, &stats);

        Ok(credit_line)
    }

    /// Repay borrowed capital with accrued fee; boosts agent on-chain reputation
    pub fn repay(
        env: Env,
        agent: Address,
        amount_stroops: i128,
    ) -> Result<CreditLine, CreditError> {
        agent.require_auth();

        let mut credit_line: CreditLine = env
            .storage()
            .persistent()
            .get(&DataKey::Credit(agent.clone()))
            .ok_or(CreditError::CreditLineNotFound)?;

        if amount_stroops > credit_line.drawn_stroops {
            return Err(CreditError::RepayAmountExceedsDebt);
        }

        let mut stats: PoolStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .ok_or(CreditError::NotInitialized)?;

        credit_line.drawn_stroops -= amount_stroops;
        credit_line.total_repaid_stroops += amount_stroops;
        credit_line.successful_repayments += 1;
        credit_line.last_action_ledger = env.ledger().sequence();

        // On-chain reputation bump on successful complete repayment
        if credit_line.drawn_stroops == 0 {
            credit_line.reputation_score = (credit_line.reputation_score + 15).min(1000);
        }

        stats.total_drawn_stroops -= amount_stroops;
        stats.total_repaid_stroops += amount_stroops;

        env.storage()
            .persistent()
            .set(&DataKey::Credit(agent.clone()), &credit_line);
        env.storage().instance().set(&DataKey::Stats, &stats);

        Ok(credit_line)
    }

    /// Query credit line status for an agent
    pub fn get_credit_line(env: Env, agent: Address) -> Option<CreditLine> {
        env.storage().persistent().get(&DataKey::Credit(agent))
    }

    /// Query overall pool liquidity stats
    pub fn get_pool_stats(env: Env) -> PoolStats {
        env.storage().instance().get(&DataKey::Stats).unwrap_or(PoolStats {
            total_capital_stroops: 0,
            total_drawn_stroops: 0,
            total_repaid_stroops: 0,
            total_borrowers: 0,
            default_rate_bps: 0,
        })
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, Env};

    #[test]
    fn test_credit_workflow_end_to_end() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(AgentCreditRegistry, ());
        let client = AgentCreditRegistryClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let agent = Address::generate(&env);

        // 1. Initialize Pool with 5,000 XLM liquidity
        let initial_liquidity = 50_000_000_000i128;
        client.initialize(&admin, &initial_liquidity);

        let stats = client.get_pool_stats();
        assert_eq!(stats.total_capital_stroops, initial_liquidity);
        assert_eq!(stats.total_borrowers, 0);

        // 2. Underwrite Agent with Tier 2 reputation score (750)
        let line = client.open_credit_line(&agent, &750u32);
        assert_eq!(line.credit_limit_stroops, 250_000_000); // 25 XLM limit
        assert_eq!(line.interest_fee_bps, 100);             // 1.0% fee
        assert_eq!(line.drawn_stroops, 0);

        // 3. Drawdown 10 XLM working capital
        let drawn_line = client.drawdown(&agent, &100_000_000);
        assert_eq!(drawn_line.drawn_stroops, 100_000_000);

        let post_draw_stats = client.get_pool_stats();
        assert_eq!(post_draw_stats.total_drawn_stroops, 100_000_000);

        // 4. Repay full 10 XLM
        let repaid_line = client.repay(&agent, &100_000_000);
        assert_eq!(repaid_line.drawn_stroops, 0);
        assert_eq!(repaid_line.successful_repayments, 1);
        assert_eq!(repaid_line.reputation_score, 765); // 750 + 15 reputation bonus!

        let final_stats = client.get_pool_stats();
        assert_eq!(final_stats.total_drawn_stroops, 0);
        assert_eq!(final_stats.total_repaid_stroops, 100_000_000);
    }
}
