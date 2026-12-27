"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export function AdminShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, () => false);

  function toggle() {
    try {
      window.localStorage.setItem("pardeh-admin-sidebar", collapsed ? "expanded" : "collapsed");
    } catch {
      // Storage can be unavailable in private contexts; the in-memory state remains usable.
    }
    window.dispatchEvent(new Event("pardeh-sidebar-change"));
  }

  return (
    <div className="flex min-h-screen bg-background">
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <AdminSidebar collapsed={collapsed} onToggle={toggle} />
      </div>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="right" className="w-[286px] max-w-[286px] p-0 [&>button]:hidden">
          <AdminSidebar mobile onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="min-w-0 flex-1">
        <AdminHeader onOpenMobile={() => setMobileOpen(true)} />
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

function subscribeSidebar(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("pardeh-sidebar-change", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("pardeh-sidebar-change", onStoreChange);
  };
}

function getSidebarSnapshot() {
  try {
    return window.localStorage.getItem("pardeh-admin-sidebar") === "collapsed";
  } catch {
    return false;
  }
}
