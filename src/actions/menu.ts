"use server";
import { db } from "@/db";
import { menuItems, categories } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function getCategories() {
  return db.select().from(categories).orderBy(categories.sortOrder).all();
}

export async function getMenuItems() {
  return db.select().from(menuItems).orderBy(menuItems.categoryId).all();
}

export async function getMenuItemsByCategory(categoryId: number) {
  return db.select().from(menuItems)
    .where(eq(menuItems.categoryId, categoryId)).all();
}

export async function createMenuItem(data: {
  categoryId: number; name: string; description?: string;
  price: number; image?: string;
}) {
  return db.insert(menuItems).values(data).returning().get();
}

export async function updateMenuItem(id: number, data: {
  name?: string; description?: string; price?: number;
  categoryId?: number; image?: string; isAvailable?: boolean;
}) {
  return db.update(menuItems).set(data).where(eq(menuItems.id, id)).returning().get();
}

export async function deleteMenuItem(id: number) {
  db.delete(menuItems).where(eq(menuItems.id, id)).run();
}

export async function toggleAvailability(id: number) {
  const item = db.select().from(menuItems).where(eq(menuItems.id, id)).get();
  if (!item) return;
  db.update(menuItems).set({ isAvailable: !item.isAvailable }).where(eq(menuItems.id, id)).run();
}
