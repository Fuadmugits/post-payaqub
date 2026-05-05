"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { section: "Overview", items: [
    { href: "/", icon: "📊", label: "Dashboard" },
  ]},
  { section: "Operations", items: [
    { href: "/orders", icon: "🛒", label: "New Order" },
    { href: "/kitchen", icon: "👨‍🍳", label: "Kitchen" },
    { href: "/tables", icon: "🪑", label: "Tables" },
  ]},
  { section: "Management", items: [
    { href: "/menu", icon: "📋", label: "Menu Items" },
    { href: "/reports", icon: "📈", label: "Reports" },
  ]},
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <div className="brand-dot" />
        <h1>AU<span>RUM</span></h1>
      </div>
      <nav className="sidebar-nav">
        {navItems.map((section) => (
          <div className="sidebar-section" key={section.section}>
            <div className="sidebar-section-label">{section.section}</div>
            {section.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${pathname === item.href ? "active" : ""}`}
              >
                <span className="icon">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="avatar">AR</div>
        <div className="info">
          <div className="name">AURUM</div>
          <div className="role">Admin</div>
        </div>
      </div>
    </aside>
  );
}
