#![no_std]
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Env,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum CreditError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidAmount = 3,
    InsufficientReputation = 4,
    CreditLineAlreadyActive = 5,
    CreditLineNotFound = 6,
    CreditLimitExceeded = 7,
    RepayAmountExceedsDebt = 8,
    PoolLiquidityDepleted = 9,
    LineDefaultedOrInactive = 10,
    NotOverdue = 11,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CreditLine {
    pub agent: Address,
    pub credit_limit_stroops: i128,
    pub drawn_stroops: i128,
    pub interest_fee_bps: u32,
    pub due_ledger: u32,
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
    pub total_fees_earned_stroops: i128,
    pub total_borrowers: u32,
    pub default_count: u32,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Token,
    Credit(Address),
    Stats,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CreditDrawdownEvent {
    pub agent: Address,
    pub amount_stroops: i128,
    pub due_ledger: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CreditRepayEvent {
    pub agent: Address,
    pub principal_stroops: i128,
    pub fee_stroops: i128,
}

#[contract]
pub struct AgentCreditRegistry;

#[contractimpl]
impl AgentCreditRegistry {
    /// Initializes the SAC-backed uncollateralized AI agent credit pool and deposits initial capital.
    pub fn initialize(
        env: Env,
        admin: Address,
        token: Address,
        initial_capital_stroops: i128,
    ) -> Result<(), CreditError> {
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(CreditError::AlreadyInitialized);
        }
        if initial_capital_stroops < 0 {
            return Err(CreditError::InvalidAmount);
        }
        admin.require_auth();

        if initial_capital_stroops > 0 {
            let token_client = token::Client::new(&env, &token);
            token_client.transfer(&admin, &env.current_contract_address(), &initial_capital_stroops);
        }

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(
            &DataKey::Stats,
            &PoolStats {
                total_capital_stroops: initial_capital_stroops,
                total_drawn_stroops: 0,
                total_repaid_stroops: 0,
                total_fees_earned_stroops: 0,
                total_borrowers: 0,
                default_count: 0,
            },
        );
        Ok(())
    }

    /// Deposits real SAC working capital into the credit pool.
    pub fn fund_pool(env: Env, lender: Address, amount_stroops: i128) -> Result<PoolStats, CreditError> {
        lender.require_auth();
        if amount_stroops <= 0 {
            return Err(CreditError::InvalidAmount);
        }
        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(CreditError::NotInitialized)?;

        token::Client::new(&env, &token_addr).transfer(
            &lender,
            &env.current_contract_address(),
            &amount_stroops,
        );

        let mut stats: PoolStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .ok_or(CreditError::NotInitialized)?;
        stats.total_capital_stroops += amount_stroops;
        env.storage().instance().set(&DataKey::Stats, &stats);
        Ok(stats)
    }

    /// Underwrites an AI agent credit line based on reputation tier (min 600).
    pub fn open_credit_line(
        env: Env,
        agent: Address,
        reputation_score: u32,
    ) -> Result<CreditLine, CreditError> {
        agent.require_auth();
        if !env.storage().instance().has(&DataKey::Token) {
            return Err(CreditError::NotInitialized);
        }
        if reputation_score < 600 {
            return Err(CreditError::InsufficientReputation);
        }
        if env.storage().persistent().has(&DataKey::Credit(agent.clone())) {
            return Err(CreditError::CreditLineAlreadyActive);
        }

        let (credit_limit, fee_bps) = if reputation_score >= 900 {
            (1_000_000_000i128, 50u32)
        } else if reputation_score >= 800 {
            (500_000_000i128, 75u32)
        } else if reputation_score >= 700 {
            (250_000_000i128, 100u32)
        } else {
            (100_000_000i128, 150u32)
        };

        let credit_line = CreditLine {
            agent: agent.clone(),
            credit_limit_stroops: credit_limit,
            drawn_stroops: 0,
            interest_fee_bps: fee_bps,
            due_ledger: 0,
            total_repaid_stroops: 0,
            successful_repayments: 0,
            reputation_score,
            last_action_ledger: env.ledger().sequence(),
            active: true,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Credit(agent.clone()), &credit_line);
        env.storage()
            .persistent()
            .extend_ttl(&DataKey::Credit(agent), 100_000, 200_000);

        let mut stats: PoolStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .ok_or(CreditError::NotInitialized)?;
        stats.total_borrowers += 1;
        env.storage().instance().set(&DataKey::Stats, &stats);

        Ok(credit_line)
    }

    /// Transfers real SAC working capital from the liquidity pool to the agent's wallet.
    pub fn drawdown(
        env: Env,
        agent: Address,
        amount_stroops: i128,
        term_ledgers: u32,
    ) -> Result<CreditLine, CreditError> {
        agent.require_auth();
        if amount_stroops <= 0 {
            return Err(CreditError::InvalidAmount);
        }

        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(CreditError::NotInitialized)?;

        let mut credit_line: CreditLine = env
            .storage()
            .persistent()
            .get(&DataKey::Credit(agent.clone()))
            .ok_or(CreditError::CreditLineNotFound)?;
        if !credit_line.active {
            return Err(CreditError::LineDefaultedOrInactive);
        }

        if amount_stroops > credit_line.credit_limit_stroops - credit_line.drawn_stroops {
            return Err(CreditError::CreditLimitExceeded);
        }

        let mut stats: PoolStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .ok_or(CreditError::NotInitialized)?;
        if amount_stroops > stats.total_capital_stroops - stats.total_drawn_stroops {
            return Err(CreditError::PoolLiquidityDepleted);
        }

        let now = env.ledger().sequence();
        credit_line.drawn_stroops += amount_stroops;
        credit_line.due_ledger = now + term_ledgers.max(100);
        credit_line.last_action_ledger = now;
        stats.total_drawn_stroops += amount_stroops;

        env.storage()
            .persistent()
            .set(&DataKey::Credit(agent.clone()), &credit_line);
        env.storage().instance().set(&DataKey::Stats, &stats);

        token::Client::new(&env, &token_addr).transfer(
            &env.current_contract_address(),
            &agent,
            &amount_stroops,
        );

        CreditDrawdownEvent {
            agent,
            amount_stroops,
            due_ledger: credit_line.due_ledger,
        }
        .publish(&env);

        Ok(credit_line)
    }

    /// Repays SAC principal plus accrued BPS fee back to the pool and boosts agent reputation.
    pub fn repay(
        env: Env,
        agent: Address,
        principal_stroops: i128,
    ) -> Result<CreditLine, CreditError> {
        agent.require_auth();
        if principal_stroops <= 0 {
            return Err(CreditError::InvalidAmount);
        }

        let token_addr: Address = env
            .storage()
            .instance()
            .get(&DataKey::Token)
            .ok_or(CreditError::NotInitialized)?;

        let mut credit_line: CreditLine = env
            .storage()
            .persistent()
            .get(&DataKey::Credit(agent.clone()))
            .ok_or(CreditError::CreditLineNotFound)?;

        if principal_stroops > credit_line.drawn_stroops {
            return Err(CreditError::RepayAmountExceedsDebt);
        }

        let fee_stroops = (principal_stroops * (credit_line.interest_fee_bps as i128)) / 10_000;
        let total_payment = principal_stroops + fee_stroops;

        token::Client::new(&env, &token_addr).transfer(
            &agent,
            &env.current_contract_address(),
            &total_payment,
        );

        let mut stats: PoolStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .ok_or(CreditError::NotInitialized)?;

        credit_line.drawn_stroops -= principal_stroops;
        credit_line.total_repaid_stroops += principal_stroops;
        credit_line.successful_repayments += 1;
        credit_line.last_action_ledger = env.ledger().sequence();
        if credit_line.drawn_stroops == 0 {
            credit_line.reputation_score = (credit_line.reputation_score + 15).min(1000);
        }

        stats.total_drawn_stroops -= principal_stroops;
        stats.total_repaid_stroops += principal_stroops;
        stats.total_capital_stroops += fee_stroops;
        stats.total_fees_earned_stroops += fee_stroops;

        env.storage()
            .persistent()
            .set(&DataKey::Credit(agent.clone()), &credit_line);
        env.storage().instance().set(&DataKey::Stats, &stats);

        CreditRepayEvent {
            agent,
            principal_stroops,
            fee_stroops,
        }
        .publish(&env);

        Ok(credit_line)
    }

    /// Marks an overdue credit line as defaulted and zeroes reputation.
    pub fn mark_default(env: Env, agent: Address) -> Result<CreditLine, CreditError> {
        let mut credit_line: CreditLine = env
            .storage()
            .persistent()
            .get(&DataKey::Credit(agent.clone()))
            .ok_or(CreditError::CreditLineNotFound)?;
        if credit_line.drawn_stroops <= 0 || env.ledger().sequence() <= credit_line.due_ledger {
            return Err(CreditError::NotOverdue);
        }

        credit_line.active = false;
        credit_line.reputation_score = 0;
        env.storage()
            .persistent()
            .set(&DataKey::Credit(agent), &credit_line);

        let mut stats: PoolStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .ok_or(CreditError::NotInitialized)?;
        stats.default_count += 1;
        env.storage().instance().set(&DataKey::Stats, &stats);

        Ok(credit_line)
    }

    pub fn get_credit_line(env: Env, agent: Address) -> Option<CreditLine> {
        env.storage().persistent().get(&DataKey::Credit(agent))
    }

    pub fn get_pool_stats(env: Env) -> PoolStats {
        env.storage()
            .instance()
            .get(&DataKey::Stats)
            .unwrap_or(PoolStats {
                total_capital_stroops: 0,
                total_drawn_stroops: 0,
                total_repaid_stroops: 0,
                total_fees_earned_stroops: 0,
                total_borrowers: 0,
                default_count: 0,
            })
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{
        testutils::{Address as _, Ledger as _},
        token::StellarAssetClient,
        Env,
    };

    #[test]
    fn test_sac_backed_credit_drawdown_repay_with_interest() {
        let env = Env::default();
        env.mock_all_auths();

        let admin = Address::generate(&env);
        let agent = Address::generate(&env);

        let sac = env.register_stellar_asset_contract_v2(admin.clone());
        let sac_admin = StellarAssetClient::new(&env, &sac.address());
        let token_client = token::Client::new(&env, &sac.address());
        sac_admin.mint(&admin, &1_000_000_000);
        sac_admin.mint(&agent, &5_000_000); // agent balance to cover interest fee

        let contract_id = env.register(AgentCreditRegistry, ());
        let client = AgentCreditRegistryClient::new(&env, &contract_id);
        client.initialize(&admin, &sac.address(), &500_000_000);
        assert_eq!(token_client.balance(&contract_id), 500_000_000);

        let line = client.open_credit_line(&agent, &750u32);
        assert_eq!(line.credit_limit_stroops, 250_000_000);
        assert_eq!(line.interest_fee_bps, 100); // 1%

        client.drawdown(&agent, &100_000_000, &500u32);
        assert_eq!(token_client.balance(&agent), 105_000_000);
        assert_eq!(token_client.balance(&contract_id), 400_000_000);

        let repaid = client.repay(&agent, &100_000_000);
        assert_eq!(repaid.drawn_stroops, 0);
        assert_eq!(repaid.reputation_score, 765);
        // 1% fee = 1_000_000 stroops transferred into pool!
        assert_eq!(token_client.balance(&contract_id), 501_000_000);
        assert_eq!(token_client.balance(&agent), 4_000_000);
        assert_eq!(client.get_pool_stats().total_fees_earned_stroops, 1_000_000);
    }

    #[test]
    fn test_overdue_default_freezes_line() {
        let env = Env::default();
        env.mock_all_auths();

        let admin = Address::generate(&env);
        let agent = Address::generate(&env);
        let sac = env.register_stellar_asset_contract_v2(admin.clone());
        StellarAssetClient::new(&env, &sac.address()).mint(&admin, &500_000_000);

        let contract_id = env.register(AgentCreditRegistry, ());
        let client = AgentCreditRegistryClient::new(&env, &contract_id);
        client.initialize(&admin, &sac.address(), &500_000_000);

        client.open_credit_line(&agent, &750u32);
        client.drawdown(&agent, &50_000_000, &100u32);

        env.ledger().set_sequence_number(200);
        let defaulted = client.mark_default(&agent);
        assert!(!defaulted.active);
        assert_eq!(defaulted.reputation_score, 0);
        assert_eq!(client.get_pool_stats().default_count, 1);
    }
}
