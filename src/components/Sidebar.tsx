"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, PlusCircle, BarChart3, Wifi } from "lucide-react";
import TopBar from "@/components/TopBar";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clientes", icon: Users },
  { href: "/visit", label: "Registrar visita", icon: PlusCircle },
  { href: "/insights", label: "Insights", icon: BarChart3 },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export default function Sidebar({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-brand">
          <span className="app-brand-mark">
            <Wifi size={14} />
          </span>
          WiFi Profesional
        </div>
        <nav className="app-nav">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`app-nav-link${isActive(pathname, href) ? " active" : ""}`}
            >
              <Icon size={16} className="icon" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="app-content">
        <TopBar />
        <main className="app-main">
          <div className="app-main-inner">{children}</div>
        </main>
      </div>
    </div>
  );
}
