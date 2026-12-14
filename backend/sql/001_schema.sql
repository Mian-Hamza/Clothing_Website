-- =========================================================
-- FUNOON DATABASE SCHEMA
-- =========================================================

-- ---------- USERS ----------
CREATE TABLE users (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name        VARCHAR(120) NOT NULL,
  email            VARCHAR(255) NOT NULL UNIQUE,
  password_hash    TEXT NOT NULL,
  phone            VARCHAR(30),
  role             VARCHAR(20) NOT NULL DEFAULT 'customer'
                   CHECK (role IN ('customer', 'admin')),
  avatar_url       TEXT,
  -- saved body measurements in cm, e.g. {"chest":96,"waist":82,"sleeve":63,"length":72}
  body_measurements JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_users_role ON users(role);

-- ---------- ADDRESSES ----------
CREATE TABLE addresses (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label        VARCHAR(40) NOT NULL DEFAULT 'Home',
  full_name    VARCHAR(120) NOT NULL,
  phone        VARCHAR(30) NOT NULL,
  line1        VARCHAR(255) NOT NULL,
  line2        VARCHAR(255),
  city         VARCHAR(100) NOT NULL,
  state        VARCHAR(100),
  postal_code  VARCHAR(20),
  country      VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
  is_default   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_addresses_user ON addresses(user_id);

-- ---------- CATEGORIES ----------
CREATE TABLE categories (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  slug        VARCHAR(120) NOT NULL UNIQUE,
  description TEXT,
  image_url   TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- PRODUCTS (the clothing articles) ----------
CREATE TABLE products (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id       BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  name              VARCHAR(200) NOT NULL,
  slug              VARCHAR(220) NOT NULL UNIQUE,
  description       TEXT,
  price             NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  compare_at_price  NUMERIC(10,2) CHECK (compare_at_price >= 0),  -- old price for "sale" display
  fabric            VARCHAR(150),
  fit_type          VARCHAR(20) NOT NULL DEFAULT 'regular'
                    CHECK (fit_type IN ('slim', 'regular', 'relaxed', 'oversized')),
  -- tells the try-on AI which part of the body the garment covers
  garment_category  VARCHAR(20) NOT NULL DEFAULT 'upper_body'
                    CHECK (garment_category IN ('upper_body', 'lower_body', 'dress', 'accessory')),
  tryon_enabled     BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured       BOOLEAN NOT NULL DEFAULT FALSE,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_active_featured ON products(is_active, is_featured);

-- ---------- PRODUCT IMAGES ----------
CREATE TABLE product_images (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  alt_text    VARCHAR(200),
  is_primary  BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_product_images_product ON product_images(product_id);

-- ---------- PRODUCT VARIANTS (size + color + stock) ----------
CREATE TABLE product_variants (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id     BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size           VARCHAR(20) NOT NULL,
  color          VARCHAR(50) NOT NULL DEFAULT 'Default',
  sku            VARCHAR(60) UNIQUE,
  stock          INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  price_override NUMERIC(10,2) CHECK (price_override >= 0),
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, size, color)
);
CREATE INDEX idx_variants_product ON product_variants(product_id);

-- ---------- SIZE CHARTS (used by the AI size advisor) ----------
-- A chart row belongs to a product (specific) OR a category (default fallback).
-- All measurements in cm, body measurements (not garment flat measurements).
CREATE TABLE size_charts (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id    BIGINT REFERENCES products(id) ON DELETE CASCADE,
  category_id   BIGINT REFERENCES categories(id) ON DELETE CASCADE,
  size_label    VARCHAR(20) NOT NULL,
  chest_cm      NUMERIC(5,1),
  waist_cm      NUMERIC(5,1),
  hip_cm        NUMERIC(5,1),
  shoulder_cm   NUMERIC(5,1),
  sleeve_cm     NUMERIC(5,1),
  length_cm     NUMERIC(5,1),
  inseam_cm     NUMERIC(5,1),
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_chart_owner CHECK (product_id IS NOT NULL OR category_id IS NOT NULL)
);
CREATE INDEX idx_size_charts_product ON size_charts(product_id);
CREATE INDEX idx_size_charts_category ON size_charts(category_id);

-- ---------- ORDERS ----------
CREATE TABLE orders (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_number     VARCHAR(30) NOT NULL UNIQUE,
  user_id          BIGINT REFERENCES users(id) ON DELETE SET NULL,
  status           VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','confirmed','processing','shipped','delivered','cancelled','returned')),
  payment_method   VARCHAR(20) NOT NULL DEFAULT 'cod'
                   CHECK (payment_method IN ('cod','card','bank_transfer')),
  payment_status   VARCHAR(20) NOT NULL DEFAULT 'unpaid'
                   CHECK (payment_status IN ('unpaid','paid','refunded','failed')),
  subtotal         NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0),
  shipping_fee     NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  discount         NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total            NUMERIC(10,2) NOT NULL CHECK (total >= 0),
  -- shipping details copied at order time
  ship_full_name   VARCHAR(120) NOT NULL,
  ship_phone       VARCHAR(30) NOT NULL,
  ship_line1       VARCHAR(255) NOT NULL,
  ship_line2       VARCHAR(255),
  ship_city        VARCHAR(100) NOT NULL,
  ship_state       VARCHAR(100),
  ship_postal_code VARCHAR(20),
  ship_country     VARCHAR(100) NOT NULL DEFAULT 'Pakistan',
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created ON orders(created_at);

-- ---------- ORDER ITEMS (snapshots of what was bought) ----------
CREATE TABLE order_items (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id      BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id    BIGINT REFERENCES products(id) ON DELETE SET NULL,
  variant_id    BIGINT REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name  VARCHAR(200) NOT NULL,
  size          VARCHAR(20) NOT NULL,
  color         VARCHAR(50) NOT NULL,
  image_url     TEXT,
  unit_price    NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity      INT NOT NULL CHECK (quantity > 0),
  line_total    NUMERIC(10,2) NOT NULL CHECK (line_total >= 0)
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- ---------- TRY-ON REQUESTS ----------
CREATE TABLE tryon_requests (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          BIGINT REFERENCES users(id) ON DELETE CASCADE,
  product_id       BIGINT REFERENCES products(id) ON DELETE CASCADE,
  person_image_url TEXT NOT NULL,
  result_image_url TEXT,
  status           VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','processing','completed','failed')),
  provider         VARCHAR(50),
  provider_job_id  VARCHAR(120),
  error_message    TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_tryon_user ON tryon_requests(user_id);
CREATE INDEX idx_tryon_product ON tryon_requests(product_id);

-- ---------- SIZE ADVICE LOGS ----------
CREATE TABLE size_advice_logs (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          BIGINT REFERENCES users(id) ON DELETE SET NULL,
  product_id       BIGINT REFERENCES products(id) ON DELETE SET NULL,
  measurements     JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommended_size VARCHAR(20),
  conversation     JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_size_logs_user ON size_advice_logs(user_id);
CREATE INDEX idx_size_logs_product ON size_advice_logs(product_id);