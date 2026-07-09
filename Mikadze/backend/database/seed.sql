
SET NAMES utf8mb4;



INSERT INTO categories (
  id,
  slug,
  name_en,
  name_ka,
  is_active,
  sort_order
)
VALUES
  (1, 't-shirts', 'T-Shirts', 'მაისურები', 1, 10),
  (2, 'hoodies', 'Hoodies', 'ჰუდები', 1, 24),
  (3, 'accessories', 'Accessories', 'აქსესუარები', 1, 30),
  (4, 'cases', 'Cases', 'ქეისები', 1, 40),
  (5, 'socks', 'Socks', 'წინდები', 1, 29),
  (6, 'sweatshirt', 'Sweatshirt', 'სვიტრი', 1, 20),
  (7, 'jacket', 'Jacket', 'ჟაკეტი', 1, 26)
ON DUPLICATE KEY UPDATE
  slug = VALUES(slug),
  name_en = VALUES(name_en),
  name_ka = VALUES(name_ka),
  is_active = VALUES(is_active),
  sort_order = VALUES(sort_order);


INSERT INTO collections (
  id,
  slug,
  name_en,
  name_ka,
  short_description_en,
  short_description_ka,
  story_en,
  story_ka,
  cover_image_url,
  is_active,
  is_featured_home,
  is_featured_nav,
  sort_order
)
VALUES
  (
    1,
    'from-georgia',
    'From Georgia',
    'From Georgia',
    'For us, the idea, design, and emotion are extremely important, but quality is just as essential — and you will see that for yourself.',
    'ჩვენთვის იდეა, დიზაინი და ემოცია განსაკუთრებით მნიშვნელოვანია, თუმცა არანაკლებ მნიშვნელოვანია ხარისხიც — რაშიც თქვენც თავად დარწმუნდებით',
    NULL,
    NULL,
    NULL,
    1,
    0,
    0,
    30
  ),
  (
    2,
    'abxazia-is-georgia',
    'Abkhazia is Georgia',
    'Abkhazia is Georgia',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    1,
    0,
    0,
    0
  ),
  (
    3,
    'just-kiss-me',
    'Just kiss Me We Can Talk Later',
    'Just kiss Me We Can Talk Later',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    1,
    0,
    0,
    10
  ),
  (
    4,
    'streets-of-tbilisi',
    'Streets of Tbilisi',
    'Streets of Tbilisi',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    0,
    0,
    0,
    20
  ),
  (
    5,
    'nuit-privee-paris',
    'Nuit Privee Paris',
    'Nuit Privee Paris',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    0,
    0,
    0,
    40
  ),
  (
    6,
    'tbilisi',
    'Tbilisi',
    'Tbilisi',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    1,
    0,
    0,
    50
  ),
  (
    7,
    'who-are-you-when-no-one-is-watching',
    'Who Are You When No One Is Watching',
    'Who Are You When No One Is Watching',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    1,
    0,
    0,
    60
  )
ON DUPLICATE KEY UPDATE
  slug = VALUES(slug),
  name_en = VALUES(name_en),
  name_ka = VALUES(name_ka),
  short_description_en = VALUES(short_description_en),
  short_description_ka = VALUES(short_description_ka),
  story_en = VALUES(story_en),
  story_ka = VALUES(story_ka),
  cover_image_url = VALUES(cover_image_url),
  is_active = VALUES(is_active),
  is_featured_home = VALUES(is_featured_home),
  is_featured_nav = VALUES(is_featured_nav),
  sort_order = VALUES(sort_order);


