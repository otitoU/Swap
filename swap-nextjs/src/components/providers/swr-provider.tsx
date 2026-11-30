"use client";

import { SWRConfig } from "swr";
import { ApiError, swrFetcher } from "@/lib/api";

export function SWRProvider({ children }: { children: React.ReactNode }) {
  return (
    <SWRConfig
      value={{
        fetcher: swrFetcher,
        revalidateOnFocus: false,
        errorRetryCount: 2,
        // 4xx answers (e.g. 404 before onboarding) will not change on retry.
        shouldRetryOnError: (err) => !(err instanceof ApiError && err.status < 500),
      }}
    >
      {children}
    </SWRConfig>
  );
}
