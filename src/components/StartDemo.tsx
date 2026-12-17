"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startDemo } from "./demo";
import { Button, Notice } from "./ui";

export function StartDemo({ label = "Try the demo", kind }: { label?: string; kind?: "primary" | "light" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="space-y-3">
      <Button
        kind={kind}
        className="min-w-44"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await startDemo();
            router.push("/demo");
          } catch (e) {
            setError((e as Error).message);
          }
          setBusy(false);
        }}
      >
        {busy ? "Setting up your demo…" : label}
      </Button>
      {error && <Notice tone="bad">{error}</Notice>}
    </div>
  );
}
