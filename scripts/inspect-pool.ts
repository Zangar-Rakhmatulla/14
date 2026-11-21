import { Connection, PublicKey } from "@solana/web3.js";

const RPC_URL = "https://api.devnet.solana.com";
const POOL_ID = new PublicKey("5mcb6eD2QUQF6R64EVgHMgKCLbcAGs5xWT6my5G4ft1X");

async function main() {
  const connection = new Connection(RPC_URL, "confirmed");
  const poolAcc = await connection.getAccountInfo(POOL_ID);
  if (!poolAcc) throw new Error("Pool not found");

  console.log("Pool:", POOL_ID.toBase58());
  console.log("Owner:", poolAcc.owner.toBase58());
  console.log("Data length:", poolAcc.data.length);

  const buf = poolAcc.data;
  const pubkeys: string[] = [];
  for (let offset = 8; offset <= buf.length - 32; offset += 32) {
    const pk = new PublicKey(buf.subarray(offset, offset + 32));
    if (!pk.equals(PublicKey.default)) {
      pubkeys.push(`offset ${offset}: ${pk.toBase58()}`);
    }
  }
  console.log("Non-zero pubkeys in pool data:");
  for (const item of pubkeys) {
    console.log(" ", item);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
