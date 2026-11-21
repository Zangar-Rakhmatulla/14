import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { Raydium } from "@raydium-io/raydium-sdk-v2";
import {
  getAccount,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
} from "@solana/spl-token";
import BN from "bn.js";
import fs from "fs";
import os from "os";

const RPC_URL = "https://api.devnet.solana.com";
const USER_PROGRAM_ID = new PublicKey("AUov6zyDFS4R86PtEMxeikWXfXAc5j6pHxXtZcPkjBRv");
const CLMM_PROGRAM_ID = new PublicKey("DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH");
const TOKEN_PROGRAM_ID = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");

const POOL_ID = new PublicKey("5mcb6eD2QUQF6R64EVgHMgKCLbcAGs5xWT6my5G4ft1X");
const AMM_CONFIG = new PublicKey("CD4aJtX11cqTCAc83nxSPkkh5JW2yjD6uwHeovjqQ1qu");
const MINT_0 = new PublicKey("5pTPEE31RcmUqmFJw57k17rGx6mBTvbYJUqRGZ4erMKG");
const MINT_1 = new PublicKey("CAo4cwzqaEkDRrBDZW1ECu8FfCNA1VR3iKPeQLSUyu8b");
const VAULT_0 = new PublicKey("BuEW6nuF7tuzzzurDS4btK6XQ4kxdWmr4B5GBt8WjCbQ");
const VAULT_1 = new PublicKey("ER9dTDVKzXJc264ExnU2WSgyWbBC6Ywx71ozbacKTfCB");
const OBSERVATION_ID = new PublicKey("5xStLbyspr8SCKRKAARRF19MeRFzTh5BjvXwVMHAKaAJ");

const SWAP_DISCRIMINATOR = Buffer.from([248, 198, 158, 145, 225, 117, 135, 200]);

function encodeU64(val: BN): Buffer {
  return val.toArrayLike(Buffer, "le", 8);
}

function encodeBytes(buf: Buffer): Buffer {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(buf.length, 0);
  return Buffer.concat([lenBuf, buf]);
}

function getTickArrayPda(programId: PublicKey, poolId: PublicKey, startIndex: number): PublicKey {
  const buf = Buffer.alloc(4);
  buf.writeInt32BE(startIndex, 0);
  const [pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("tick_array"), poolId.toBuffer(), buf],
    programId
  );
  return pda;
}

