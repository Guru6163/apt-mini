"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Quiet auto-refresh while evaluation is pending. */
export function ReportPendingRefresh({ seconds = 4 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = window.setInterval(() => {
      router.refresh();
    }, seconds * 1000);

    return () => window.clearInterval(id);
  }, [router, seconds]);

  return null;
}
