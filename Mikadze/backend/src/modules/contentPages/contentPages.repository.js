const pool = require("../../config/db");

const PUBLIC_PAGE_LIST_COLUMNS = `
  id,
  slug,
  title_en,
  title_ka,
  meta_title_en,
  meta_title_ka,
  meta_description_en,
  meta_description_ka,
  is_published,
  show_in_footer,
  show_in_menu,
  show_in_checkout,
  requires_owner_review,
  sort_order,
  created_at,
  updated_at
`;

const FULL_PAGE_COLUMNS = `
  id,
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
  sort_order,
  created_at,
  updated_at
`;

async function findPublicPages(placement) {
  const filters = ["is_published = 1"];

  if (placement === "footer") {
    filters.push("show_in_footer = 1");
  }

  if (placement === "checkout") {
    filters.push("show_in_checkout = 1");
  }

  if (placement === "menu") {
    filters.push("show_in_menu = 1");
  }

  const [rows] = await pool.query(`
    SELECT ${PUBLIC_PAGE_LIST_COLUMNS}
    FROM content_pages
    WHERE ${filters.join(" AND ")}
    ORDER BY sort_order ASC, id ASC
  `);

  return rows;
}

async function findPublicPageBySlug(slug) {
  const [rows] = await pool.query(
    `
    SELECT ${FULL_PAGE_COLUMNS}
    FROM content_pages
    WHERE slug = ? AND is_published = 1
    LIMIT 1
    `,
    [slug],
  );

  return rows[0] || null;
}

async function findAdminPages() {
  const [rows] = await pool.query(`
    SELECT ${PUBLIC_PAGE_LIST_COLUMNS}
    FROM content_pages
    ORDER BY sort_order ASC, id ASC
  `);

  return rows;
}

async function findAdminPageById(pageId) {
  const [rows] = await pool.query(
    `
    SELECT ${FULL_PAGE_COLUMNS}
    FROM content_pages
    WHERE id = ?
    LIMIT 1
    `,
    [pageId],
  );

  return rows[0] || null;
}

async function updateAdminPage(pageId, page) {
  const [result] = await pool.query(
    `
    UPDATE content_pages
    SET
      title_en = ?,
      title_ka = ?,
      body_en = ?,
      body_ka = ?,
      meta_title_en = ?,
      meta_title_ka = ?,
      meta_description_en = ?,
      meta_description_ka = ?,
      is_published = ?,
      show_in_footer = ?,
      show_in_menu = ?,
      show_in_checkout = ?,
      requires_owner_review = ?,
      sort_order = ?
    WHERE id = ?
    `,
    [
      page.title_en,
      page.title_ka,
      page.body_en,
      page.body_ka,
      page.meta_title_en,
      page.meta_title_ka,
      page.meta_description_en,
      page.meta_description_ka,
      page.is_published,
      page.show_in_footer,
      page.show_in_menu,
      page.show_in_checkout,
      page.requires_owner_review,
      page.sort_order,
      pageId,
    ],
  );

  return result.affectedRows;
}

module.exports = {
  findPublicPages,
  findPublicPageBySlug,
  findAdminPages,
  findAdminPageById,
  updateAdminPage,
};
