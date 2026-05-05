"use client";
import { useState, useEffect, useTransition } from "react";
import Sidebar from "@/components/Sidebar";
import { getCategories, getMenuItems } from "@/actions/menu";
import { getTables } from "@/actions/tables";
import { createOrder, addItemToOrder, updateItemQuantity, removeOrderItem, completeOrder, getOrderWithItems } from "@/actions/orders";
import type { Category, MenuItem, Table, OrderItem } from "@/db/schema";

export default function OrdersPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItemsList, setMenuItems] = useState<MenuItem[]>([]);
  const [tablesList, setTablesList] = useState<Table[]>([]);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [currentOrderId, setCurrentOrderId] = useState<number | null>(null);
  const [cartItems, setCartItems] = useState<OrderItem[]>([]);
  const [search, setSearch] = useState("");
  const [showPayment, setShowPayment] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [cats, items, tbls] = await Promise.all([getCategories(), getMenuItems(), getTables()]);
    setCategories(cats);
    setMenuItems(items);
    setTablesList(tbls);
    if (cats.length > 0) setActiveCategory(null);
  }

  async function handleNewOrder() {
    const order = await createOrder(selectedTable);
    setCurrentOrderId(order.id);
    setCartItems([]);
  }

  async function handleAddItem(item: MenuItem) {
    if (!currentOrderId) {
      const order = await createOrder(selectedTable);
      setCurrentOrderId(order.id);
      await addItemToOrder(order.id, item.id);
      const data = await getOrderWithItems(order.id);
      setCartItems(data.items);
    } else {
      await addItemToOrder(currentOrderId, item.id);
      const data = await getOrderWithItems(currentOrderId);
      setCartItems(data.items);
    }
  }

  async function handleQtyChange(orderItemId: number, newQty: number) {
    if (!currentOrderId) return;
    await updateItemQuantity(orderItemId, newQty);
    const data = await getOrderWithItems(currentOrderId);
    setCartItems(data.items);
  }

  async function handleRemoveItem(orderItemId: number) {
    if (!currentOrderId) return;
    await removeOrderItem(orderItemId);
    const data = await getOrderWithItems(currentOrderId);
    setCartItems(data.items);
  }

  async function handlePayment(method: string) {
    if (!currentOrderId) return;
    startTransition(async () => {
      await completeOrder(currentOrderId, method);
      setCurrentOrderId(null);
      setCartItems([]);
      setSelectedTable(null);
      setShowPayment(false);
      loadData();
    });
  }

  const filtered = menuItemsList.filter((item) => {
    const matchCat = activeCategory === null || item.categoryId === activeCategory;
    const matchSearch = !search || item.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const subtotal = cartItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const tax = subtotal * 0.1;
  const total = subtotal + tax;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        <div className="page-container" style={{ padding: "1.5rem" }}>
          <div className="pos-layout">
            {/* Left: Menu Panel */}
            <div className="pos-menu-panel">
              <div style={{ marginBottom: "1rem", display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <div className="search-box" style={{ flex: 1 }}>
                  <span className="search-icon">🔍</span>
                  <input className="input" placeholder="Search menu..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <select className="select" value={selectedTable ?? ""} onChange={(e) => setSelectedTable(e.target.value ? Number(e.target.value) : null)} style={{ width: "160px" }}>
                  <option value="">Takeaway</option>
                  {tablesList.filter(t => t.status === "available" || (selectedTable && t.id === selectedTable)).map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.capacity}p)</option>
                  ))}
                </select>
              </div>

              <div className="category-tabs">
                <button className={`category-tab ${activeCategory === null ? "active" : ""}`} onClick={() => setActiveCategory(null)}>
                  🍽️ All
                </button>
                {categories.map((cat) => (
                  <button key={cat.id} className={`category-tab ${activeCategory === cat.id ? "active" : ""}`} onClick={() => setActiveCategory(cat.id)}>
                    {cat.icon} {cat.name}
                  </button>
                ))}
              </div>

              <div className="menu-pos-grid">
                {filtered.map((item) => (
                  <div key={item.id} className={`menu-pos-card ${!item.isAvailable ? "unavailable" : ""}`} onClick={() => item.isAvailable && handleAddItem(item)}>
                    <div className="card-img">
                      {item.image ? <img src={item.image} alt={item.name} /> : <span>{categories.find(c => c.id === item.categoryId)?.icon || "🍽️"}</span>}
                    </div>
                    <div className="card-info">
                      <div className="item-name">{item.name}</div>
                      <div className="item-price">${item.price.toFixed(2)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Order Panel */}
            <div className="pos-order-panel">
              <div className="order-panel-header">
                <h3>{currentOrderId ? `Order #${currentOrderId}` : "New Order"}</h3>
                {currentOrderId && (
                  <button className="btn btn-sm btn-ghost" onClick={() => { setCurrentOrderId(null); setCartItems([]); }}>Clear</button>
                )}
              </div>

              <div className="order-items-list">
                {cartItems.length === 0 ? (
                  <div className="empty-state" style={{ padding: "2rem 1rem" }}>
                    <div className="empty-icon">🛒</div>
                    <p>Tap a menu item to start</p>
                  </div>
                ) : (
                  cartItems.map((item) => (
                    <div key={item.id} className="order-item">
                      <div className="qty-controls">
                        <button className="qty-btn" onClick={() => handleQtyChange(item.id, item.quantity - 1)}>−</button>
                        <span className="qty">{item.quantity}</span>
                        <button className="qty-btn" onClick={() => handleQtyChange(item.id, item.quantity + 1)}>+</button>
                      </div>
                      <div className="item-details">
                        <div className="name">{item.name}</div>
                        {item.notes && <div className="note">{item.notes}</div>}
                      </div>
                      <div className="item-total">${(item.price * item.quantity).toFixed(2)}</div>
                      <button className="remove-btn" onClick={() => handleRemoveItem(item.id)}>✕</button>
                    </div>
                  ))
                )}
              </div>

              {cartItems.length > 0 && (
                <>
                  <div className="order-summary">
                    <div className="summary-row"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                    <div className="summary-row"><span>Tax (10%)</span><span>${tax.toFixed(2)}</span></div>
                    <div className="summary-row total"><span>Total</span><span>${total.toFixed(2)}</span></div>
                  </div>
                  <div className="order-actions">
                    <button className="btn btn-primary btn-lg" onClick={() => setShowPayment(true)} disabled={isPending}>
                      💳 Pay ${total.toFixed(2)}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Payment Modal */}
          {showPayment && (
            <div className="modal-overlay" onClick={() => setShowPayment(false)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h3>Payment</h3>
                  <button className="btn btn-icon btn-ghost" onClick={() => setShowPayment(false)}>✕</button>
                </div>
                <div className="modal-body">
                  <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>Total Amount</div>
                    <div style={{ fontSize: "2.5rem", fontWeight: 700, color: "var(--accent)" }}>${total.toFixed(2)}</div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                    {["Cash", "Credit Card", "Debit Card", "E-Wallet"].map((method) => (
                      <button key={method} className="btn btn-secondary btn-lg" onClick={() => handlePayment(method)} style={{ padding: "1.25rem", flexDirection: "column", gap: "0.25rem" }}>
                        <span style={{ fontSize: "1.5rem" }}>{method === "Cash" ? "💵" : method === "Credit Card" ? "💳" : method === "Debit Card" ? "🏧" : "📱"}</span>
                        <span style={{ fontSize: "0.8rem" }}>{method}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
