"use client";

import { useCallback, useEffect, useState } from "react";

export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new RequestError(0, "Can't reach Fidela. Check your connection and try again.");
  }
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new RequestError(response.status, json.error ?? "Something went wrong.");
  return json as T;
}

/** Re-reads every two seconds. Keeps the last good data if one read fails. */
export function usePoll<T>(path: string | null, everyMs = 2000) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<RequestError>();
  const load = useCallback(async () => {
    if (!path) return;
    try {
      setData(await api<T>(path));
      setError(undefined);
    } catch (e) {
      setError(e as RequestError);
    }
  }, [path]);
  useEffect(() => {
    load();
    const timer = setInterval(load, everyMs);
    return () => clearInterval(timer);
  }, [load, everyMs]);
  return { data, error, reload: load };
}
