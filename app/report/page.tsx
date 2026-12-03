"use client";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Loader from "@/components/Loader";

function Go() {
  const router = useRouter();
  const p = useSearchParams();
  useEffect(() => {
    const b = p.get("booking");
    router.replace(b && /^[0-9a-f-]{36}$/i.test(b) ? `/support/new?booking=${b}` : "/support/new");
  }, [router, p]);
  return <Loader full />;
}

export default function ReportPage() {
  return (
    <Suspense fallback={<Loader full />}>
      <Go />
    </Suspense>
  );
}