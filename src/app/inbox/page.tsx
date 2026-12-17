"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { api, usePoll } from "@/components/api";
import type { InboxData } from "@/components/demo";
import { Button, Card, ckb, CopyButton, Countdown, Loading, NodeOffline, Notice, PageHead, StatusPill, programmeName } from "@/components/ui";
import { findKey, keysFor, makeKeys, saveKeys, type StoredKey } from "@/lib/client/keys";

const categories = [
  ["made_up_bug", "Made-up bug"],
  ["copied_report", "Copied report"],
  ["no_evidence", "No evidence"],
  ["spam", "Spam"],
] as const;

type Pending = InboxData["pending"][number];
const field = "min-h-11 w-full rounded-[3px] border border-line-strong bg-surface px-3 font-mono";

export default function Inbox() {
  const { data, error, reload } = usePoll<InboxData>("/api/inbox");
  const [decided, setDecided] = useState<number>();
  const [tab, setTab] = useState<"decide" | "programme">("decide");
  if (error?.status === 401) return <SignIn onDone={reload} />;
  if (!data) return error ? <Notice tone="bad">{error.message}</Notice> : <Loading />;
  return (
    <>
      <PageHead label="// Programme inbox" title="Inbox">
        <p className="font-mono text-sm text-muted">{programmeName(data.name)}</p>
      </PageHead>
      {error && <Notice tone="bad">{error.message}</Notice>}
      {!data.nodesOnline && <NodeOffline />}
      <div role="tablist" aria-label="Inbox" className="flex border-b border-line">
        {(
          [
            ["decide", `Decide (${data.pending.length})`],
            ["programme", "Your programme"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`label min-h-11 px-4 ${tab === id ? "border-b-2 border-line-strong text-ink" : "hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "decide" ? (
        <div role="tabpanel" className="space-y-8">
          <CheckCode inbox={data} />
          <Outcome bond={data.resolved.find((b) => b.id === decided)} />
          <section aria-labelledby="pending">
            <h2 id="pending" className="label mb-3">
              {"// Waiting for your decision"}
            </h2>
            {data.pending.length === 0 ? (
              <Card>
                <p className="text-muted">Nothing is waiting. Held bonds show up here.</p>
              </Card>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="max-md:sr-only">
                  <tr className="border-b border-line-strong">
                    {["Receipt", "Amount", "Time left", "Status", "Action"].map((h) => (
                      <th key={h} scope="col" className="label px-3 py-2 font-normal">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.pending.map((bond) => (
                    <BondRow
                      key={bond.id}
                      bond={bond}
                      inbox={data}
                      onChange={() => {
                        setDecided(bond.id);
                        reload();
                      }}
                    />
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      ) : (
        <div role="tabpanel">
          <Settings inbox={data} onChange={reload} />
        </div>
      )}
    </>
  );
}

function SignIn({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/session", { adminToken: key.trim() });
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <PageHead label="// Programme inbox" title="Sign in" />
      <Card>
      <form onSubmit={submit} className="space-y-3">
        <label className="block font-semibold" htmlFor="admin">
          Admin key
        </label>
        <input id="admin" type="password" autoComplete="off" required value={key} onChange={(e) => setKey(e.target.value)} className={field} />
        {error && <Notice tone="bad">{error}</Notice>}
        <Button type="submit">Sign in</Button>
      </form>
      <p className="mt-4">
        Just looking?{" "}
        <Link href="/start" className="underline">
          Get started
        </Link>
      </p>
    </Card>
    </>
  );
}

/** Says what the node confirmed after a decision, so the bond doesn't just vanish. */
function Outcome({ bond }: { bond?: InboxData["resolved"][number] }) {
  if (!bond) return null;
  return (
    <Notice tone={bond.state === "FORFEITED" ? "warn" : "safe"}>
      <strong>
        Bond #{bond.id}: {bond.state === "FORFEITED" ? "forfeited to the separate fund." : "refunded to the reporter."}
      </strong>{" "}
      Confirmed by the payment node.
    </Notice>
  );
}

function CheckCode({ inbox }: { inbox: InboxData }) {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ bond?: Pending; error?: string; serverTime?: number }>({});
  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      setResult(await api<{ bond: Pending; serverTime: number }>("/api/inbox/check", { code: code.trim() }));
    } catch (e) {
      setResult({ error: (e as Error).message });
    }
  }
  const found = result.bond && (inbox.pending.find((b) => b.id === result.bond!.id) ?? result.bond);
  return (
    <Card>
      <h2 className="label mb-3">// Check a receipt code</h2>
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor="code">
          Receipt code from the report
        </label>
        <input id="code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="FDL-…" className={`${field} font-mono`} />
        <Button type="submit" kind="plain">
          Check
        </Button>
      </form>
      <div className="mt-3 space-y-2" aria-live="polite">
        {result.error && <Notice tone="bad">{result.error}</Notice>}
        {found && found.state === "HELD" && !inbox.resolved.some((b) => b.id === found.id) && (
          <Notice tone="safe">
            <strong>Valid.</strong> Bond #{found.id}, {ckb(found.amount)}, is held. Decide below.
          </Notice>
        )}
        {found && found.state !== "HELD" && !inbox.resolved.some((b) => b.id === found.id) && (
          <Notice>
            Bond #{found.id} is no longer waiting: {found.state.toLowerCase()}.
          </Notice>
        )}
      </div>
    </Card>
  );
}

/** One pending bond as a row of the ledger. Stacks into a block on a phone. */
function BondRow({ bond, inbox, onChange }: { bond: Pending; inbox: InboxData; onChange: () => void }) {
  const [junk, setJunk] = useState(false);
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      setJunk(false);
      onChange();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const goodFaith = () => send(() => api(`/api/inbox/bonds/${bond.id}/good-faith`, {}));
  const confirmJunk = () =>
    send(async () => {
      const key = await findKey(bond.paymentHash);
      if (!key) throw new Error("This browser doesn't have the key for this bond, so it can only be refunded. Restore your backup to mark it as junk.");
      await api(`/api/inbox/bonds/${bond.id}/junk`, { category, secret: key.secret });
    });

  const cell = "block px-3 py-1.5 before:label before:mr-2 before:content-[attr(data-label)] md:table-cell md:py-3 md:before:content-none";
  return (
    <>
      <tr className="block border-b border-line py-2 md:table-row">
        <td data-label="Receipt" className={`${cell} font-mono`}>
          <span className="font-bold">Bond #{bond.id}</span> <span className="text-muted">{bond.paymentHash.slice(0, 8)}…</span>
        </td>
        <td data-label="Amount" className={`${cell} font-mono tabular-nums`}>
          {ckb(bond.amount)}
        </td>
        <td data-label="Time left" className={`${cell} font-mono tabular-nums`}>
          {bond.state === "HELD" ? (
            <>
              <span className="sr-only">Auto-refund in </span>
              <Countdown deadlineAt={bond.deadlineAt} serverTime={inbox.serverTime} />
            </>
          ) : (
            "Waiting for the payment node…"
          )}
        </td>
        <td data-label="Status" className={cell}>
          <StatusPill state={bond.state} />
        </td>
        <td data-label="Action" className={cell}>
          {bond.state === "HELD" && !junk && (
            <span className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={goodFaith} aria-label={`Good faith, refund bond ${bond.id}`}>
                Good faith
              </Button>
              <Button kind="plain" disabled={busy} onClick={() => setJunk(true)} aria-label={`Junk, bond ${bond.id}`}>
                Junk…
              </Button>
            </span>
          )}
        </td>
      </tr>
      {(junk || error) && (
        <tr className="block border-b border-line bg-surface md:table-row">
          <td colSpan={5} className="block p-4 md:table-cell">
            {bond.state === "HELD" && junk && (
              <fieldset className="space-y-3">
                <legend className="font-bold">Why is it junk?</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {categories.map(([value, label]) => (
                    <label key={value} className="flex min-h-11 items-center gap-2 rounded-[3px] border border-line px-3 has-[:checked]:border-line-strong has-[:checked]:bg-bg-2">
                      <input type="radio" name={`category-${bond.id}`} value={value} checked={category === value} onChange={() => setCategory(value)} />
                      {label}
                    </label>
                  ))}
                </div>
                <p className="text-sm text-muted">The reporter loses this bond to the separate fund. This can&apos;t be undone.</p>
                <div className="flex flex-wrap gap-3">
                  <Button kind="danger" disabled={busy || !category} onClick={confirmJunk}>
                    Confirm junk
                  </Button>
                  <Button kind="plain" onClick={() => setJunk(false)}>
                    Cancel
                  </Button>
                </div>
              </fieldset>
            )}
            {error && (
              <div className="mt-3">
                <Notice tone="bad">{error}</Notice>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

/** Reporter link, remaining single-use keys and their backup. */
function Settings({ inbox, onChange }: { inbox: InboxData; onChange: () => void }) {
  const [message, setMessage] = useState("");
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/p/${inbox.slug}`;

  async function addMore() {
    try {
      await api("/api/inbox/hashes", { hashes: await makeKeys(inbox.slug, 20) });
      setMessage("Added 20 keys. Download a new backup.");
      onChange();
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  async function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await keysFor(inbox.slug))], { type: "application/json" }));
    const anchor = Object.assign(document.createElement("a"), { href: url, download: `fidela-keys-${inbox.slug}.json` });
    anchor.click();
    URL.revokeObjectURL(url);
  }
  async function restore(file: File) {
    try {
      const keys = JSON.parse(await file.text()) as StoredKey[];
      await saveKeys(keys.filter((k) => k.slug === inbox.slug && k.hash && k.secret));
      setMessage("Backup restored.");
    } catch {
      setMessage("That file isn't a Fidela key backup.");
    }
  }

  return (
    <Card className="space-y-3">
      <h2 className="text-2xl font-extrabold tracking-tight">Your programme</h2>
      <p>
        Reporter link: <Link href={`/p/${inbox.slug}`} className="break-all underline">{link}</Link>
      </p>
      <div className="flex flex-wrap gap-3">
        <CopyButton value={link} label="Copy reporter link" />
        <Link href={`/stats/${inbox.slug}`} className="inline-flex min-h-11 items-center underline">
          Public numbers
        </Link>
      </div>
      <p className="text-muted">
        {inbox.unusedHashes} unused bond keys. They live only in this browser: without one, a bond can only be refunded.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button kind="plain" onClick={download}>
          Download key backup
        </Button>
        {inbox.unusedHashes <= 20 && (
          <Button kind="plain" onClick={addMore}>
            Add 20 keys
          </Button>
        )}
        <label className="inline-flex min-h-11 cursor-pointer items-center underline focus-within:outline-3 focus-within:outline-safe">
          Restore backup
          <input type="file" accept="application/json" className="sr-only" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
        </label>
      </div>
      <p aria-live="polite">{message}</p>
    </Card>
  );
}
