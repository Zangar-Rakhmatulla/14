import { Connection, PublicKey } from "@solana/web3.js";
import { getAccount, getMint } from "@solana/spl-token";

const RPC_URL = "https://api.devnet.solana.com";
const POOL_ID = new PublicKey("5mcb6eD2QUQF6R64EVgHMgKCLbcAGs5xWT6my5G4ft1X");

async function main() {
  const connection = new Connection(RPC_URL, "confirmed");
  const poolAcc = await connection.getAccountInfo(POOL_ID);
  if (!poolAcc) throw new Error("Pool not found");
  const data = poolAcc.data;

  const fields: [string, number][] = [
    ["ammConfig", 9],
    ["poolCreator/owner", 41],
    ["tokenMint0", 73],
    ["tokenMint1", 105],
    ["tokenVault0", 137],
    ["tokenVault1", 169],
    ["observationId", 201],
  ];

  for (const [name, offset] of fields) {
    const pk = new PublicKey(data.subarray(offset, offset + 32));
    console.log(`${name.padEnd(18)} (offset ${offset}): ${pk.toBase58()}`);

    try {
      const mint = await getMint(connection, pk);
      console.log(`   -> SPL Mint (decimals: ${mint.decimals}, supply: ${mint.supply.toString()})`);
      continue;
    } catch {}

    try {
      const acc = await getAccount(connection, pk);
      console.log(`   -> Token Vault (mint: ${acc.mint.toBase58()}, owner: ${acc.owner.toBase58()}, amount: ${acc.amount.toString()})`);
      continue;
    } catch {}

    const info = await connection.getAccountInfo(pk);
    console.log(`   -> Account (owner: ${info?.owner.toBase58()}, len: ${info?.data.length ?? 0})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
