const ApiError = require("../../shared/ApiError");
const contentPagesRepository = require("./contentPages.repository");

function toBoolean(value) {
  return value === 1 || value === true;
}

function cleanRequiredString(value) {
  return String(value || "").trim();
}

function cleanOptionalString(value) {
  const cleaned = String(value || "").trim();
  return cleaned || null;
}

function normalizePage(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    slug: row.slug,
    title_en: row.title_en,
    title_ka: row.title_ka,
    body_en: row.body_en,
    body_ka: row.body_ka,
    meta_title_en: row.meta_title_en,
    meta_title_ka: row.meta_title_ka,
    meta_description_en: row.meta_description_en,
    meta_description_ka: row.meta_description_ka,
    is_published: toBoolean(row.is_published),
    show_in_footer: toBoolean(row.show_in_footer),
    show_in_menu: toBoolean(row.show_in_menu),
    show_in_checkout: toBoolean(row.show_in_checkout),
    requires_owner_review: toBoolean(row.requires_owner_review),
    sort_order: Number(row.sort_order || 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function normalizePublicPage(row) {
  const page = normalizePage(row);

  if (!page) {
    return null;
  }

  const { requires_owner_review, created_at, updated_at, ...publicPage } = page;

  return publicPage;
}

function normalizePagePayload(body) {
  return {
    title_en: cleanRequiredString(body.title_en),
    title_ka: cleanRequiredString(body.title_ka),
    body_en: cleanRequiredString(body.body_en),
    body_ka: cleanRequiredString(body.body_ka),
    meta_title_en: cleanOptionalString(body.meta_title_en),
    meta_title_ka: cleanOptionalString(body.meta_title_ka),
    meta_description_en: cleanOptionalString(body.meta_description_en),
    meta_description_ka: cleanOptionalString(body.meta_description_ka),
    is_published: body.is_published ? 1 : 0,
    show_in_footer: body.show_in_footer ? 1 : 0,
    show_in_menu: body.show_in_menu ? 1 : 0,
    show_in_checkout: body.show_in_checkout ? 1 : 0,
    requires_owner_review: body.requires_owner_review ? 1 : 0,
    sort_order: Number.isInteger(body.sort_order) ? body.sort_order : 0,
  };
}

async function getPublicContentPages(placement) {
  const pages = await contentPagesRepository.findPublicPages(placement);

  return pages.map(normalizePublicPage);
}

async function getPublicContentPageBySlug(slug) {
  const page = await contentPagesRepository.findPublicPageBySlug(slug);

  if (!page) {
    throw new ApiError(404, "Content page not found.");
  }

  return normalizePublicPage(page);
}

async function getAdminContentPages() {
  const pages = await contentPagesRepository.findAdminPages();

  return pages.map(normalizePage);
}

async function getAdminContentPageById(pageId) {
  const page = await contentPagesRepository.findAdminPageById(pageId);

  if (!page) {
    throw new ApiError(404, "Content page not found.");
  }

  return normalizePage(page);
}

async function updateAdminContentPage(pageId, body) {
  const existingPage = await contentPagesRepository.findAdminPageById(pageId);

  if (!existingPage) {
    throw new ApiError(404, "Content page not found.");
  }

  const page = normalizePagePayload(body);

  await contentPagesRepository.updateAdminPage(pageId, page);

  const updatedPage = await contentPagesRepository.findAdminPageById(pageId);

  return normalizePage(updatedPage);
}

module.exports = {
  getPublicContentPages,
  getPublicContentPageBySlug,
  getAdminContentPages,
  getAdminContentPageById,
  updateAdminContentPage,
};