INSERT INTO products (
  id,
  slug,
  name_en,
  name_ka,
  description_en,
  description_ka,
  category_id,
  collection_id,
  base_price,
  is_active,
  sort_order,
  seo_title_en,
  seo_title_ka,
  seo_description_en,
  seo_description_ka
)
VALUES
  (
    1,
    'from-georgia-hoodie',
    'From Georgia Hoodie',
    'From Georgia-ს ჰუდი',
    'A relaxed everyday hoodie with a clean silhouette and soft structure, designed for comfortable layering and daily wear.',
    'რელაქსირებული ყოველდღიური ლამაზი სილუეტით , დიზაინი გათვლილი კომფორტზე და ყოველდღიურობაზე',
    2,
    1,
    99.00,
    1,
    1,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    2,
    'from-georgia-sweat',
    'From Georgia Sweat',
    'From Georgia სვიტრი',
    NULL,
    NULL,
    6,
    1,
    79.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    3,
    'abxazia-is-georgia-case',
    'Abkhazia Is Georgia Case',
    'Abkhazia Is Georgia-ს ქეისი',
    NULL,
    NULL,
    4,
    2,
    39.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    4,
    'abxazia-is-georgia-socks',
    'Abkhazia Is Georgia Socks',
    'Abkhazia Is Georgia-ს წინდები',
    NULL,
    NULL,
    5,
    2,
    29.00,
    1,
    40,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    5,
    'abxazia-is-georgia-hoodie',
    'Abkhazia Is Georgia Hoodie',
    'Abkhazia Is Georgia-ს ჰუდი',
    NULL,
    NULL,
    2,
    2,
    79.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    6,
    'abxazia-is-georgia-shirt',
    'Abkhazia Is Georgia Tee',
    'Abkhazia Is Georgia-ს მაისური',
    NULL,
    NULL,
    1,
    2,
    89.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    7,
    'just-kiss-me-case',
    'Just Kiss Me Case',
    'Just kiss Me-ს ქეისი',
    NULL,
    NULL,
    4,
    3,
    39.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    8,
    'just-kiss-me-hoodie',
    'Just Kiss Me Hoodie',
    'Just Kiss Me-ს ჰუდი',
    NULL,
    NULL,
    2,
    3,
    79.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    9,
    'just-kiss-me-sweat',
    'Just Kiss Me Sweat',
    'Just Kiss Me სვიტრი',
    NULL,
    NULL,
    6,
    3,
    89.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    10,
    'just-kiss-me-tee',
    'Just Kiss Me Tee',
    'Just Kiss Me-ს მაისური',
    NULL,
    NULL,
    1,
    3,
    89.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    11,
    'tbilisi-sweat',
    'Tbilisi Sweat',
    'თბილისის სვიტრი',
    NULL,
    NULL,
    6,
    6,
    79.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    12,
    'tbilisi-tee',
    'Tbilisi Tee',
    'თბილისის მაისური',
    NULL,
    NULL,
    1,
    6,
    89.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    13,
    'who-are-you-hoodie',
    'Who Are You Hoodie',
    'Who Are You-ს ჰუდი',
    NULL,
    NULL,
    2,
    7,
    79.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  ),
  (
    14,
    'who-are-you-socks',
    'Who Are You Socks',
    'Who Are You-ს წინდები',
    NULL,
    NULL,
    5,
    7,
    29.00,
    1,
    0,
    NULL,
    NULL,
    NULL,
    NULL
  )
ON DUPLICATE KEY UPDATE
  slug = VALUES(slug),
  name_en = VALUES(name_en),
  name_ka = VALUES(name_ka),
  description_en = VALUES(description_en),
  description_ka = VALUES(description_ka),
  category_id = VALUES(category_id),
  collection_id = VALUES(collection_id),
  base_price = VALUES(base_price),
  is_active = VALUES(is_active),
  sort_order = VALUES(sort_order),
  seo_title_en = VALUES(seo_title_en),
  seo_title_ka = VALUES(seo_title_ka),
  seo_description_en = VALUES(seo_description_en),
  seo_description_ka = VALUES(seo_description_ka);



