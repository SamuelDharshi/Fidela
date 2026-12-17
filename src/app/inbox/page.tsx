"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { api, usePoll } from "@/components/api";
import type { InboxData } from "@/components/demo";
import { Button, Card, ckb, CopyButton, Countdown, DemoLabel, Loading, NodeOffline, Notice, PageHead } from "@/components/ui";
import { findKey, keysFor, makeKeys, saveKeys, type StoredKey } from "@/lib/client/keys";

const categories = [
  ["made_up_bug", "Made-up bug"],
  ["copied_report", "Copied report"],
  ["no_evidence", "No evidence"],
  ["spam", "Spam"],
] as const;

type Pending = InboxData["pending"][number];
const field = "min-h-11 w-full border border-ink bg-transparent px-3 font-mono";

export default function Inbox() {
  const { data, error, reload } = usePoll<InboxData>("/api/inbox");
  const [decided, setDecided] = useState<number>();
  const [tab, setTab] = useState<"decide" | "programme">("decide");
  if (error?.status === 401) return <SignIn onDone={reload} />;
  if (!data) return error ? <Notice tone="bad">{error.message}</Notice> : <Loading />;
  return (
    <>
      <PageHead label="(Programme) Inbox" title="Programme inbox">
        {data.isDemo && <DemoLabel />}
        <p className="font-mono text-sm">{data.name}</p>
      </PageHead>
      {error && <Notice tone="bad">{error.message}</Notice>}
      {!data.nodesOnline && <NodeOffline />}
      <div role="tablist" aria-label="Inbox" className="flex border-b border-ink font-mono text-sm font-bold">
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
            className={`min-h-11 px-4 ${tab === id ? "bg-ink text-paper" : "hover:bg-ink/10"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "decide" ? (
        <div role="tabpanel" className="space-y-6">
      <CheckCode inbox={data} />
      <Outcome bond={data.resolved.find((b) => b.id === decided)} />
      <section className="space-y-3" aria-labelledby="pending">
        <h2 id="pending" className="text-3xl font-extrabold tracking-tight">
          Waiting for your decision
        </h2>
        {data.pending.length === 0 && (
          <Card>
            <p className="text-muted">Nothing is waiting. Held bonds show up here.</p>
          </Card>
        )}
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
      <PageHead label="(Programme) Sign in" title="Programme inbox" />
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
        <Link href="/demo" className="underline">
          Try the demo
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
      <h2 className="mb-3 text-2xl font-extrabold tracking-tight">Check a receipt code</h2>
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

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-2xl font-extrabold tracking-tight">
          Bond #{bond.id} · {ckb(bond.amount)}
        </h3>
        <p className="text-muted">
          {bond.state === "HELD" ? (
            <>
              Auto-refund in <Countdown deadlineAt={bond.deadlineAt} serverTime={inbox.serverTime} />
            </>
          ) : (
            "Waiting for the payment node…"
          )}
        </p>
      </div>
      {bond.state === "HELD" && !junk && (
        <div className="mt-3 flex flex-wrap gap-3">
          <Button disabled={busy} onClick={goodFaith} aria-label={`Good faith, refund bond ${bond.id}`}>
            Good faith
          </Button>
          <Button kind="plain" disabled={busy} onClick={() => setJunk(true)} aria-label={`Junk, bond ${bond.id}`}>
            Junk…
          </Button>
        </div>
      )}
      {bond.state === "HELD" && junk && (
        <fieldset className="mt-3 space-y-3">
          <legend className="font-semibold">Why is it junk?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-2 border border-ink px-3 has-[:checked]:bg-ink has-[:checked]:text-paper">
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
    </Card>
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
