"use client";

import Link from "next/link";
import { DollarSign } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="max-w-7xl mx-auto flex h-14 items-center justify-center px-6 lg:px-8">
        {/* Logo - Centered */}
        <Link href="/households" className="flex items-center gap-3 shrink-0">
          <div className="flex size-9 items-center justify-center rounded-sm bg-foreground text-background">
            <DollarSign className="size-4.5" />
          </div>
          <span className="font-semibold text-base tracking-tight">
            WealthView
          </span>
        </Link>
      </div>
    </header>
  );
}
