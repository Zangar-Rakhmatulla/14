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
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
} from "@solana/spl-token";
import BN from "bn.js";
import crypto from "crypto";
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

function anchorDisc(ixName: string): Buffer {
  return crypto.createHash("sha256").update(`global:${ixName}`).digest().subarray(0, 8);
}

function encodeI32(val: number): Buffer {
  const b = Buffer.alloc(4);
  b.writeInt32LE(val, 0);
  return b;
}

function encodeU64(val: BN): Buffer {
  return val.toArrayLike(Buffer, "le", 8);
}

function encodeBytes(buf: Buffer): Buffer {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(buf.length, 0);
  return Buffer.concat([lenBuf, buf]);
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

  const raydium = await Raydium.load({
    owner: admin,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: true,
  });

  const tickSpacing = 60;
  const tickLower = -6000;
  const tickUpper = 6000;
  const amount0Max = new BN("100000");
  const amount1Max = new BN("5000000");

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
    vault: { A: VAULT_0.toBase58(), B: VAULT_1.toBase58() },
    observationId: OBSERVATION_ID.toBase58(),
    exBitmapAccount: PublicKey.default.toBase58(),
  };

  const { transaction, extInfo } = await raydium.clmm.openPositionFromBase({
    poolInfo,
    poolKeys,
    tickLower,
    tickUpper,
    base: "MintA",
    baseAmount: amount0Max,
    otherAmountMax: amount1Max,
    ownerInfo: { useSOLBalance: false },
    txVersion: "V0",
  });

  const clmmIx = transaction.instructions.find((ix) => ix.programId.equals(CLMM_PROGRAM_ID));
  if (!clmmIx) {
    throw new Error("Could not extract Raydium CLMM open position instruction");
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

  const ixData = Buffer.concat([
    anchorDisc("clmm_open_position"),
    encodeI32(tickLower),
    encodeI32(tickUpper),
    encodeU64(amount0Max),
    encodeU64(amount1Max),
    encodeBytes(Buffer.from(clmmIx.data)),
  ]);

  const createAta1Ix = createAssociatedTokenAccountIdempotentInstruction(
    admin.publicKey,
    vault0Mint1Ata,
    vault0Pda,
    MINT_1
  );

  const cpiIx = new TransactionInstruction({
    programId: USER_PROGRAM_ID,
    keys: [
      { pubkey: admin.publicKey, isSigner: true, isWritable: true },
      { pubkey: vault0Pda, isSigner: false, isWritable: true },
      { pubkey: vaultToken0Pda, isSigner: false, isWritable: true },
      { pubkey: vault0Mint1Ata, isSigner: false, isWritable: true },
      { pubkey: CLMM_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      ...mappedRemainingKeys,
    ],
    data: ixData,
  });

  const tx = new Transaction().add(createAta1Ix, cpiIx);
  const sig = await sendAndConfirmTransaction(connection, tx, [admin], {
    commitment: "confirmed",
  });

  console.log("CLMM Position Opened!");
  console.log("extInfo:", extInfo); console.log("tx signers:", transaction.signers);
  console.log("TX:", `https://explorer.solana.com/tx/${sig}?cluster=devnet`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
