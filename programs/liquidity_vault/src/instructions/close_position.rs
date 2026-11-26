use anchor_lang::prelude::*;
use anchor_lang::solana_program::{
    instruction::{AccountMeta, Instruction},
    program::invoke_signed,
};
use anchor_spl::token::{Token, TokenAccount};

use crate::{constants::*, error::ErrorCode, state::*};

#[derive(Accounts)]
pub struct ClosePosition<'info> {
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

pub fn handle_close_position<'info>(
    ctx: Context<'info, ClosePosition<'info>>,
    min_amount_0: u64,
    min_amount_1: u64,
    close_pos_ix_data: Vec<u8>,
) -> Result<()> {
    require!(!close_pos_ix_data.is_empty(), ErrorCode::ZeroAmount);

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
        data: close_pos_ix_data,
    };

    invoke_signed(&ix, &account_infos, signer_seeds)?;

    ctx.accounts.vault_token_0.reload()?;
    ctx.accounts.vault_token_1.reload()?;

    let received_0 = ctx.accounts.vault_token_0.amount.saturating_sub(before_0);
    let received_1 = ctx.accounts.vault_token_1.amount.saturating_sub(before_1);

    require!(received_0 >= min_amount_0, ErrorCode::SlippageExceeded);
    require!(received_1 >= min_amount_1, ErrorCode::SlippageExceeded);

    if ctx.accounts.vault_token_0.mint == ctx.accounts.vault.token_mint {
        ctx.accounts.vault.total_deposited = ctx
            .accounts
            .vault
            .total_deposited
            .checked_add(received_0)
            .ok_or(ErrorCode::MathOverflow)?;
    } else if ctx.accounts.vault_token_1.mint == ctx.accounts.vault.token_mint {
        ctx.accounts.vault.total_deposited = ctx
            .accounts
            .vault
            .total_deposited
            .checked_add(received_1)
            .ok_or(ErrorCode::MathOverflow)?;
    }

    Ok(())
}
