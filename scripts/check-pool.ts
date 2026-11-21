import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { Raydium } from "@raydium-io/raydium-sdk-v2";
import fs from "fs";
import os from "os";

const RPC_URL = "https://api.devnet.solana.com";
const POOL_ID = new PublicKey("5mcb6eD2QUQF6R64EVgHMgKCLbcAGs5xWT6my5G4ft1X");

async function main() {
  const secret = JSON.parse(fs.readFileSync(`${os.homedir()}/.config/solana/id.json`, "utf8"));
  const owner = Keypair.fromSecretKey(Uint8Array.from(secret));
  const connection = new Connection(RPC_URL, "confirmed");

  const raydium = await Raydium.load({
    owner,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: true,
  });

  const info = await raydium.clmm.getRpcClmmPoolInfo(POOL_ID);
  console.log("RPC CLMM Pool Info:", info);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
