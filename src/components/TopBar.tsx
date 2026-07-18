"use client";

import { usePathname } from "next/navigation";
import { Search, Bell, Settings } from "lucide-react";

function titleFor(pathname: string): string {
  if (pathname === "/") return "Dashboard";
  if (pathname.startsWith("/clients")) return "Clientes";
  if (pathname.startsWith("/visit")) return "Registrar visita";
  if (pathname.startsWith("/insights")) return "Insights";
  if (pathname.startsWith("/equipment")) return "Detalle de equipo";
  if (pathname.startsWith("/visits")) return "Detalle de visita";
  if (pathname.startsWith("/transactions")) return "Detalle de transacción";
  return "WiFi Profesional";
}

export default function TopBar() {
  const pathname = usePathname();

  return (
    <header className="app-topbar">
      <span className="app-topbar-title">{titleFor(pathname)}</span>
      <div className="app-topbar-icons">
        <Search size={18} />
        <Bell size={18} />
        <Settings size={18} />
        <span className="app-topbar-avatar">W</span>
      </div>
    </header>
  );
}
