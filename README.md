# Liquidity Vault (Solana CLMM + 14-Week Capstone)

Solana Devnet желісіндегі **Liquidity Vault** жобасы: ортақ PDA хранилище, Raydium CLMM пулымен CPI өзара әрекеттесу және пайдаланушы/әкімші бөлімдері бар веб-интерфейс.

## Негізгі деректер (Solana Devnet)
- **Репозиторий:** https://github.com/Zangar-Rakhmatulla/14
- **Бағдарлама (\liquidity_vault\):** \AUov6zyDFS4R86PtEMxeikWXfXAc5j6pHxXtZcPkjBRv- **Raydium CLMM Program:** \DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH- **Расталған CPI Swap транзакциясы:** \3edZGs9GEeV8m7VWR7RKo7WN1CvscKZPhMmoyhRbBAEYQhUs7y9FZpqafHbD4jN7FeYRUPHzjFH5ebxPEx6mTj9f  - Explorer: https://explorer.solana.com/tx/3edZGs9GEeV8m7VWR7RKo7WN1CvscKZPhMmoyhRbBAEYQhUs7y9FZpqafHbD4jN7FeYRUPHzjFH5ebxPEx6mTj9f?cluster=devnet

## Аккаунттар схемасы
- **Vault PDA (\ault\):** пул/токен байланысы және \invoke_signed\ арқылы қол қою құқығы.
- **Vault Token PDA (\ault_token\):** негізгі токендер сақталатын хранилище аккаунты.
- **Vault Mint1 ATA:** своп нәтижесінде алынатын екінші токен аккаунты.
- **Raydium CLMM аккаунттары:** пул, ваульттар және \TickArray\ аккаунттары.

## Іске қосу
\\ash
# Веб-интерфейс
cd app/solana-app
npm run dev
\
## Қауіпсіздік және ескертпелер
- Репозиторийде жеке кілттер (\id.json\) және seed-фразалар жоқ; барлық жұмыс тек Devnet-те жүргізіледі.
- Raydium SDK v2 \openPositionFromBase\ ішкі NFT mint keypair-ін сыртқа шығармайтындықтан CPI кезінде \signer privilege escalated\ шектеуі тіркелген, ал қолданылған пулда қосымша \ewardInfos\ марапат токендері орнатылмаған.
