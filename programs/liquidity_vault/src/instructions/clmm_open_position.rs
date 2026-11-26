use anchor_lang::prelude::*;
use anchor_lang::solana_program::{
    instruction::{AccountMeta, Instruction},
    program::invoke_signed,
};
use anchor_spl::token::{Token, TokenAccount};

use crate::{constants::*, error::ErrorCode, state::*};

#[derive(Accounts)]
pub struct ClmmOpenPosition<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        mut,
        has_one = admin @ ErrorCode::Unauthorized,
        seeds = [VAULT_SEED, vault.token_mint.as_ref()],
        bump = vault.bump
    )]
    pub vault: Account<'info, Vault>,

    #[account(
        mut,
        token::authority = vault
    )]
    pub vault_token_0: Account<'info, TokenAccount>,

    #[account(
        mut,
        token::authority = vault
    )]
    pub vault_token_1: Account<'info, TokenAccount>,

    /// CHECK: Raydium CLMM Program ID
    pub clmm_program: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
}

pub fn handle_clmm_open_position<'info>(
    ctx: Context<'info, ClmmOpenPosition<'info>>,
    _tick_lower_index: i32,
    _tick_upper_index: i32,
    amount_0_max: u64,
    amount_1_max: u64,
    open_pos_ix_data: Vec<u8>,
) -> Result<()> {
    require!(amount_0_max > 0 || amount_1_max > 0, ErrorCode::ZeroAmount);
    require!(!open_pos_ix_data.is_empty(), ErrorCode::ZeroAmount);

    let before_0 = ctx.accounts.vault_token_0.amount;
    let before_1 = ctx.accounts.vault_token_1.amount;

    let token_mint = ctx.accounts.vault.token_mint;
    let bump = ctx.accounts.vault.bump;
    let vault_seeds: &[&[u8]] = &[VAULT_SEED, token_mint.as_ref(), &[bump]];
    let signer_seeds: &[&[&[u8]]] = &[vault_seeds];

    let mut account_metas = Vec::with_capacity(ctx.remaining_accounts.len());
    let mut account_infos = Vec::with_capacity(ctx.remaining_accounts.len() + 1);

    for acc in ctx.remaining_accounts.iter() {
        let is_signer = acc.key() == ctx.accounts.vault.key();
        account_metas.push(if acc.is_writable {
            AccountMeta::new(*acc.key, is_signer)
        } else {
            AccountMeta::new_readonly(*acc.key, is_signer)
        });
        account_infos.push(acc.to_account_info());
    }
    account_infos.push(ctx.accounts.vault.to_account_info());

    let ix = Instruction {
        program_id: ctx.accounts.clmm_program.key(),
        accounts: account_metas,
        data: open_pos_ix_data,
    };

    invoke_signed(&ix, &account_infos, signer_seeds)?;

    ctx.accounts.vault_token_0.reload()?;
    ctx.accounts.vault_token_1.reload()?;

    let spent_0 = before_0.saturating_sub(ctx.accounts.vault_token_0.amount);
    let spent_1 = before_1.saturating_sub(ctx.accounts.vault_token_1.amount);
    require!(spent_0 <= amount_0_max, ErrorCode::SlippageExceeded);
    require!(spent_1 <= amount_1_max, ErrorCode::SlippageExceeded);

    if ctx.accounts.vault_token_0.mint == ctx.accounts.vault.token_mint {
        ctx.accounts.vault.total_deposited = ctx
            .accounts
            .vault
            .total_deposited
            .saturating_sub(spent_0);
    } else if ctx.accounts.vault_token_1.mint == ctx.accounts.vault.token_mint {
        ctx.accounts.vault.total_deposited = ctx
            .accounts
            .vault
            .total_deposited
            .saturating_sub(spent_1);
    }

    Ok(())
}
