import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { Raydium, DEVNET_PROGRAM_ID, ClmmConfigLayout } from "@raydium-io/raydium-sdk-v2";
import Decimal from "decimal.js";
import fs from "fs";
import os from "os";

const RPC_URL = "https://api.devnet.solana.com";
const MINT_A = new PublicKey("5pTPEE31RcmUqmFJw57k17rGx6mBTvbYJUqRGZ4erMKG");
const MINT_B = new PublicKey("CAo4cwzqaEkDRrBDZW1ECu8FfCNA1VR3iKPeQLSUyu8b");

async function main() {
  const secret = JSON.parse(fs.readFileSync(`${os.homedir()}/.config/solana/id.json`, "utf8"));
  const owner = Keypair.fromSecretKey(Uint8Array.from(secret));
  const connection = new Connection(RPC_URL, "confirmed");

  const clmmProgramId = DEVNET_PROGRAM_ID.CLMM_PROGRAM_ID;
  console.log("CLMM Program ID:", clmmProgramId.toBase58());

  const configAccounts = await connection.getProgramAccounts(clmmProgramId, {
    filters: [{ dataSize: ClmmConfigLayout.span }],
  });
  console.log("Found CLMM config accounts:", configAccounts.length);
  if (configAccounts.length === 0) {
    throw new Error("No CLMM AmmConfig found on Devnet");
  }

  const decoded = ClmmConfigLayout.decode(configAccounts[0].account.data);
  const ammConfig = {
    id: configAccounts[0].pubkey,
    index: decoded.index,
    protocolFeeRate: decoded.protocolFeeRate,
    tradeFeeRate: decoded.tradeFeeRate,
    tickSpacing: decoded.tickSpacing,
    fundFeeRate: decoded.fundFeeRate,
    description: "",
    defaultRange: 0.5,
    defaultRangePoint: [],
  };

  const raydium = await Raydium.load({
    owner,
    connection,
    cluster: "devnet",
    disableFeatureCheck: true,
    disableLoadToken: true,
  });

  const mintInfoA = await raydium.token.getTokenInfo(MINT_A);
  const mintInfoB = await raydium.token.getTokenInfo(MINT_B);

  const { execute, extInfo } = await raydium.clmm.createPool({
    programId: clmmProgramId,
    mint1: { ...mintInfoA, address: MINT_A.toBase58(), programId: mintInfoA.programId ?? "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
    mint2: { ...mintInfoB, address: MINT_B.toBase58(), programId: mintInfoB.programId ?? "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
    ammConfig,
    initialPrice: new Decimal(1),
    txVersion: "V0",
  });

  const { txId } = await execute({ sendAndConfirm: true });
  console.log("CLMM Pool created!");
  console.log("Pool ID:", extInfo.id.toString());
  console.log("CLMM Program ID:", clmmProgramId.toBase58());
  console.log("TX:", `https://explorer.solana.com/tx/${txId}?cluster=devnet`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
