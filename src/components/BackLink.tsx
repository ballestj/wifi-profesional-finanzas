"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function BackLink({ label = "Volver" }: { label?: string }) {
  const router = useRouter();
  return (
    <button type="button" className="back-link" onClick={() => router.back()}>
      <ArrowLeft size={14} />
      {label}
    </button>
  );
}
