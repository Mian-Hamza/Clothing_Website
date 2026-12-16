import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

const adminEmail = process.env.ADMIN_EMAIL || "admin@funoon.com";
const adminPassword = process.env.ADMIN_PASSWORD || "Admin@12345";
const adminName = process.env.ADMIN_NAME || "Funoon Admin";

// Body measurements in cm
const menTopChart = [
  { size: "S",  chest: 92,  waist: 80, shoulder: 43, sleeve: 62.0, length: 70 },
  { size: "M",  chest: 98,  waist: 86, shoulder: 45, sleeve: 63.5, length: 72 },
  { size: "L",  chest: 104, waist: 92, shoulder: 47, sleeve: 65.0, length: 74 },
  { size: "XL", chest: 110, waist: 98, shoulder: 49, sleeve: 66.5, length: 76 },
];

const womenChart = [
  { size: "XS", chest: 82, waist: 64, hip: 90,  shoulder: 36, sleeve: 57.0, length: 95 },
  { size: "S",  chest: 88, waist: 70, hip: 96,  shoulder: 38, sleeve: 58.0, length: 97 },
  { size: "M",  chest: 94, waist: 76, hip: 102, shoulder: 40, sleeve: 59.0, length: 99 },
  { size: "L",  chest: 100, waist: 82, hip: 108, shoulder: 42, sleeve: 60.0, length: 101 },
];

const img = (text) =>
  `https://placehold.co/800x1000/F5F0E8/171717?text=${encodeURIComponent(text)}`;

const sampleProducts = [
  {
    category: "men",
    name: "Classic Linen Shirt",
    slug: "classic-linen-shirt",
    description: "A breathable linen shirt with a clean collar. Perfect for everyday elegance.",
    price: 4500, compare: 5500, fabric: "100% Linen", fit: "regular", garment: "upper_body",
    featured: true, colors: ["Sand", "White"], chart: menTopChart,
  },
  {
    category: "men",
    name: "Charcoal Kurta",
    slug: "charcoal-kurta",
    description: "A modern kurta in deep charcoal with subtle stitching details.",
    price: 6200, compare: null, fabric: "Cotton Blend", fit: "relaxed", garment: "upper_body",
    featured: true, colors: ["Charcoal"], chart: menTopChart,
  },
  {
    category: "women",
    name: "Sand Embroidered Kurti",
    slug: "sand-embroidered-kurti",
    description: "Soft sand tone kurti with delicate hand embroidery on the neckline.",
    price: 5800, compare: 6800, fabric: "Lawn", fit: "regular", garment: "upper_body",
    featured: true, colors: ["Sand", "Beige"], chart: womenChart,
  },
  {
    category: "women",
    name: "Ivory Flowy Dress",
    slug: "ivory-flowy-dress",
    description: "A lightweight ivory dress with a graceful drape.",
    price: 8900, compare: null, fabric: "Chiffon", fit: "relaxed", garment: "dress",
    featured: false, colors: ["Ivory"], chart: womenChart,
  },
];

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // ----- Admin -----
    const hash = await bcrypt.hash(adminPassword, 12);
    await client.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO NOTHING`,
      [adminName, adminEmail.toLowerCase(), hash]
    );
    console.log(`Admin ready: ${adminEmail}`);

    // ----- Categories -----
    const categories = [
      { name: "Men", slug: "men", description: "Shirts, kurtas and more for men." },
      { name: "Women", slug: "women", description: "Kurtis, dresses and more for women." },
      { name: "Accessories", slug: "accessories", description: "Finish the look." },
    ];
    const catIds = {};
    for (const c of categories) {
      const { rows } = await client.query(
        `INSERT INTO categories (name, slug, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [c.name, c.slug, c.description]
      );
      catIds[c.slug] = rows[0].id;
    }
    console.log("Categories ready");

    // ----- Sample products (only if table is empty and not disabled) -----
    const { rows: countRows } = await client.query("SELECT COUNT(*)::int AS n FROM products");
    if (countRows[0].n === 0 && process.env.SEED_SAMPLE_PRODUCTS !== "false") {
      for (const p of sampleProducts) {
        const { rows } = await client.query(
          `INSERT INTO products
             (category_id, name, slug, description, price, compare_at_price,
              fabric, fit_type, garment_category, is_featured)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           RETURNING id`,
          [catIds[p.category], p.name, p.slug, p.description, p.price, p.compare,
           p.fabric, p.fit, p.garment, p.featured]
        );
        const productId = rows[0].id;

        // Images
        await client.query(
          `INSERT INTO product_images (product_id, url, alt_text, is_primary, sort_order)
           VALUES ($1, $2, $3, TRUE, 0), ($1, $4, $3, FALSE, 1)`,
          [productId, img(p.name), p.name, img(`${p.name} - Back`)]
        );

        // Variants: every size x color
        for (const row of p.chart) {
          for (const color of p.colors) {
            const sku = `${p.slug}-${row.size}-${color}`.toUpperCase().replace(/\s+/g, "");
            await client.query(
              `INSERT INTO product_variants (product_id, size, color, sku, stock)
               VALUES ($1, $2, $3, $4, $5)`,
              [productId, row.size, color, sku, 15]
            );
          }
        }

        // Size chart
        let order = 0;
        for (const row of p.chart) {
          await client.query(
            `INSERT INTO size_charts
               (product_id, size_label, chest_cm, waist_cm, hip_cm,
                shoulder_cm, sleeve_cm, length_cm, sort_order)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [productId, row.size, row.chest, row.waist, row.hip ?? null,
             row.shoulder, row.sleeve, row.length, order++]
          );
        }
      }
      console.log("Sample products ready");
    } else {
      console.log("Skipping sample products (already exist or disabled)");
    }

    await client.query("COMMIT");
    console.log("Seeding complete");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Seed failed:", err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
};

seed().catch((err) => {
  console.error("Seed failed:", err.message || err);
  process.exit(1);
});