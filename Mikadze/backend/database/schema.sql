-- MIKADZE demo database schema
-- The database itself is created automatically by scripts/runSqlFile.js
-- using DB_NAME from .env.

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `order_requests`;
DROP TABLE IF EXISTS `store_settings`;
DROP TABLE IF EXISTS `content_pages`;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `order_items`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `payment_attempts`;
DROP TABLE IF EXISTS `checkout_items`;
DROP TABLE IF EXISTS `checkout_sessions`;
DROP TABLE IF EXISTS `product_images`;
DROP TABLE IF EXISTS `product_variants`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `delivery_options`;
DROP TABLE IF EXISTS `collections`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `admins`;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE `admins` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `singleton_key` tinyint GENERATED ALWAYS AS (1) STORED,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `last_login_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_email` (`email`),
  UNIQUE KEY `uq_admins_singleton` (`singleton_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_en` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_ka` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`),
  KEY `idx_categories_active_sort` (`is_active`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `collections` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_en` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_ka` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `short_description_en` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `short_description_ka` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `story_en` mediumtext COLLATE utf8mb4_unicode_ci,
  `story_ka` mediumtext COLLATE utf8mb4_unicode_ci,
  `cover_image_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_featured_home` tinyint(1) NOT NULL DEFAULT '0',
  `is_featured_nav` tinyint(1) NOT NULL DEFAULT '0',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_collections_slug` (`slug`),
  KEY `idx_collections_active_sort` (`is_active`,`sort_order`),
  KEY `idx_collections_featured_home` (`is_active`,`is_featured_home`,`sort_order`),
  KEY `idx_collections_featured_nav` (`is_active`,`is_featured_nav`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `delivery_options` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name_en` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_ka` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description_en` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description_ka` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `price_gel` decimal(10,2) NOT NULL DEFAULT '0.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_delivery_options_active_sort` (`is_active`,`sort_order`),
  CONSTRAINT `chk_delivery_options_price_non_negative` CHECK ((`price_gel` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `products` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name_ka` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description_en` text COLLATE utf8mb4_unicode_ci,
  `description_ka` text COLLATE utf8mb4_unicode_ci,
  `category_id` bigint unsigned NOT NULL,
  `collection_id` bigint unsigned DEFAULT NULL,
  `base_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` int NOT NULL DEFAULT '0',
  `seo_title_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `seo_title_ka` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `seo_description_en` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `seo_description_ka` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_slug` (`slug`),
  KEY `idx_products_category` (`category_id`),
  KEY `idx_products_active_sort` (`is_active`,`sort_order`),
  KEY `idx_products_collection` (`collection_id`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_products_collection` FOREIGN KEY (`collection_id`) REFERENCES `collections` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `product_variants` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `color_key` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `color_name_en` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `color_name_ka` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `color_hex` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `size` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `stock_quantity` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_variants_product_color_size` (`product_id`,`color_key`,`size`),
  KEY `idx_variants_product_active` (`product_id`,`is_active`),
  KEY `idx_variants_color` (`color_key`),
  CONSTRAINT `fk_variants_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_variants_price_nonnegative` CHECK ((`price` >= 0)),
  CONSTRAINT `chk_variants_stock_nonnegative` CHECK ((`stock_quantity` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `product_images` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `product_id` bigint unsigned NOT NULL,
  `url` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_type` enum('standard','card_cover') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'standard',
  `color_key` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'all',
  `alt_text_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `alt_text_ka` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_images_product_type_color_sort` (`product_id`,`image_type`,`color_key`,`sort_order`),
  KEY `idx_images_active` (`is_active`),
  CONSTRAINT `fk_images_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `checkout_sessions` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `public_token` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_phone` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customer_language` enum('en','ka') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ka',
  `shipping_city` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `shipping_address` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_note` text COLLATE utf8mb4_unicode_ci,
  `delivery_option_id` bigint unsigned NOT NULL,
  `delivery_name_en_snapshot` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `delivery_name_ka_snapshot` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `delivery_price_gel` decimal(10,2) NOT NULL DEFAULT '0.00',
  `subtotal_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `currency` enum('GEL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'GEL',
  `status` enum('pending','paid','declined','expired') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `expires_at` datetime NOT NULL,
  `stock_reserved_at` datetime DEFAULT NULL,
  `stock_released_at` datetime DEFAULT NULL,
  `paid_at` datetime DEFAULT NULL,
  `declined_at` datetime DEFAULT NULL,
  `expired_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_checkout_sessions_public_token` (`public_token`),
  KEY `idx_checkout_sessions_status_expires` (`status`,`expires_at`),
  KEY `idx_checkout_sessions_customer_phone` (`customer_phone`),
  KEY `idx_checkout_sessions_delivery_option` (`delivery_option_id`),
  CONSTRAINT `fk_checkout_sessions_delivery_option` FOREIGN KEY (`delivery_option_id`) REFERENCES `delivery_options` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_checkout_sessions_delivery_price_nonnegative` CHECK ((`delivery_price_gel` >= 0)),
  CONSTRAINT `chk_checkout_sessions_discount_nonnegative` CHECK ((`discount_amount` >= 0)),
  CONSTRAINT `chk_checkout_sessions_subtotal_nonnegative` CHECK ((`subtotal_amount` >= 0)),
  CONSTRAINT `chk_checkout_sessions_total_nonnegative` CHECK ((`total_amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `checkout_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `checkout_session_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned DEFAULT NULL,
  `variant_id` bigint unsigned DEFAULT NULL,
  `product_name_en_snapshot` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_name_ka_snapshot` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_slug_snapshot` varchar(180) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `color_name_en_snapshot` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `color_name_ka_snapshot` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `color_key_snapshot` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `color_hex_snapshot` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `size_snapshot` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quantity` int NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `line_total` decimal(10,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_checkout_items_session` (`checkout_session_id`),
  KEY `idx_checkout_items_product` (`product_id`),
  KEY `idx_checkout_items_variant` (`variant_id`),
  KEY `idx_checkout_items_session_variant` (`checkout_session_id`,`variant_id`),
  CONSTRAINT `fk_checkout_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_checkout_items_session` FOREIGN KEY (`checkout_session_id`) REFERENCES `checkout_sessions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_checkout_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_checkout_items_line_total_nonnegative` CHECK ((`line_total` >= 0)),
  CONSTRAINT `chk_checkout_items_quantity_positive` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_checkout_items_unit_price_nonnegative` CHECK ((`unit_price` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `payment_attempts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `checkout_session_id` bigint unsigned NOT NULL,
  `provider` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'demo',
  `provider_payment_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('pending','succeeded','declined','expired') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `currency` enum('GEL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'GEL',
  `redirect_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `raw_request_json` json DEFAULT NULL,
  `raw_response_json` json DEFAULT NULL,
  `succeeded_at` datetime DEFAULT NULL,
  `declined_at` datetime DEFAULT NULL,
  `expired_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payment_attempts_provider_payment_id` (`provider`,`provider_payment_id`),
  KEY `idx_payment_attempts_checkout` (`checkout_session_id`),
  KEY `idx_payment_attempts_status` (`status`),
  KEY `idx_payment_attempts_provider_payment_id` (`provider_payment_id`),
  CONSTRAINT `fk_payment_attempts_checkout` FOREIGN KEY (`checkout_session_id`) REFERENCES `checkout_sessions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_payment_attempts_amount_nonnegative` CHECK ((`amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `orders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_number` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `public_token` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `checkout_session_id` bigint unsigned DEFAULT NULL,
  `payment_attempt_id` bigint unsigned DEFAULT NULL,
  `customer_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_phone` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customer_language` enum('en','ka') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ka',
  `shipping_city` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `shipping_address` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `shipping_method` enum('courier','pickup','other') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'courier',
  `shipping_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `delivery_option_id` bigint unsigned DEFAULT NULL,
  `delivery_name_en_snapshot` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `delivery_name_ka_snapshot` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `delivery_price_gel` decimal(10,2) NOT NULL DEFAULT '0.00',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `subtotal_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `discount_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `currency` enum('GEL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'GEL',
  `payment_method` enum('demo') NOT NULL DEFAULT 'demo',
  `payment_status` enum('pending','paid','failed','cancelled','refunded') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `order_status` enum('new','confirmed','processing','shipped','delivered','cancelled','returned') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'new',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_order_number` (`order_number`),
  UNIQUE KEY `uq_orders_public_token` (`public_token`),
  UNIQUE KEY `uq_orders_checkout_session` (`checkout_session_id`),
  UNIQUE KEY `uq_orders_payment_attempt` (`payment_attempt_id`),
  KEY `idx_orders_created` (`created_at`),
  KEY `idx_orders_status` (`order_status`),
  KEY `idx_orders_payment_status` (`payment_status`),
  KEY `idx_orders_customer_phone` (`customer_phone`),
  KEY `idx_orders_delivery_option` (`delivery_option_id`),
  CONSTRAINT `fk_orders_checkout_session` FOREIGN KEY (`checkout_session_id`) REFERENCES `checkout_sessions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_delivery_option` FOREIGN KEY (`delivery_option_id`) REFERENCES `delivery_options` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_payment_attempt` FOREIGN KEY (`payment_attempt_id`) REFERENCES `payment_attempts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_orders_delivery_price_nonnegative` CHECK ((`delivery_price_gel` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `order_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned DEFAULT NULL,
  `variant_id` bigint unsigned DEFAULT NULL,
  `product_name_en_snapshot` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `product_name_ka_snapshot` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `color_name_en_snapshot` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `color_name_ka_snapshot` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `size_snapshot` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quantity` int NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `line_total` decimal(10,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  KEY `idx_order_items_product` (`product_id`),
  KEY `idx_order_items_variant` (`variant_id`),
  KEY `idx_order_items_order_variant` (`order_id`,`variant_id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_order_items_line_total_nonnegative` CHECK ((`line_total` >= 0)),
  CONSTRAINT `chk_order_items_quantity_positive` CHECK ((`quantity` > 0)),
  CONSTRAINT `chk_order_items_unit_price_nonnegative` CHECK ((`unit_price` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `payments` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `provider` enum('demo') NOT NULL DEFAULT 'demo',
  `provider_payment_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('pending','paid','failed','cancelled','refunded') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `currency` enum('GEL') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'GEL',
  `redirect_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `raw_request_json` json DEFAULT NULL,
  `raw_response_json` json DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_provider_payment_id` (`provider`,`provider_payment_id`),
  KEY `idx_payments_order` (`order_id`),
  KEY `idx_payments_provider_payment_id` (`provider_payment_id`),
  KEY `idx_payments_status` (`status`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_payments_amount_nonnegative` CHECK ((`amount` >= 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `content_pages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `slug` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title_en` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title_ka` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body_en` mediumtext COLLATE utf8mb4_unicode_ci,
  `body_ka` mediumtext COLLATE utf8mb4_unicode_ci,
  `meta_title_en` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `meta_title_ka` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `meta_description_en` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `meta_description_ka` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_published` tinyint(1) NOT NULL DEFAULT '0',
  `show_in_footer` tinyint(1) NOT NULL DEFAULT '0',
  `show_in_menu` tinyint(1) NOT NULL DEFAULT '0',
  `show_in_checkout` tinyint(1) NOT NULL DEFAULT '0',
  `requires_owner_review` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_content_pages_slug` (`slug`),
  KEY `idx_content_pages_published_footer_sort` (`is_published`,`show_in_footer`,`sort_order`),
  KEY `idx_content_pages_published_menu_sort` (`is_published`,`show_in_menu`,`sort_order`),
  KEY `idx_content_pages_checkout_sort` (`is_published`,`show_in_checkout`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `store_settings` (
  `id` tinyint unsigned NOT NULL,
  `store_name_en` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `store_name_ka` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address_en` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address_ka` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `instagram_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `facebook_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tiktok_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `footer_text_en` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `footer_text_ka` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `chk_store_settings_single_row` CHECK ((`id` = 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `order_requests` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `request_type` enum('cancellation','return') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `customer_reason` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `admin_response` text COLLATE utf8mb4_unicode_ci,
  `reviewed_by_admin_id` bigint unsigned DEFAULT NULL,
  `requested_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_order_requests_order` (`order_id`),
  KEY `idx_order_requests_status` (`status`),
  KEY `idx_order_requests_type_status` (`request_type`,`status`),
  KEY `idx_order_requests_reviewed_by_admin` (`reviewed_by_admin_id`),
  KEY `idx_order_requests_order_type_status` (`order_id`,`request_type`,`status`),
  CONSTRAINT `fk_order_requests_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