INSERT INTO product_variants (
  id,
  product_id,
  color_key,
  color_name_en,
  color_name_ka,
  color_hex,
  size,
  price,
  stock_quantity,
  is_active
)
VALUES
  (1, 1, 'navy', 'navy', 'ლურჯი', '#000080', 'S', 99.00, 9, 0),
  (2, 1, 'navy', 'navy', 'ლურჯი', '#000080', 'M', 99.00, 8, 0),
  (3, 1, 'navy', 'navy', 'ლურჯი', '#000080', 'L', 99.00, 8, 0),
  (4, 1, 'green', 'green', 'green', '#008000', 'L', 89.00, 1, 0),

  (5, 1, 'white', 'White', 'თეთრი', '#FFFFFF', 'S', 99.00, 99, 1),
  (6, 1, 'white', 'White', 'თეთრი', '#FFFFFF', 'M', 99.00, 99, 1),
  (7, 1, 'white', 'White', 'თეთრი', '#FFFFFF', 'L', 99.00, 99, 1),
  (8, 1, 'dark-blue', 'Dark blue', 'მუქი ლურჯი', '#474A5B', 'S', 99.00, 99, 1),
  (9, 1, 'dark-blue', 'Dark blue', 'მუქი ლურჯი', '#474A5B', 'M', 99.00, 99, 1),
  (10, 1, 'dark-blue', 'Dark blue', 'მუქი ლურჯი', '#474A5B', 'L', 99.00, 100, 1),

  (11, 2, 'black', 'Black', 'შავი', '#000000', 'S', 79.00, 98, 1),
  (12, 2, 'black', 'Black', 'შავი', '#000000', 'M', 79.00, 99, 1),
  (13, 2, 'black', 'Black', 'შავი', '#000000', 'L', 79.00, 99, 1),

  (14, 3, 'white', 'white', 'თეთრი', '#FFFFFF', 'Iphone 15', 39.00, 99, 1),
  (15, 3, 'white', 'white', 'თეთრი', '#FFFFFF', 'Iphone 16', 39.00, 99, 1),
  (16, 3, 'white', 'white', 'თეთრი', '#FFFFFF', 'Iphone 17', 39.00, 99, 1),
  (17, 3, 'black', 'Black', 'შავი', '#000000', 'Iphone 15', 39.00, 99, 1),
  (18, 3, 'black', 'Black', 'შავი', '#000000', 'Iphone 16', 39.00, 99, 1),
  (19, 3, 'black', 'Black', 'შავი', '#000000', 'Iphone 17', 39.00, 99, 1),

  (20, 4, 'white', 'White', 'თეთრი', '#FFFFFF', '36-39', 29.00, 99, 1),
  (21, 4, 'white', 'White', 'თეთრი', '#FFFFFF', '39-42', 29.00, 99, 1),

  (22, 5, 'white', 'white', 'თეთრი', '#FFFFFF', 'S', 79.00, 99, 1),
  (23, 5, 'white', 'white', 'თეთრი', '#FFFFFF', 'M', 79.00, 99, 1),
  (24, 5, 'white', 'white', 'თეთრი', '#FFFFFF', 'L', 79.00, 99, 1),
  (25, 5, 'black', 'Black', 'შავი', '#000000', 'S', 79.00, 99, 1),
  (26, 5, 'black', 'Black', 'შავი', '#000000', 'M', 79.00, 99, 1),
  (27, 5, 'black', 'Black', 'შავი', '#000000', 'L', 79.00, 99, 1),

  (28, 6, 'black', 'Black', 'შავი', '#000000', 'S', 89.00, 99, 1),
  (29, 6, 'black', 'Black', 'შავი', '#000000', 'M', 89.00, 99, 1),
  (30, 6, 'black', 'Black', 'შავი', '#000000', 'L', 89.00, 99, 1),
  (31, 6, 'blue', 'Blue', 'ლურჯი', '#0000FF', 'S', 89.00, 99, 1),
  (32, 6, 'blue', 'Blue', 'ლურჯი', '#0000FF', 'M', 89.00, 99, 1),
  (33, 6, 'blue', 'Blue', 'ლურჯი', '#0000FF', 'L', 89.00, 99, 1),

  (34, 7, 'white', 'White', 'თეთრი', '#FFFFFF', 'Iphone 15', 39.00, 99, 1),
  (35, 7, 'white', 'White', 'თეთრი', '#FFFFFF', 'Iphone 16', 39.00, 99, 1),
  (36, 7, 'white', 'White', 'თეთრი', '#FFFFFF', 'Iphone 17', 39.00, 99, 1),
  (37, 7, 'black', 'Black', 'შავი', '#000000', 'Iphone 15', 39.00, 99, 1),
  (38, 7, 'black', 'Black', 'შავი', '#000000', 'Iphone 16', 39.00, 99, 1),
  (39, 7, 'black', 'Black', 'შავი', '#000000', 'Iphone 17', 39.00, 101, 1),

  (40, 8, 'black', 'Black', 'შავი', '#000000', 'S', 79.00, 99, 1),
  (41, 8, 'black', 'Black', 'შავი', '#000000', 'M', 79.00, 99, 1),
  (42, 8, 'black', 'Black', 'შავი', '#000000', 'L', 79.00, 101, 1),

  (43, 9, 'white', 'White', 'თეთრი', '#FFFFFF', 'S', 89.00, 99, 1),
  (44, 9, 'white', 'White', 'თეთრი', '#FFFFFF', 'M', 89.00, 99, 1),
  (45, 9, 'white', 'White', 'თეთრი', '#FFFFFF', 'L', 89.00, 99, 1),

  (46, 10, 'white', 'White', 'თეთრი', '#FFFFFF', 'S', 89.00, 99, 1),
  (47, 10, 'white', 'White', 'თეთრი', '#FFFFFF', 'M', 89.00, 99, 1),
  (48, 10, 'white', 'White', 'თეთრი', '#FFFFFF', 'L', 89.00, 99, 1),
  (49, 10, 'black', 'Black', 'შავი', '#000000', 'S', 89.00, 99, 1),
  (50, 10, 'black', 'Black', 'შავი', '#000000', 'L', 89.00, 99, 1),

  (51, 11, 'black', 'Black', 'შავი', '#000000', 'S', 79.00, 99, 1),
  (52, 11, 'black', 'Black', 'შავი', '#000000', 'M', 79.00, 99, 1),
  (53, 11, 'black', 'Black', 'შავი', '#000000', 'L', 79.00, 99, 1),

  (54, 12, 'white', 'White', 'თეთრი', '#FFFFFF', 'S', 89.00, 99, 1),
  (55, 12, 'white', 'White', 'თეთრი', '#FFFFFF', 'M', 89.00, 99, 1),
  (56, 12, 'white', 'White', 'თეთრი', '#FFFFFF', 'L', 89.00, 99, 1),

  (57, 13, 'black', 'Black', 'შავი', '#000000', 'S', 79.00, 99, 1),
  (58, 13, 'black', 'Black', 'შავი', '#000000', 'M', 79.00, 99, 1),

  (59, 14, 'white', 'White', 'თეთრი', '#FFFFFF', '36-39', 29.00, 99, 1),
  (60, 14, 'white', 'White', 'თეთრი', '#FFFFFF', '39-42', 29.00, 99, 1)
