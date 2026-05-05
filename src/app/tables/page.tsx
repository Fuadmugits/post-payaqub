"use client";
import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import { getTables, updateTableStatus } from "@/actions/tables";
import type { Table } from "@/db/schema";

export default function TablesPage() {
  const [allTables, setTables] = useState<Table[]>([]);
  const [filterZone, setFilterZone] = useState<string>("all");

  useEffect(() => { load(); }, []);

  async function load() {
    setTables(await getTables());
  }

  async function handleStatusChange(id: number, status: "available" | "occupied" | "reserved" | "cleaning") {
    await updateTableStatus(id, status);
    load();
  }

  const zones = ["all", ...Array.from(new Set(allTables.map(t => t.zone)))];
  const filtered = filterZone === "all" ? allTables : allTables.filter(t => t.zone === filterZone);

  const statusCounts = {
    available: allTables.filter(t => t.status === "available").length,
    occupied: allTables.filter(t => t.status === "occupied").length,
    reserved: allTables.filter(t => t.status === "reserved").length,
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        <div className="page-container">
          <div className="page-header">
            <div>
              <h2>Table Management</h2>
              <p className="subtitle">Manage floor plan and table status</p>
            </div>
          </div>

          <div className="stats-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: "1.5rem" }}>
            <div className="stat-card" style={{ "--stat-color": "var(--green)" } as React.CSSProperties}>
              <div className="stat-value" style={{ color: "var(--green)" }}>{statusCounts.available}</div>
              <div className="stat-label">Available</div>
            </div>
            <div className="stat-card" style={{ "--stat-color": "var(--red)" } as React.CSSProperties}>
              <div className="stat-value" style={{ color: "var(--red)" }}>{statusCounts.occupied}</div>
              <div className="stat-label">Occupied</div>
            </div>
            <div className="stat-card" style={{ "--stat-color": "var(--blue)" } as React.CSSProperties}>
              <div className="stat-value" style={{ color: "var(--blue)" }}>{statusCounts.reserved}</div>
              <div className="stat-label">Reserved</div>
            </div>
          </div>

          <div className="category-tabs" style={{ marginBottom: "1.5rem" }}>
            {zones.map(z => (
              <button key={z} className={`category-tab ${filterZone === z ? "active" : ""}`} onClick={() => setFilterZone(z)}>
                {z === "all" ? "All Zones" : z}
              </button>
            ))}
          </div>

          <div className="tables-grid">
            {filtered.map((table) => (
              <div key={table.id} className={`table-card ${table.status}`}>
                <div className="table-status-dot" />
                <div className="table-number">{table.number}</div>
                <div className="table-name">{table.name}</div>
                <div className="table-capacity">👤 {table.capacity} · {table.zone}</div>
                <select
                  value={table.status}
                  onChange={(e) => handleStatusChange(table.id, e.target.value as "available" | "occupied" | "reserved" | "cleaning")}
                  style={{
                    position: "absolute", bottom: "8px", left: "50%", transform: "translateX(-50%)",
                    background: "var(--bg-elevated)", border: "1px solid var(--border)",
                    color: "var(--text-secondary)", borderRadius: "4px", fontSize: "0.65rem",
                    padding: "2px 6px", cursor: "pointer"
                  }}
                >
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="reserved">Reserved</option>
                  <option value="cleaning">Cleaning</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
