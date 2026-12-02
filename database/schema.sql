-- Full schema for mamar_shop.
-- Safe to re-run on an empty database (uses IF NOT EXISTS).

CREATE DATABASE IF NOT EXISTS mamar_shop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mamar_shop;

-- -------------------------------------------------------
-- admins
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id            INT          NOT NULL AUTO_INCREMENT,
  username      VARCHAR(50)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- products
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id                   INT          NOT NULL AUTO_INCREMENT,
  slug                 VARCHAR(120) NOT NULL,
  title                VARCHAR(200) NOT NULL,
  description          TEXT         NOT NULL,
  fabric               VARCHAR(200) NULL,
  regular_price        INT          NOT NULL,
  offer_price          INT          NOT NULL,
  inside_dhaka_charge  INT          NOT NULL DEFAULT 70,
  outside_dhaka_charge INT          NOT NULL DEFAULT 130,
  sizes                JSON         NOT NULL,
  image_urls           JSON         NOT NULL,
  size_chart           TEXT         NULL,
  is_active            TINYINT(1)   NOT NULL DEFAULT 1,
  created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- orders
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id              INT          NOT NULL AUTO_INCREMENT,
  order_number    VARCHAR(20)  NULL,
  product_id      INT          NOT NULL,
  product_title   VARCHAR(200) NOT NULL,
  unit_price      INT          NOT NULL,
  quantity        INT          NOT NULL,
  selected_size   VARCHAR(200) NOT NULL,  -- e.g. "M×1, L×2" for multi-size orders
  delivery_area   ENUM('inside_dhaka','outside_dhaka') NOT NULL,
  delivery_charge INT          NOT NULL,
  total_amount    INT          NOT NULL,
  customer_name   VARCHAR(100) NOT NULL,
  phone           VARCHAR(11)  NOT NULL,
  address         TEXT         NOT NULL,
  notes           TEXT         NULL,
  source          ENUM('facebook','tiktok','direct') NOT NULL DEFAULT 'direct',
  status          ENUM('pending','confirmed','shipped','delivered','returned','cancelled') NOT NULL DEFAULT 'pending',
  ip              VARCHAR(45)  NOT NULL DEFAULT '',
  user_agent      VARCHAR(255) NOT NULL DEFAULT '',
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_order_number (order_number),
  CONSTRAINT fk_orders_product FOREIGN KEY (product_id) REFERENCES products (id),
  INDEX idx_orders_created_at          (created_at),
  INDEX idx_orders_source_created_at   (source, created_at),
  INDEX idx_orders_status              (status),
  INDEX idx_orders_phone_created_at    (phone, created_at),
  INDEX idx_orders_ip_created_at       (ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- login_attempts  (tracks failed logins per IP)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_attempts (
  id           INT        NOT NULL AUTO_INCREMENT,
  ip           VARCHAR(45) NOT NULL,
  attempted_at DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_login_attempts_ip_time (ip, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