ON DUPLICATE KEY UPDATE
  product_id = VALUES(product_id),
  color_key = VALUES(color_key),
  color_name_en = VALUES(color_name_en),
  color_name_ka = VALUES(color_name_ka),
  color_hex = VALUES(color_hex),
  size = VALUES(size),
  price = VALUES(price),
  stock_quantity = VALUES(stock_quantity),
  is_active = VALUES(is_active);



INSERT INTO product_images (
  id,
  product_id,
  url,
  image_type,
  color_key,
  alt_text_en,
  alt_text_ka,
  sort_order,
  is_active
)
VALUES
  (11, 2, '/uploads/products/1783598405870-b6de7929-3818-439a-885a-87385c658efa.png', 'standard', 'all', NULL, NULL, 1, 1),
  (12, 2, '/uploads/products/1783598413655-f19853fb-3571-45d3-81e2-3f59adb528e1.png', 'standard', 'all', NULL, NULL, 2, 1),

  (13, 1, '/uploads/products/1783598445468-9abb176a-1ab3-40b8-9efe-86a37dcbdb60.png', 'standard', 'dark-blue', NULL, NULL, 1, 1),
  (14, 1, '/uploads/products/1783598449587-a528da71-32f6-487c-91a0-34fbc43a6b2c.png', 'standard', 'dark-blue', NULL, NULL, 2, 1),
  (15, 1, '/uploads/products/1783598455690-76cf5fd3-7e39-4598-b236-0ee321268dbc.png', 'standard', 'dark-blue', NULL, NULL, 3, 1),
  (16, 1, '/uploads/products/1783598459367-77bdff14-ff6e-4450-8c41-e947d9545914.png', 'standard', 'white', NULL, NULL, 4, 1),

  (17, 3, '/uploads/products/1783598814595-83bc3e4b-5760-4076-a572-c1fded35d680.png', 'standard', 'white', NULL, NULL, 1, 1),
  (18, 3, '/uploads/products/1783598833565-cbc62aab-8ce4-48a0-8bc3-7719ccbc29be.png', 'standard', 'black', NULL, NULL, 2, 1),

  (19, 4, '/uploads/products/1783599110384-7b0273f2-1184-4c70-be47-922979078e54.png', 'standard', 'all', NULL, NULL, 1, 1),
  (20, 4, '/uploads/products/1783599118267-37cfd254-ec03-4c22-8104-42d0306c7d6f.png', 'standard', 'all', NULL, NULL, 2, 1),

  (23, 5, '/uploads/products/1783599257000-fa90cdcd-188b-48c2-a0d7-9facc1a69886.png', 'standard', 'white', NULL, NULL, 1, 1),
  (24, 5, '/uploads/products/1783599262409-18d8d8cf-27b4-4809-8350-a443f314d4c5.png', 'standard', 'black', NULL, NULL, 2, 1),

  (25, 6, '/uploads/products/1783599458543-5effaff5-e2eb-4bfa-bce4-051c72b1f478.png', 'standard', 'black', NULL, NULL, 1, 1),
  (26, 6, '/uploads/products/1783599463075-abe5b4d7-f434-4e08-9abf-6b23dcf21983.png', 'standard', 'blue', NULL, NULL, 2, 1),

  (27, 7, '/uploads/products/1783599793914-fd331168-119f-4312-961b-6d832f53e8bd.png', 'standard', 'black', NULL, NULL, 1, 1),
  (28, 7, '/uploads/products/1783599799998-d15147d3-ed2c-484f-b121-b5d88df29b23.png', 'standard', 'white', NULL, NULL, 2, 1),

  (29, 8, '/uploads/products/1783599967410-8225b19d-d767-47de-aa54-83eda44bd89e.png', 'standard', 'black', NULL, NULL, 1, 1),
  (30, 8, '/uploads/products/1783599972656-0ee59f75-96bc-4dbc-a22e-8f693ddf8a94.png', 'standard', 'black', NULL, NULL, 2, 1),

  (31, 9, '/uploads/products/1783600101259-a35ed08c-5706-4ad4-b0c0-83997c9d7490.png', 'standard', 'white', NULL, NULL, 1, 1),
  (32, 9, '/uploads/products/1783600105098-7c7e86d1-1d61-45d3-a765-1680031b3381.png', 'standard', 'white', NULL, NULL, 2, 1),

  (33, 10, '/uploads/products/1783600252103-6a504fc7-8c71-4b2a-b4ce-474430d0a89a.png', 'standard', 'white', NULL, NULL, 1, 1),
  (34, 10, '/uploads/products/1783600257482-311ed924-bd38-45fa-aa6b-113a227eeef0.png', 'standard', 'white', NULL, NULL, 2, 1),
  (35, 10, '/uploads/products/1783600320685-e59a256f-df11-4032-b69c-ac2fb24292ca.png', 'standard', 'black', NULL, NULL, 3, 1),

  (36, 11, '/uploads/products/1783600784788-75c0df7c-3ddf-4fdf-9713-c35f81b46e99.png', 'standard', 'black', NULL, NULL, 1, 1),
  (37, 11, '/uploads/products/1783600790540-10b778d4-f34c-479b-8f98-f5e9c52908ba.png', 'standard', 'black', NULL, NULL, 2, 1),

  (38, 12, '/uploads/products/1783600909204-2b0f01e7-ed59-4c2c-a814-5907df5b65a1.png', 'standard', 'white', NULL, NULL, 1, 1),
  (39, 12, '/uploads/products/1783600913276-c097e133-8271-4c27-9d9d-87d7098c2745.png', 'standard', 'white', NULL, NULL, 2, 1),

  (40, 13, '/uploads/products/1783601065282-ac580cbd-f21b-4b95-82b4-3591f8cc6014.png', 'standard', 'black', NULL, NULL, 1, 1),
  (41, 13, '/uploads/products/1783601070629-524be3e3-7c8f-47a2-9697-c0ae568ef5e8.png', 'standard', 'black', NULL, NULL, 2, 1),

  (42, 14, '/uploads/products/1783601164774-4108165a-4a2f-4698-9a42-f89e9cc4aa50.png', 'standard', 'white', NULL, NULL, 1, 1)
