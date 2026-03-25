"use client";

import { usePathname, useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UploadDialog } from "@/components/UploadDialog";
import { useState } from "react";

export function TabsNav({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);

  // Determine active tab from pathname
  const activeTab =
    pathname === "/households" || pathname.startsWith("/households")
      ? "households"
      : pathname.startsWith("/insights")
        ? "insights"
        : "households";

  // Only show tabs on main list pages, not on detail pages like /households/[id]
  const showTabs = pathname === "/households" || pathname === "/insights";

  if (!showTabs) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <Tabs
            value={activeTab}
            onValueChange={(value: string | number | null) => {
              if (value === "households") router.push("/households");
              else if (value === "insights") router.push("/insights");
            }}
          >
            <TabsList className="h-20 gap-2 rounded-sm p-0.5">
              <TabsTrigger value="households" className="p-2 rounded-sm">
                Households
              </TabsTrigger>
              <TabsTrigger value="insights" className="p-2 rounded-sm">
                Insights
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            size="lg"
            className="px-4"
            onClick={() => setUploadOpen(true)}
          >
            <Upload className="sm:mr-2 size-3.5" />
            <span className="hidden sm:inline">Import Data</span>
          </Button>
        </div>
      </div>

      {children}

      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploadComplete={() => router.refresh()}
      />
    </>
  );
}