async function main() {
  const secret = JSON.parse(fs.readFileSync(`${os.homedir()}/.config/solana/id.json`, "utf8"));
  const admin = Keypair.fromSecretKey(Uint8Array.from(secret));
  const connection = new Connection(RPC_URL, "confirmed");

  const [vault0Pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), MINT_0.toBuffer()],
    USER_PROGRAM_ID
  );
  const [vaultToken0Pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault_token"), vault0Pda.toBuffer()],
    USER_PROGRAM_ID
  );
  const vault0Mint1Ata = getAssociatedTokenAddressSync(MINT_1, vault0Pda, true);

  const adminMint0Ata = getAssociatedTokenAddressSync(MINT_0, admin.publicKey);
  const adminMint1Ata = getAssociatedTokenAddressSync(MINT_1, admin.publicKey);

  const vt0Acc = await getAccount(connection, vaultToken0Pda);
  console.log("VaultToken0 balance before:", vt0Acc.amount.toString());

  const amountIn = new BN("10000");
  const minAmountOut = new BN("0");
  const tickSpacing = 60;
  const tickArraySpan = tickSpacing * 60; // 3600

  const expectedStart = -7200;
  const candidateStarts = [
    expectedStart,
    expectedStart + tickArraySpan, // -3600
    expectedStart - tickArraySpan, // -10800
    3600,
  ];

  const tickArrayAccounts: PublicKey[] = [];
  for (const st of candidateStarts) {
    const taPda = getTickArrayPda(CLMM_PROGRAM_ID, POOL_ID, st);
    const info = await connection.getAccountInfo(taPda);
    console.log(`TickArray start=${st} -> ${taPda.toBase58()} (exists=${Boolean(info)})`);
    if (info && !tickArrayAccounts.some((p) => p.equals(taPda))) {
      tickArrayAccounts.push(taPda);
    }
  }

  const raydium = await Raydium.load({
    owner: admin,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: false,
  });

  const poolInfo: any = {
    id: POOL_ID.toBase58(),
    programId: CLMM_PROGRAM_ID.toBase58(),
    mintA: { address: MINT_0.toBase58(), decimals: 6, programId: TOKEN_PROGRAM_ID.toBase58() },
    mintB: { address: MINT_1.toBase58(), decimals: 6, programId: TOKEN_PROGRAM_ID.toBase58() },
    rewardDefaultInfos: [],
    rewardDefaultPoolInfos: "Clmm",
    config: {
      id: AMM_CONFIG.toBase58(),
      index: 1,
      protocolFeeRate: 120000,
      tradeFeeRate: 2500,
      tickSpacing,
      fundFeeRate: 40000,
      defaultRange: 0.5,
      defaultRangePoint: [],
    },
    price: 1,
    mintAmountA: 0,
    mintAmountB: 0,
    feeRate: 0.0025,
    openTime: "0",
    tvl: 0,
    day: { volume: 0, volumeFee: 0, apr: 0, apy: 0, priceMin: 0, priceMax: 0 },
    week: { volume: 0, volumeFee: 0, apr: 0, apy: 0, priceMin: 0, priceMax: 0 },
    month: { volume: 0, volumeFee: 0, apr: 0, apy: 0, priceMin: 0, priceMax: 0 },
    pooltype: [],
    farmUpcomingCount: 0,
    farmOngoingCount: 0,
    farmFinishedCount: 0,
  };

  const poolKeys: any = {
    id: POOL_ID.toBase58(),
    programId: CLMM_PROGRAM_ID.toBase58(),
    mintA: poolInfo.mintA,
    mintB: poolInfo.mintB,
    config: poolInfo.config,
    vault: {
      A: VAULT_0.toBase58(),
      B: VAULT_1.toBase58(),
    },
    observationId: OBSERVATION_ID.toBase58(),
    exBitmapAccount: PublicKey.default.toBase58(),
  };

  const { transaction } = await raydium.clmm.swap({
    poolInfo,
    poolKeys,
    inputMint: MINT_0.toBase58(),
    amountIn,
    amountOutMin: minAmountOut,
    observationId: OBSERVATION_ID,
    ownerInfo: { useSOLBalance: false },
    remainingAccounts: tickArrayAccounts,
    txVersion: "V0",
  });

  const clmmIx = transaction.instructions.find((ix) => ix.programId.equals(CLMM_PROGRAM_ID));
  if (!clmmIx) {
    throw new Error("Could not extract Raydium CLMM swap instruction");
  }

  const mappedRemainingKeys = clmmIx.keys.map((k) => {
    let pubkey = k.pubkey;
    if (pubkey.equals(admin.publicKey)) {
      pubkey = vault0Pda;
    } else if (pubkey.equals(adminMint0Ata)) {
      pubkey = vaultToken0Pda;
    } else if (pubkey.equals(adminMint1Ata)) {
      pubkey = vault0Mint1Ata;
    }

    return {
      pubkey,
      isSigner: false,
      isWritable: k.isWritable,
    };
  });

  // Бірінші TickArray ретінде -7200 аккаунтын басына немесе соңына қосу
  for (const ta of tickArrayAccounts) {
    if (!mappedRemainingKeys.some((k) => k.pubkey.equals(ta))) {
      mappedRemainingKeys.push({
        pubkey: ta,
        isSigner: false,
        isWritable: true,
      });
    }
  }

  const swapIxData = Buffer.from(clmmIx.data);
  const ixData = Buffer.concat([
    SWAP_DISCRIMINATOR,
    encodeU64(amountIn),
    encodeU64(minAmountOut),
    encodeBytes(swapIxData),
  ]);

  const keys = [
    { pubkey: admin.publicKey, isSigner: true, isWritable: true },
    { pubkey: vault0Pda, isSigner: false, isWritable: true },
    { pubkey: vaultToken0Pda, isSigner: false, isWritable: true },
    { pubkey: vault0Mint1Ata, isSigner: false, isWritable: true },
    { pubkey: CLMM_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    ...mappedRemainingKeys,
  ];

  const createAtaIx = createAssociatedTokenAccountIdempotentInstruction(
    admin.publicKey,
    vault0Mint1Ata,
    vault0Pda,
    MINT_1
  );

  const cpiSwapIx = new TransactionInstruction({
    programId: USER_PROGRAM_ID,
    keys,
    data: ixData,
  });

  const tx = new Transaction().add(createAtaIx, cpiSwapIx);
  const sig = await sendAndConfirmTransaction(connection, tx, [admin], {
    commitment: "confirmed",
  });

  console.log("CPI Swap succeeded!");
  console.log("TX:", `https://explorer.solana.com/tx/${sig}?cluster=devnet`);

  const vt0After = await getAccount(connection, vaultToken0Pda);
  const vt1After = await getAccount(connection, vault0Mint1Ata);
  console.log("VaultToken0 balance after:", vt0After.amount.toString());
  console.log("Vault0 Mint1 ATA balance after:", vt1After.amount.toString());
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