ON DUPLICATE KEY UPDATE
  product_id = VALUES(product_id),
  url = VALUES(url),
  image_type = VALUES(image_type),
  color_key = VALUES(color_key),
  alt_text_en = VALUES(alt_text_en),
  alt_text_ka = VALUES(alt_text_ka),
  sort_order = VALUES(sort_order),
  is_active = VALUES(is_active);



INSERT INTO delivery_options (
  name_en,
  name_ka,
  description_en,
  description_ka,
  price_gel,
  is_active,
  sort_order
)
VALUES
  (
    'Pickup',
    'ადგილზე აღება',
    'Pick up your order from the MIKADZE pickup point.',
    'აიღეთ შეკვეთა MIKADZE-ს აღების პუნქტიდან.',
    0.00,
    1,
    10
  ),
  (
    'Tbilisi Delivery',
    'თბილისში მიწოდება',
    'Courier delivery inside Tbilisi.',
    'კურიერის მომსახურება თბილისის მასშტაბით.',
    7.00,
    1,
    20
  ),
  (
    'Region Delivery',
    'რეგიონებში მიწოდება',
    'Delivery to regions of Georgia.',
    'მიწოდება საქართველოს რეგიონებში.',
    12.00,
    1,
    30
  )
ON DUPLICATE KEY UPDATE
  name_en = VALUES(name_en),
  name_ka = VALUES(name_ka),
  description_en = VALUES(description_en),
  description_ka = VALUES(description_ka),
  price_gel = VALUES(price_gel),
  is_active = VALUES(is_active),
  sort_order = VALUES(sort_order);



