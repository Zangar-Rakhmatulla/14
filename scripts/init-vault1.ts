import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import fs from "fs";
import os from "os";

const RPC_URL = "https://api.devnet.solana.com";
const USER_PROGRAM_ID = new PublicKey("AUov6zyDFS4R86PtEMxeikWXfXAc5j6pHxXtZcPkjBRv");
const TOKEN_PROGRAM_ID = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const MINT_1 = new PublicKey("CAo4cwzqaEkDRrBDZW1ECu8FfCNA1VR3iKPeQLSUyu8b");

// IDL-ден алынған initialize_vault discriminator: [48, 191, 163, 44, 71, 129, 63, 164]
const INIT_VAULT_DISCRIMINATOR = Buffer.from([48, 191, 163, 44, 71, 129, 63, 164]);

async function main() {
  const secret = JSON.parse(fs.readFileSync(`${os.homedir()}/.config/solana/id.json`, "utf8"));
  const admin = Keypair.fromSecretKey(Uint8Array.from(secret));
  const connection = new Connection(RPC_URL, "confirmed");

  const [vault1Pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), MINT_1.toBuffer()],
    USER_PROGRAM_ID
  );
  const [shareMint1Pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("share_mint"), vault1Pda.toBuffer()],
    USER_PROGRAM_ID
  );
  const [vaultToken1Pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault_token"), vault1Pda.toBuffer()],
    USER_PROGRAM_ID
  );

  const ix = new TransactionInstruction({
    programId: USER_PROGRAM_ID,
    keys: [
      { pubkey: admin.publicKey, isSigner: true, isWritable: true },
      { pubkey: MINT_1, isSigner: false, isWritable: false },
      { pubkey: vault1Pda, isSigner: false, isWritable: true },
      { pubkey: shareMint1Pda, isSigner: false, isWritable: true },
      { pubkey: vaultToken1Pda, isSigner: false, isWritable: true },
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: INIT_VAULT_DISCRIMINATOR,
  });

  const tx = new Transaction().add(ix);
  const sig = await sendAndConfirmTransaction(connection, tx, [admin], {
    commitment: "confirmed",
  });

  console.log("Vault1 initialized!");
  console.log("TX:", `https://explorer.solana.com/tx/${sig}?cluster=devnet`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
