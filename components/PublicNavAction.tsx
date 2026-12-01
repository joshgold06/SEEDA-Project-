"use client";

import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";

/** "Sign in" for a visitor, "Open EPCMst" for someone already signed in (for example reading the privacy note). */
export function PublicNavAction() {
  const { user } = useAuth();
  return (
    <Link href={user ? "/scan" : "/login"} className="rounded bg-action px-3.5 py-1.5 text-white transition-colors hover:bg-action-hover">
      {user ? "Open EPCMst" : "Sign in"}
    </Link>
  );
}
