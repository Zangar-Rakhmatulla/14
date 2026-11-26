pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("AUov6zyDFS4R86PtEMxeikWXfXAc5j6pHxXtZcPkjBRv");

#[program]
pub mod liquidity_vault {
    use super::*;

    pub fn initialize_vault(ctx: Context<InitializeVault>) -> Result<()> {
        crate::instructions::initialize_vault::handle_initialize_vault(ctx)
    }

    pub fn open_position(ctx: Context<OpenPosition>) -> Result<()> {
        crate::instructions::open_position::handle_open_position(ctx)
    }

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        crate::instructions::deposit::handle_deposit(ctx, amount)
    }

    pub fn withdraw(ctx: Context<Withdraw>, shares_to_burn: u64) -> Result<()> {
        crate::instructions::withdraw::handle_withdraw(ctx, shares_to_burn)
    }

    pub fn swap<'info>(
        ctx: Context<'info, Swap<'info>>,
        amount_in: u64,
        min_amount_out: u64,
        swap_ix_data: Vec<u8>,
    ) -> Result<()> {
        crate::instructions::swap::handle_swap(ctx, amount_in, min_amount_out, swap_ix_data)
    }

    pub fn clmm_open_position<'info>(
        ctx: Context<'info, ClmmOpenPosition<'info>>,
        tick_lower_index: i32,
        tick_upper_index: i32,
        amount_0_max: u64,
        amount_1_max: u64,
        open_pos_ix_data: Vec<u8>,
    ) -> Result<()> {
        crate::instructions::clmm_open_position::handle_clmm_open_position(
            ctx,
            tick_lower_index,
            tick_upper_index,
            amount_0_max,
            amount_1_max,
            open_pos_ix_data,
        )
    }

    pub fn collect_fees<'info>(
        ctx: Context<'info, CollectFees<'info>>,
        collect_ix_data: Vec<u8>,
    ) -> Result<()> {
        crate::instructions::collect_fees::handle_collect_fees(ctx, collect_ix_data)
    }

    pub fn close_position<'info>(
        ctx: Context<'info, ClosePosition<'info>>,
        min_amount_0: u64,
        min_amount_1: u64,
        close_pos_ix_data: Vec<u8>,
    ) -> Result<()> {
        crate::instructions::close_position::handle_close_position(
            ctx,
            min_amount_0,
            min_amount_1,
            close_pos_ix_data,
        )
    }
}
