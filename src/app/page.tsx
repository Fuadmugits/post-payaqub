import Sidebar from "@/components/Sidebar";
import { getTodayStats, getActiveOrdersWithItems } from "@/actions/orders";
import { getTables } from "@/actions/tables";

export default async function DashboardPage() {
  let stats = { totalRevenue: 0, completedOrders: 0, activeOrders: 0, occupiedTables: 0, avgBill: 0 };
  let activeOrders: Awaited<ReturnType<typeof getActiveOrdersWithItems>> = [];
  let allTables: Awaited<ReturnType<typeof getTables>> = [];

  try {
    stats = await getTodayStats();
    activeOrders = await getActiveOrdersWithItems();
    allTables = await getTables();
  } catch { /* DB not seeded yet */ }

  const fmt = (n: number) => `$${n.toFixed(2)}`;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        <div className="page-container">
          <div className="page-header">
            <div>
              <h2>Dashboard</h2>
              <p className="subtitle">Welcome back. Here&apos;s today&apos;s overview.</p>
            </div>
            <div className="page-header-actions">
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </span>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card" style={{ "--stat-color": "var(--green)" } as React.CSSProperties}>
              <div className="stat-icon" style={{ background: "var(--green-dim)", color: "var(--green)" }}>💰</div>
              <div className="stat-value">{fmt(stats.totalRevenue)}</div>
              <div className="stat-label">Today&apos;s Revenue</div>
              <div className="stat-trend up">↑ 12.5%</div>
            </div>
            <div className="stat-card" style={{ "--stat-color": "var(--blue)" } as React.CSSProperties}>
              <div className="stat-icon" style={{ background: "var(--blue-dim)", color: "var(--blue)" }}>📦</div>
              <div className="stat-value">{stats.activeOrders}</div>
              <div className="stat-label">Active Orders</div>
            </div>
            <div className="stat-card" style={{ "--stat-color": "var(--orange)" } as React.CSSProperties}>
              <div className="stat-icon" style={{ background: "var(--orange-dim)", color: "var(--orange)" }}>🪑</div>
              <div className="stat-value">{stats.occupiedTables}/{allTables.length}</div>
              <div className="stat-label">Tables Occupied</div>
            </div>
            <div className="stat-card" style={{ "--stat-color": "var(--purple)" } as React.CSSProperties}>
              <div className="stat-icon" style={{ background: "var(--purple-dim)", color: "var(--purple)" }}>🧾</div>
              <div className="stat-value">{fmt(stats.avgBill)}</div>
              <div className="stat-label">Average Bill</div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Active Orders</div>
                <span className="status-badge open">{activeOrders.length} active</span>
              </div>
              {activeOrders.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🍽️</div>
                  <p>No active orders right now</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {activeOrders.slice(0, 5).map((order) => (
                    <div key={order.id} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "0.75rem", background: "var(--bg-secondary)", borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)"
                    }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{order.orderNumber}</div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          {order.table ? order.table.name : "Takeaway"} · {order.items.length} items
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 600, color: "var(--accent)" }}>{fmt(order.total)}</div>
                        <span className={`status-badge ${order.status}`}>{order.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Table Overview</div>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{allTables.length} tables</span>
              </div>
              <div className="tables-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(80px, 1fr))" }}>
                {allTables.map((table) => (
                  <div key={table.id} className={`table-card ${table.status}`} style={{ aspectRatio: "1", minHeight: "70px" }}>
                    <div className="table-status-dot" />
                    <div className="table-number" style={{ fontSize: "1.1rem" }}>{table.number}</div>
                    <div className="table-name" style={{ fontSize: "0.6rem" }}>{table.name}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