INSERT INTO content_pages (
  slug,
  title_en,
  title_ka,
  body_en,
  body_ka,
  meta_title_en,
  meta_title_ka,
  meta_description_en,
  meta_description_ka,
  is_published,
  show_in_footer,
  show_in_menu,
  show_in_checkout,
  requires_owner_review,
  sort_order
)
VALUES
  (
    'about',
    'About',
    'ჩვენ შესახებ',
    'MIKADZE is an independent clothing brand focused on clean silhouettes, everyday comfort, and limited seasonal drops.',
    'MIKADZE არის დამოუკიდებელი ტანსაცმლის ბრენდი, რომელიც ფოკუსირებულია სუფთა სილუეტებზე, ყოველდღიურ კომფორტსა და ლიმიტირებულ კოლექციებზე.',
    'About MIKADZE',
    'MIKADZE-ს შესახებ',
    'Learn more about the MIKADZE clothing brand.',
    'გაიგეთ მეტი MIKADZE ტანსაცმლის ბრენდის შესახებ.',
    1,
    1,
    1,
    0,
    0,
    10
  ),
  (
    'contact',
    'Contact',
    'კონტაქტი',
    'For questions about orders, sizing, delivery, or returns, contact the MIKADZE team by email, phone, or Instagram.',
    'შეკვეთებთან, ზომებთან, მიწოდებასთან ან დაბრუნებასთან დაკავშირებული კითხვებისთვის დაუკავშირდით MIKADZE-ს ელფოსტით, ტელეფონით ან Instagram-ით.',
    'Contact MIKADZE',
    'დაუკავშირდით MIKADZE-ს',
    'Contact MIKADZE for order, sizing, delivery, or return questions.',
    'დაუკავშირდით MIKADZE-ს შეკვეთებთან, ზომებთან, მიწოდებასთან ან დაბრუნებასთან დაკავშირებული კითხვებისთვის.',
    1,
    1,
    1,
    0,
    0,
    20
  ),
  (
    'privacy-policy',
    'Privacy Policy',
    'კონფიდენციალურობის პოლიტიკა',
    'MIKADZE collects only the information needed to process orders, manage delivery details, maintain order records, and provide customer support.',
    'MIKADZE აგროვებს მხოლოდ იმ ინფორმაციას, რომელიც საჭიროა შეკვეთების დასამუშავებლად, მიწოდების დეტალების სამართავად, შეკვეთების ჩანაწერების შესანახად და მომხმარებლის მხარდაჭერისთვის.',
    'Privacy Policy',
    'კონფიდენციალურობის პოლიტიკა',
    'Privacy information for the MIKADZE online store.',
    'კონფიდენციალურობის ინფორმაცია MIKADZE-ს ონლაინ მაღაზიისთვის.',
    1,
    1,
    0,
    1,
    0,
    30
  ),
  (
    'terms-and-conditions',
    'Terms and Conditions',
    'წესები და პირობები',
    'By using this store, customers can browse available products, select product variants, create checkout sessions, choose delivery options, and complete the available payment flow.',
    'ამ მაღაზიის გამოყენებით მომხმარებლებს შეუძლიათ ხელმისაწვდომი პროდუქციის დათვალიერება, პროდუქტის ვარიანტების არჩევა, შეკვეთის შექმნა, მიწოდების მეთოდის არჩევა და ხელმისაწვდომი გადახდის პროცესის დასრულება.',
    'Terms and Conditions',
    'წესები და პირობები',
    'Terms for using the MIKADZE online store.',
    'MIKADZE-ს ონლაინ მაღაზიის გამოყენების წესები.',
    1,
    1,
    0,
    1,
    0,
    40
  ),
  (
    'shipping-delivery',
    'Shipping and Delivery',
    'მიწოდება',
    'Available delivery options include pickup, Tbilisi delivery, and regional delivery. Delivery prices are calculated during checkout according to the selected option.',
    'ხელმისაწვდომი მიწოდების ვარიანტებია ადგილზე აღება, თბილისში მიწოდება და რეგიონებში მიწოდება. მიწოდების ფასი ითვლება შეკვეთის პროცესში არჩეული მეთოდის მიხედვით.',
    'Shipping and Delivery',
    'მიწოდება',
    'Delivery options and shipping information for MIKADZE orders.',
    'MIKADZE-ს შეკვეთების მიწოდების ვარიანტები და ინფორმაცია.',
    1,
    1,
    0,
    0,
    0,
    50
  ),
  (
    'returns-refunds',
    'Returns and Refunds',
    'დაბრუნება და თანხის ანაზღაურება',
    'Cancellation and return requests are reviewed according to the order status, product condition, and applicable store terms. Customers should provide the relevant order information when contacting the store.',
    'გაუქმებისა და დაბრუნების მოთხოვნები განიხილება შეკვეთის სტატუსის, პროდუქტის მდგომარეობისა და მაღაზიის მოქმედი პირობების მიხედვით. მაღაზიასთან დაკავშირებისას მომხმარებელმა უნდა მიუთითოს შესაბამისი შეკვეთის ინფორმაცია.',
    'Returns and Refunds',
    'დაბრუნება და თანხის ანაზღაურება',
    'Return, refund, and cancellation information for MIKADZE orders.',
    'MIKADZE-ს შეკვეთების დაბრუნების, თანხის ანაზღაურებისა და გაუქმების ინფორმაცია.',
    1,
    1,
    0,
    0,
    0,
    60
  )
