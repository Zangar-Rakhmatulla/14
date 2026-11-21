import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { Raydium } from "@raydium-io/raydium-sdk-v2";
import BN from "bn.js";
import fs from "fs";
import os from "os";

const RPC_URL = "https://api.devnet.solana.com";
const POOL_ID = new PublicKey("5mcb6eD2QUQF6R64EVgHMgKCLbcAGs5xWT6my5G4ft1X");
const AMM_CONFIG = new PublicKey("CD4aJtX11cqTCAc83nxSPkkh5JW2yjD6uwHeovjqQ1qu");
const MINT_0 = new PublicKey("5pTPEE31RcmUqmFJw57k17rGx6mBTvbYJUqRGZ4erMKG");
const MINT_1 = new PublicKey("CAo4cwzqaEkDRrBDZW1ECu8FfCNA1VR3iKPeQLSUyu8b");
const VAULT_0 = new PublicKey("BuEW6nuF7tuzzzurDS4btK6XQ4kxdWmr4B5GBt8WjCbQ");
const VAULT_1 = new PublicKey("ER9dTDVKzXJc264ExnU2WSgyWbBC6Ywx71ozbacKTfCB");
const OBSERVATION_ID = new PublicKey("5xStLbyspr8SCKRKAARRF19MeRFzTh5BjvXwVMHAKaAJ");

async function main() {
  const secret = JSON.parse(fs.readFileSync(`${os.homedir()}/.config/solana/id.json`, "utf8"));
  const owner = Keypair.fromSecretKey(Uint8Array.from(secret));
  const connection = new Connection(RPC_URL, "confirmed");

  const raydium = await Raydium.load({
    owner,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: false,
  });

  const poolAcc = await connection.getAccountInfo(POOL_ID);
  if (!poolAcc) throw new Error("Pool account not found");

  const tickSpacing = 60;
  const tickLower = -6000;
  const tickUpper = 6000;

  const poolInfo: any = {
    id: POOL_ID.toBase58(),
    programId: poolAcc.owner.toBase58(),
    mintA: {
      address: MINT_0.toBase58(),
      decimals: 6,
      programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    },
    mintB: {
      address: MINT_1.toBase58(),
      decimals: 6,
      programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    },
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
    programId: poolAcc.owner.toBase58(),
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

  const { execute } = await raydium.clmm.openPositionFromBase({
    poolInfo,
    poolKeys,
    tickLower,
    tickUpper,
    base: "MintA",
    baseAmount: new BN("100000"),
    otherAmountMax: new BN("5000000"),
    ownerInfo: { useSOLBalance: true },
    txVersion: "V0",
  });

  const { txId } = await execute({ sendAndConfirm: true });
  console.log("Liquidity added successfully!");
  console.log("TX:", `https://explorer.solana.com/tx/${txId}?cluster=devnet`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
