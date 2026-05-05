"use server";
import { db } from "@/db";
import { orders, orderItems, tables, menuItems } from "@/db/schema";
import { eq, desc, sql, and, gte } from "drizzle-orm";

export async function createOrder(tableId: number | null) {
  const orderNum = `ORD-${Date.now().toString(36).toUpperCase()}`;
  const result = db.insert(orders).values({
    tableId,
    orderNumber: orderNum,
    status: "open",
  }).returning().get();

  if (tableId) {
    db.update(tables).set({ status: "occupied" }).where(eq(tables.id, tableId)).run();
  }
  return result;
}

export async function addItemToOrder(orderId: number, menuItemId: number, quantity: number = 1, notes?: string) {
  const item = db.select().from(menuItems).where(eq(menuItems.id, menuItemId)).get();
  if (!item) throw new Error("Menu item not found");

  const existing = db.select().from(orderItems)
    .where(and(eq(orderItems.orderId, orderId), eq(orderItems.menuItemId, menuItemId)))
    .get();

  if (existing) {
    db.update(orderItems).set({ quantity: existing.quantity + quantity }).where(eq(orderItems.id, existing.id)).run();
  } else {
    db.insert(orderItems).values({
      orderId, menuItemId, name: item.name, quantity, price: item.price, notes,
    }).run();
  }
  await recalculateOrder(orderId);
}

export async function updateItemQuantity(orderItemId: number, quantity: number) {
  const item = db.select().from(orderItems).where(eq(orderItems.id, orderItemId)).get();
  if (!item) return;
  if (quantity <= 0) {
    db.delete(orderItems).where(eq(orderItems.id, orderItemId)).run();
  } else {
    db.update(orderItems).set({ quantity }).where(eq(orderItems.id, orderItemId)).run();
  }
  await recalculateOrder(item.orderId);
}

export async function removeOrderItem(orderItemId: number) {
  const item = db.select().from(orderItems).where(eq(orderItems.id, orderItemId)).get();
  if (!item) return;
  db.delete(orderItems).where(eq(orderItems.id, orderItemId)).run();
  await recalculateOrder(item.orderId);
}

async function recalculateOrder(orderId: number) {
  const items = db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).all();
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const tax = subtotal * 0.1;
  const total = subtotal + tax;
  db.update(orders).set({ subtotal, tax, total }).where(eq(orders.id, orderId)).run();
}

export async function completeOrder(orderId: number, paymentMethod: string) {
  const order = db.select().from(orders).where(eq(orders.id, orderId)).get();
  if (!order) throw new Error("Order not found");

  db.update(orders).set({
    status: "completed",
    paymentMethod,
    completedAt: new Date().toISOString(),
  }).where(eq(orders.id, orderId)).run();

  if (order.tableId) {
    db.update(tables).set({ status: "cleaning" }).where(eq(tables.id, order.tableId)).run();
  }
}

export async function updateOrderItemStatus(orderItemId: number, status: "pending" | "preparing" | "ready" | "served") {
  db.update(orderItems).set({ status }).where(eq(orderItems.id, orderItemId)).run();
}

export async function getOrders(statusFilter?: string) {
  if (statusFilter) {
    return db.select().from(orders).where(eq(orders.status, statusFilter)).orderBy(desc(orders.createdAt)).all();
  }
  return db.select().from(orders).orderBy(desc(orders.createdAt)).all();
}

export async function getOrderWithItems(orderId: number) {
  const order = db.select().from(orders).where(eq(orders.id, orderId)).get();
  const items = db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).all();
  return { order, items };
}

export async function getActiveOrders() {
  return db.select().from(orders)
    .where(sql`${orders.status} IN ('open', 'in_progress')`)
    .orderBy(desc(orders.createdAt)).all();
}

export async function getActiveOrdersWithItems() {
  const activeOrders = await getActiveOrders();
  const result = [];
  for (const order of activeOrders) {
    const items = db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).all();
    const table = order.tableId
      ? db.select().from(tables).where(eq(tables.id, order.tableId)).get()
      : null;
    result.push({ ...order, items, table });
  }
  return result;
}

export async function getTodayStats() {
  const today = new Date().toISOString().split("T")[0];
  const todayOrders = db.select().from(orders)
    .where(and(gte(orders.createdAt, today), eq(orders.status, "completed"))).all();
  const allActive = db.select().from(orders)
    .where(sql`${orders.status} IN ('open', 'in_progress')`).all();
  const occupiedTables = db.select().from(tables).where(eq(tables.status, "occupied")).all();

  const totalRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
  const avgBill = todayOrders.length > 0 ? totalRevenue / todayOrders.length : 0;

  return {
    totalRevenue,
    completedOrders: todayOrders.length,
    activeOrders: allActive.length,
    occupiedTables: occupiedTables.length,
    avgBill,
  };
}
