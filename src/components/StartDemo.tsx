"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startDemo } from "./demo";
import { Button, Notice } from "./ui";

export function StartDemo({ label = "Try the demo" }: { label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="space-y-3">
      <Button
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
