import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { categories, menuItems, tables } from "./schema";
import path from "path";
import { readFileSync } from "fs";

const dbPath = path.join(process.cwd(), "aurum-pos.db");
const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
const db = drizzle(sqlite);

// Apply migrations
const migrationsPath = path.join(process.cwd(), "drizzle");
try {
  const files = require("fs").readdirSync(migrationsPath).filter((f: string) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = readFileSync(path.join(migrationsPath, file), "utf-8");
    sqlite.exec(sql);
  }
  console.log("✅ Migrations applied");
} catch (e) {
  console.log("⚠️ No migrations found, creating tables directly...");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT '🍽️',
      color TEXT NOT NULL DEFAULT '#c8a45e',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image TEXT,
      is_available INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      number INTEGER NOT NULL UNIQUE,
      name TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 4,
      status TEXT NOT NULL DEFAULT 'available',
      zone TEXT NOT NULL DEFAULT 'Main'
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_id INTEGER REFERENCES tables(id),
      order_number TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      subtotal REAL NOT NULL DEFAULT 0,
      tax REAL NOT NULL DEFAULT 0,
      discount REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      payment_method TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id),
      menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      price REAL NOT NULL,
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'pending'
    );
  `);
  console.log("✅ Tables created directly");
}

// Seed categories
const catData = [
  { name: "Appetizers", icon: "🥗", color: "#4ade80", sortOrder: 1 },
  { name: "Main Course", icon: "🥩", color: "#f97316", sortOrder: 2 },
  { name: "Seafood", icon: "🦐", color: "#38bdf8", sortOrder: 3 },
  { name: "Pasta", icon: "🍝", color: "#eab308", sortOrder: 4 },
  { name: "Desserts", icon: "🍰", color: "#f472b6", sortOrder: 5 },
  { name: "Beverages", icon: "🍷", color: "#a78bfa", sortOrder: 6 },
];

// Check if already seeded
const existing = sqlite.prepare("SELECT COUNT(*) as count FROM categories").get() as { count: number };
if (existing.count > 0) {
  console.log("⚠️ Database already seeded. Skipping...");
  process.exit(0);
}

for (const cat of catData) {
  db.insert(categories).values(cat).run();
}
console.log("✅ Categories seeded");

// Seed menu items
const menuData = [
  { categoryId: 1, name: "Caesar Salad", description: "Crispy romaine, aged parmesan, anchovy dressing", price: 18, image: "/images/dish-salmon.png" },
  { categoryId: 1, name: "Beef Carpaccio", description: "Thinly sliced raw beef, truffle oil, arugula", price: 24, image: "/images/dish-steak.png" },
  { categoryId: 1, name: "Burrata", description: "Fresh burrata, heirloom tomatoes, basil oil", price: 22, image: null },
  { categoryId: 2, name: "Wagyu A5 Tenderloin", description: "Japanese wagyu, truffle jus, garlic purée", price: 128, image: "/images/dish-steak.png" },
  { categoryId: 2, name: "Rack of Lamb", description: "Herb-crusted lamb, rosemary jus, roasted vegetables", price: 86, image: null },
  { categoryId: 2, name: "Duck Confit", description: "Slow-cooked duck leg, cherry reduction, mashed potato", price: 72, image: null },
  { categoryId: 3, name: "Pan-Seared Salmon", description: "Wild-caught salmon, citrus beurre blanc, asparagus", price: 86, image: "/images/dish-salmon.png" },
  { categoryId: 3, name: "Grilled Lobster", description: "Whole Maine lobster, garlic butter, seasonal greens", price: 145, image: null },
  { categoryId: 3, name: "Seared Scallops", description: "Day-boat scallops, cauliflower purée, caviar", price: 68, image: null },
  { categoryId: 4, name: "Truffle Tagliatelle", description: "Handmade pasta, black truffle, pecorino cream", price: 52, image: null },
  { categoryId: 4, name: "Lobster Linguine", description: "Fresh linguine, half lobster, tomato bisque", price: 78, image: null },
  { categoryId: 5, name: "Chocolate Fondant", description: "Dark chocolate lava cake, gold leaf, raspberry coulis", price: 42, image: "/images/dish-dessert.png" },
  { categoryId: 5, name: "Crème Brûlée", description: "Tahitian vanilla bean, caramelized sugar", price: 28, image: null },
  { categoryId: 5, name: "Tiramisu", description: "Classic Italian, mascarpone, espresso-soaked ladyfingers", price: 32, image: null },
  { categoryId: 6, name: "Espresso", description: "Double shot, single origin", price: 8, image: null },
  { categoryId: 6, name: "House Red Wine", description: "Château Margaux, 2018", price: 45, image: null },
  { categoryId: 6, name: "Sparkling Water", description: "San Pellegrino, 750ml", price: 12, image: null },
  { categoryId: 6, name: "Fresh Orange Juice", description: "Freshly squeezed, seasonal oranges", price: 14, image: null },
];

for (const item of menuData) {
  db.insert(menuItems).values(item).run();
}
console.log("✅ Menu items seeded");

// Seed tables
const tableData = [
  { number: 1, name: "Table 1", capacity: 2, status: "available" as const, zone: "Window" },
  { number: 2, name: "Table 2", capacity: 2, status: "available" as const, zone: "Window" },
  { number: 3, name: "Table 3", capacity: 4, status: "available" as const, zone: "Main" },
  { number: 4, name: "Table 4", capacity: 4, status: "available" as const, zone: "Main" },
  { number: 5, name: "Table 5", capacity: 4, status: "available" as const, zone: "Main" },
  { number: 6, name: "Table 6", capacity: 6, status: "available" as const, zone: "Main" },
  { number: 7, name: "Table 7", capacity: 6, status: "available" as const, zone: "Patio" },
  { number: 8, name: "Table 8", capacity: 8, status: "available" as const, zone: "Patio" },
  { number: 9, name: "VIP 1", capacity: 4, status: "available" as const, zone: "VIP" },
  { number: 10, name: "VIP 2", capacity: 8, status: "available" as const, zone: "VIP" },
];

for (const table of tableData) {
  db.insert(tables).values(table).run();
}
console.log("✅ Tables seeded");
console.log("🎉 Database seeded successfully!");
process.exit(0);
