"use client";
import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import { getCategories, getMenuItems, createMenuItem, updateMenuItem, deleteMenuItem, toggleAvailability } from "@/actions/menu";
import type { Category, MenuItem } from "@/db/schema";

export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [editItem, setEditItem] = useState<MenuItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", price: "", categoryId: "", image: "" });

  useEffect(() => { load(); }, []);

  async function load() {
    setCategories(await getCategories());
    setItems(await getMenuItems());
  }

  function openNew() {
    setEditItem(null);
    setForm({ name: "", description: "", price: "", categoryId: categories[0]?.id.toString() || "", image: "" });
    setShowForm(true);
  }

  function openEdit(item: MenuItem) {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || "", price: item.price.toString(), categoryId: item.categoryId.toString(), image: item.image || "" });
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const data = { name: form.name, description: form.description || undefined, price: parseFloat(form.price), categoryId: parseInt(form.categoryId), image: form.image || undefined };
    if (editItem) {
      await updateMenuItem(editItem.id, data);
    } else {
      await createMenuItem(data);
    }
    setShowForm(false);
    load();
  }

  async function handleDelete(id: number) {
    if (confirm("Delete this item?")) {
      await deleteMenuItem(id);
      load();
    }
  }

  async function handleToggle(id: number) {
    await toggleAvailability(id);
    load();
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        <div className="page-container">
          <div className="page-header">
            <div>
              <h2>Menu Management</h2>
              <p className="subtitle">Manage your restaurant menu items</p>
            </div>
            <button className="btn btn-primary" onClick={openNew}>+ Add Item</button>
          </div>

          <div className="card" style={{ overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Item", "Category", "Price", "Status", "Actions"].map(h => (
                    <th key={h} style={{ padding: "0.85rem 1rem", textAlign: "left", fontSize: "0.75rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const cat = categories.find(c => c.id === item.categoryId);
                  return (
                    <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                          <div style={{ width: 40, height: 40, borderRadius: "var(--radius-sm)", background: "var(--bg-elevated)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", overflow: "hidden", flexShrink: 0 }}>
                            {item.image ? <img src={item.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : cat?.icon || "🍽️"}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{item.name}</div>
                            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{item.description}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "0.85rem 1rem", fontSize: "0.85rem" }}>{cat?.icon} {cat?.name}</td>
                      <td style={{ padding: "0.85rem 1rem", fontWeight: 600, color: "var(--accent)" }}>${item.price.toFixed(2)}</td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <button onClick={() => handleToggle(item.id)} className={`status-badge ${item.isAvailable ? "completed" : "cancelled"}`} style={{ cursor: "pointer", border: "none" }}>
                          {item.isAvailable ? "Available" : "Unavailable"}
                        </button>
                      </td>
                      <td style={{ padding: "0.85rem 1rem" }}>
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                          <button className="btn btn-sm btn-ghost" onClick={() => openEdit(item)}>✏️</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(item.id)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {showForm && (
            <div className="modal-overlay" onClick={() => setShowForm(false)}>
              <div className="modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                  <h3>{editItem ? "Edit Item" : "Add New Item"}</h3>
                  <button className="btn btn-icon btn-ghost" onClick={() => setShowForm(false)}>✕</button>
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div className="input-group">
                      <label>Name</label>
                      <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                    </div>
                    <div className="input-group">
                      <label>Description</label>
                      <input className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div className="input-group">
                        <label>Price ($)</label>
                        <input className="input" type="number" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required />
                      </div>
                      <div className="input-group">
                        <label>Category</label>
                        <select className="select" value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })} required>
                          {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">{editItem ? "Update" : "Create"}</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
