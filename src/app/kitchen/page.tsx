"use client";
import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import { getActiveOrdersWithItems, updateOrderItemStatus } from "@/actions/orders";

type OrderWithItems = Awaited<ReturnType<typeof getActiveOrdersWithItems>>[number];

export default function KitchenPage() {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  async function load() {
    const data = await getActiveOrdersWithItems();
    setOrders(data);
  }

  async function markStatus(itemId: number, status: "pending" | "preparing" | "ready" | "served") {
    await updateOrderItemStatus(itemId, status);
    load();
  }

  function getTimerClass(createdAt: string) {
    const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
    if (mins < 10) return "green";
    if (mins < 20) return "orange";
    return "red";
  }

  function getTimer(createdAt: string) {
    const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
    return `${mins}m`;
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        <div className="page-container">
          <div className="page-header">
            <div>
              <h2>Kitchen Display</h2>
              <p className="subtitle">Real-time order queue for kitchen staff</p>
            </div>
            <button className="btn btn-secondary" onClick={load}>🔄 Refresh</button>
          </div>

          {orders.length === 0 ? (
            <div className="card">
              <div className="empty-state" style={{ padding: "4rem" }}>
                <div className="empty-icon">👨‍🍳</div>
                <p>No active orders in the kitchen</p>
              </div>
            </div>
          ) : (
            <div className="kitchen-grid">
              {orders.map((order) => {
                const timerClass = getTimerClass(order.createdAt);
                return (
                  <div key={order.id} className={`kitchen-card ${timerClass === "red" ? "urgent" : ""}`}>
                    <div className="kitchen-card-header">
                      <div>
                        <div className="order-num">{order.orderNumber}</div>
                        <div className="table-info">{order.table ? order.table.name : "Takeaway"}</div>
                      </div>
                      <span className={`timer ${timerClass}`}>{getTimer(order.createdAt)}</span>
                    </div>
                    <div className="kitchen-card-items">
                      {order.items.map((item) => (
                        <div key={item.id} className="kitchen-item">
                          <span className="k-qty">{item.quantity}×</span>
                          <span className="k-name">{item.name}</span>
                          <button
                            className={`k-status ${item.status}`}
                            onClick={() => {
                              const next = item.status === "pending" ? "preparing" : item.status === "preparing" ? "ready" : "served";
                              markStatus(item.id, next as "preparing" | "ready" | "served");
                            }}
                          >
                            {item.status}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
