"use server";
import { db } from "@/db";
import { tables } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function getTables() {
  return db.select().from(tables).orderBy(tables.number).all();
}

export async function updateTableStatus(id: number, status: "available" | "occupied" | "reserved" | "cleaning") {
  db.update(tables).set({ status }).where(eq(tables.id, id)).run();
}

export async function createTable(data: { number: number; name: string; capacity: number; zone: string }) {
  return db.insert(tables).values(data).returning().get();
}