ON DUPLICATE KEY UPDATE
  title_en = VALUES(title_en),
  title_ka = VALUES(title_ka),
  body_en = VALUES(body_en),
  body_ka = VALUES(body_ka),
  meta_title_en = VALUES(meta_title_en),
  meta_title_ka = VALUES(meta_title_ka),
  meta_description_en = VALUES(meta_description_en),
  meta_description_ka = VALUES(meta_description_ka),
  is_published = VALUES(is_published),
  show_in_footer = VALUES(show_in_footer),
  show_in_menu = VALUES(show_in_menu),
  show_in_checkout = VALUES(show_in_checkout),
  requires_owner_review = VALUES(requires_owner_review),
  sort_order = VALUES(sort_order);



INSERT INTO store_settings (
  id,
  store_name_en,
  store_name_ka,
  phone,
  email,
  address_en,
  address_ka,
  instagram_url,
  facebook_url,
  tiktok_url,
  footer_text_en,
  footer_text_ka
)
VALUES (
  1,
  'MIKADZE',
  'MIKADZE',
  '+995 555 12 34 56',
  'hello@mikadze.ge',
  'Tbilisi, Georgia',
  'თბილისი, საქართველო',
  'https://www.instagram.com/mikadze',
  NULL,
  NULL,
  'Independent clothing brand focused on clean everyday pieces.',
  'დამოუკიდებელი ტანსაცმლის ბრენდი ყოველდღიური, სუფთა სტილის ნივთებისთვის.'
)
ON DUPLICATE KEY UPDATE
  store_name_en = VALUES(store_name_en),
  store_name_ka = VALUES(store_name_ka),
  phone = VALUES(phone),
  email = VALUES(email),
  address_en = VALUES(address_en),
  address_ka = VALUES(address_ka),
  instagram_url = VALUES(instagram_url),
  facebook_url = VALUES(facebook_url),
  tiktok_url = VALUES(tiktok_url),
  footer_text_en = VALUES(footer_text_en),
  footer_text_ka = VALUES(footer_text_ka);