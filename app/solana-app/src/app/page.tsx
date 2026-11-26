"use client";

import React, { useState } from "react";

const PROGRAM_ID = "AUov6zyDFS4R86PtEMxeikWXfXAc5j6pHxXtZcPkjBRv";
const SAMPLE_TX =
  "3edZGs9GEeV8m7VWR7RKo7WN1CvscKZPhMmoyhRbBAEYQhUs7y9FZpqafHbD4jN7FeYRUPHzjFH5ebxPEx6mTj9f";

export default function Page() {
  const [wallet, setWallet] = useState<string>("");
  const [amount, setAmount] = useState<string>("100");
  const [tab, setTab] = useState<"user" | "admin">("user");
  const [status, setStatus] = useState<string>("Devnet режимі дайын.");
  const [txHash, setTxHash] = useState<string>(SAMPLE_TX);

  const connectWallet = async () => {
    const w = window as unknown as {
      solana?: { connect: () => Promise<{ publicKey: { toBase58: () => string } }> };
      solflare?: { connect: () => Promise<{ publicKey?: { toBase58: () => string } }> };
    };

    try {
      if (w.solana?.connect) {
        const res = await w.solana.connect();
        setWallet(res.publicKey.toBase58());
        setStatus("Phantom / Solana әмияны қосылды (Devnet).");
        return;
      }
      if (w.solflare?.connect) {
        const res = await w.solflare.connect();
        if (res.publicKey) {
          setWallet(res.publicKey.toBase58());
          setStatus("Solflare әмияны қосылды (Devnet).");
          return;
        }
      }
      setStatus("Әмиян кеңейтімі табылмады — Devnet адресін қолмен көруге болады.");
    } catch {
      setStatus("Әмиянға қосылу тоқтатылды.");
    }
  };

  const runAction = (actionName: string) => {
    setStatus(`${actionName} (${amount}) — интерфейс әрекеті тіркелді.`);
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-xl font-bold">Liquidity Vault</h1>
            <p className="text-xs text-zinc-400 break-all">Program ID: {PROGRAM_ID}</p>
          </div>
          <button
            onClick={connectWallet}
            className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-sm font-medium"
          >
            {wallet ? `${wallet.slice(0, 4)}...${wallet.slice(-4)}` : "Әмиян қосу"}
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setTab("user")}
            className={`px-4 py-2 rounded text-sm ${
              tab === "user" ? "bg-indigo-600" : "bg-zinc-800 text-zinc-300"
            }`}
          >
            Пайдаланушы
          </button>
          <button
            onClick={() => setTab("admin")}
            className={`px-4 py-2 rounded text-sm ${
              tab === "admin" ? "bg-indigo-600" : "bg-zinc-800 text-zinc-300"
            }`}
          >
            Әкімші (Admin)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded bg-zinc-900 border border-zinc-800">
            <div className="text-xs text-zinc-400">Әмиян</div>
            <div className="text-sm font-semibold mt-1 truncate">
              {wallet || "Қосылмаған"}
            </div>
          </div>
          <div className="p-4 rounded bg-zinc-900 border border-zinc-800">
            <div className="text-xs text-zinc-400">Vault Token0</div>
            <div className="text-sm font-semibold mt-1">4980000</div>
          </div>
          <div className="p-4 rounded bg-zinc-900 border border-zinc-800">
            <div className="text-xs text-zinc-400">Vault Mint1 ATA</div>
            <div className="text-sm font-semibold mt-1">18968</div>
          </div>
        </div>

        {tab === "user" ? (
          <div className="p-5 rounded bg-zinc-900 border border-zinc-800 space-y-4">
            <h2 className="font-semibold">Внести / Вывести</h2>
            <div className="flex flex-wrap gap-3">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="px-3 py-2 rounded bg-zinc-950 border border-zinc-700 w-36 text-sm"
              />
              <button
                onClick={() => runAction("Внести")}
                className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-500 text-sm"
              >
                Внести
              </button>
              <button
                onClick={() => runAction("Вывести")}
                className="px-4 py-2 rounded bg-amber-600 hover:bg-amber-500 text-sm"
              >
                Вывести
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded bg-zinc-900 border border-zinc-800 space-y-4">
            <h2 className="font-semibold">Әкімші әрекеттері</h2>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => {
                  setTxHash(SAMPLE_TX);
                  runAction("Swap");
                }}
                className="px-4 py-2 rounded bg-purple-600 hover:bg-purple-500 text-sm"
              >
                Swap
              </button>
              <button
                onClick={() => runAction("Позиция ашу")}
                className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-sm"
              >
                Позиция ашу
              </button>
              <button
                onClick={() => runAction("Комиссия жинау")}
                className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-sm"
              >
                Комиссия жинау
              </button>
              <button
                onClick={() => runAction("Позиция жабу")}
                className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-sm"
              >
                Позиция жабу
              </button>
            </div>
          </div>
        )}

        <div className="p-4 rounded bg-zinc-900 border border-zinc-800 space-y-2 text-sm">
          <div>{status}</div>
          <a
            href={`https://explorer.solana.com/tx/${txHash}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-sky-400 underline break-all block"
          >
            Explorer (Devnet): {txHash}
          </a>
        </div>
      </div>
    </main>
  );
}