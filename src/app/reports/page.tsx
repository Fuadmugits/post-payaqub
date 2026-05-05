import Sidebar from "@/components/Sidebar";
import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { eq, sql, desc } from "drizzle-orm";

async function getReportData() {
  try {
    const allCompleted = db.select().from(orders).where(eq(orders.status, "completed")).orderBy(desc(orders.completedAt)).all();
    const totalRevenue = allCompleted.reduce((s, o) => s + o.total, 0);
    const totalOrders = allCompleted.length;
    const avgBill = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Popular items
    const popular = db.select({
      name: orderItems.name,
      totalQty: sql<number>`SUM(${orderItems.quantity})`.as("total_qty"),
      totalRevenue: sql<number>`SUM(${orderItems.price} * ${orderItems.quantity})`.as("total_revenue"),
    }).from(orderItems).groupBy(orderItems.name).orderBy(sql`total_qty DESC`).limit(10).all();

    // Recent orders
    const recent = allCompleted.slice(0, 10);

    return { totalRevenue, totalOrders, avgBill, popular, recent };
  } catch {
    return { totalRevenue: 0, totalOrders: 0, avgBill: 0, popular: [], recent: [] };
  }
}

export default async function ReportsPage() {
  const data = await getReportData();
  const fmt = (n: number) => `$${n.toFixed(2)}`;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        <div className="page-container">
          <div className="page-header">
            <div>
              <h2>Reports & Analytics</h2>
              <p className="subtitle">Sales overview and performance metrics</p>
            </div>
          </div>

          <div className="stats-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            <div className="stat-card" style={{ "--stat-color": "var(--green)" } as React.CSSProperties}>
              <div className="stat-icon" style={{ background: "var(--green-dim)", color: "var(--green)" }}>💰</div>
              <div className="stat-value">{fmt(data.totalRevenue)}</div>
              <div className="stat-label">Total Revenue</div>
            </div>
            <div className="stat-card" style={{ "--stat-color": "var(--blue)" } as React.CSSProperties}>
              <div className="stat-icon" style={{ background: "var(--blue-dim)", color: "var(--blue)" }}>📦</div>
              <div className="stat-value">{data.totalOrders}</div>
              <div className="stat-label">Total Orders</div>
            </div>
            <div className="stat-card" style={{ "--stat-color": "var(--accent)" } as React.CSSProperties}>
              <div className="stat-icon" style={{ background: "var(--accent-glow)", color: "var(--accent)" }}>🧾</div>
              <div className="stat-value">{fmt(data.avgBill)}</div>
              <div className="stat-label">Average Bill</div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Popular Items</div>
              </div>
              {data.popular.length === 0 ? (
                <div className="empty-state"><div className="empty-icon">📊</div><p>No data yet</p></div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {data.popular.map((item, i) => (
                    <div key={i} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "0.65rem 0.75rem", background: "var(--bg-secondary)", borderRadius: "var(--radius-sm)"
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <span style={{ width: 24, height: 24, borderRadius: "50%", background: "var(--accent-glow)", color: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700 }}>{i + 1}</span>
                        <span style={{ fontSize: "0.9rem", fontWeight: 500 }}>{item.name}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--accent)" }}>{fmt(item.totalRevenue)}</div>
                        <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{item.totalQty} sold</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Recent Orders</div>
              </div>
              {data.recent.length === 0 ? (
                <div className="empty-state"><div className="empty-icon">📋</div><p>No completed orders yet</p></div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {data.recent.map((order) => (
                    <div key={order.id} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "0.65rem 0.75rem", background: "var(--bg-secondary)", borderRadius: "var(--radius-sm)"
                    }}>
                      <div>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{order.orderNumber}</div>
                        <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{order.paymentMethod || "—"}</div>
                      </div>
                      <div style={{ fontWeight: 600, color: "var(--accent)" }}>{fmt(order.total)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
