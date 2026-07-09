import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { fetchContentPages, initiatePayment } from "../api";
import SafeImage from "../components/SafeImage";
import styles from "./modules/Checkout.module.css";
import { formatMoney } from "../utils/currency";
import { useI18n } from "../i18n/I18nProvider";

const initialForm = {
  customer_name: "",
  customer_phone: "",
  customer_email: "",
  shipping_city: "",
  shipping_address: "",
  notes: "",
};

const PAYMENT_PROVIDERS = [
  {
    value: "bog",
    labelKey: "checkout.paymentBogLabel",
    textKey: "checkout.paymentBogText",
  },
  {
    value: "tbc",
    labelKey: "checkout.paymentTbcLabel",
    textKey: "checkout.paymentTbcText",
  },
];

const FALLBACK_CHECKOUT_PAGES = [
  { slug: "terms-and-conditions", titleKey: "checkout.terms" },
  { slug: "privacy-policy", titleKey: "checkout.privacy" },
  { slug: "shipping-delivery", titleKey: "checkout.shipping" },
  { slug: "returns-refunds", titleKey: "checkout.returns" },
];

function getPageTitle(page, language, t) {
  if (!page) return "";

  if (page.titleKey) {
    return t(page.titleKey);
  }

  if (language === "ka") {
    return page.title_ka || page.title_en || page.slug;
  }

  return page.title_en || page.title_ka || page.slug;
}

function normalizePages(pages) {
  if (!Array.isArray(pages)) {
    return [];
  }

  return pages.filter((page) => page?.slug);
}

function renderLinkedPages(pages, language, t) {
  const visiblePages = pages.filter(Boolean);

  return visiblePages.map((page, index) => {
    const isLast = index === visiblePages.length - 1;
    const needsComma = visiblePages.length > 2 && !isLast;
    const needsAnd = visiblePages.length > 1 && isLast;

    return (
      <span key={page.slug}>
        {needsAnd ? ` ${t("checkout.and")} ` : null}
        <Link to={`/${page.slug}`} className="text-dark fw-semibold">
          {getPageTitle(page, language, t)}
        </Link>
        {needsComma ? ", " : null}
      </span>
    );
  });
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{9}$/;

function normalizeForm(values) {
  return {
    customer_name: values.customer_name.trim(),
    customer_phone: values.customer_phone.trim(),
    customer_email: values.customer_email.trim(),
    shipping_city: values.shipping_city.trim(),
    shipping_address: values.shipping_address.trim(),
    notes: values.notes.trim(),
  };
}

function validateField(name, value, t) {
  switch (name) {
    case "customer_name":
      if (!value) return t("checkoutErrors.fullNameRequired");
      if (value.length < 2) return t("checkoutErrors.fullNameShort");
      if (value.length > 100) return t("checkoutErrors.fullNameLong");
      return "";

    case "customer_phone":
      if (!value) return t("checkoutErrors.phoneRequired");
      if (!PHONE_REGEX.test(value)) {
        return t("checkoutErrors.phoneInvalid");
      }
      return "";

    case "customer_email":
      if (!value) return t("checkoutErrors.emailRequired");
      if (!EMAIL_REGEX.test(value)) {
        return t("checkoutErrors.emailInvalid");
      }
      return "";

    case "shipping_city":
      if (!value) return t("checkoutErrors.cityRequired");
      if (value.length < 2) return t("checkoutErrors.cityShort");
      if (value.length > 80) return t("checkoutErrors.cityLong");
      return "";

    case "shipping_address":
      if (!value) return t("checkoutErrors.addressRequired");
      if (value.length < 5) return t("checkoutErrors.addressShort");
      if (value.length > 200) return t("checkoutErrors.addressLong");
      return "";

    case "notes":
      if (value.length > 500) return t("checkoutErrors.notesLong");
      return "";

    case "paymentProvider":
      if (!value) return t("checkoutErrors.paymentRequired");
      return "";

    default:
      return "";
  }
}

function validateForm(values, paymentProvider, isCartEmpty, t) {
  const normalized = normalizeForm(values);

  const fieldErrors = {
    customer_name: validateField("customer_name", normalized.customer_name, t),
    customer_phone: validateField(
      "customer_phone",
      normalized.customer_phone,
      t,
    ),
    customer_email: validateField(
      "customer_email",
      normalized.customer_email,
      t,
    ),
    shipping_city: validateField("shipping_city", normalized.shipping_city, t),
    shipping_address: validateField(
      "shipping_address",
      normalized.shipping_address,
      t,
    ),
    notes: validateField("notes", normalized.notes, t),
    paymentProvider: validateField("paymentProvider", paymentProvider, t),
  };

  if (isCartEmpty) {
    return {
      fieldErrors,
      formError: t("checkoutErrors.cartEmpty"),
      normalized,
    };
  }

  const hasErrors = Object.values(fieldErrors).some(Boolean);

  return {
    fieldErrors,
    formError: hasErrors ? t("checkoutErrors.fixHighlighted") : "",
    normalized,
  };
}

export default function Checkout() {
  const { language, t } = useI18n();
  const outletContext = useOutletContext() || {};
  const { cart = [] } = outletContext;

  const [formData, setFormData] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [paymentProvider, setPaymentProvider] = useState("bog");
  const [checkoutPages, setCheckoutPages] = useState([]);

  const fieldRefs = useRef({});
  const paymentButtonRefs = useRef({});

  const selectedProvider =
    PAYMENT_PROVIDERS.find((provider) => provider.value === paymentProvider) ||
    PAYMENT_PROVIDERS[0];

  const selectedProviderLabel = t(selectedProvider.labelKey);

  useEffect(() => {
    let ignore = false;

    async function loadCheckoutPages() {
      try {
        const pages = await fetchContentPages("checkout");

        if (!ignore) {
          setCheckoutPages(normalizePages(pages));
        }
      } catch {
        if (!ignore) {
          setCheckoutPages([]);
        }
      }
    }

    loadCheckoutPages();

    return () => {
      ignore = true;
    };
  }, []);

  const checkoutPagesToShow =
    checkoutPages.length > 0 ? checkoutPages : FALLBACK_CHECKOUT_PAGES;

  const termsPage = checkoutPagesToShow.find(
    (page) => page.slug === "terms-and-conditions",
  );

  const privacyPage = checkoutPagesToShow.find(
    (page) => page.slug === "privacy-policy",
  );

  const reviewPages = checkoutPagesToShow.filter(
    (page) =>
      page.slug !== "terms-and-conditions" && page.slug !== "privacy-policy",
  );

  const isCartEmpty = cart.length === 0;

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + Number(item.price || 0) * Number(item.quantity || 0),
        0,
      ),
    [cart],
  );

  const shippingAmount = 0;
  const totalAmount = Number((subtotal + shippingAmount).toFixed(2));

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart],
  );

  const focusFirstInvalidField = (errors) => {
    const fieldOrder = [
      "customer_name",
      "customer_phone",
      "customer_email",
      "shipping_city",
      "shipping_address",
      "notes",
      "paymentProvider",
    ];

    const firstInvalidField = fieldOrder.find((field) => errors[field]);

    if (!firstInvalidField) return;

    const target =
      firstInvalidField === "paymentProvider"
        ? fieldRefs.current.paymentProvider
        : fieldRefs.current[firstInvalidField];

    if (!target) return;

    target.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    window.setTimeout(() => {
      target.focus?.();
    }, 180);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    const nextValue =
      name === "customer_phone" ? value.replace(/\D/g, "").slice(0, 9) : value;

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    setFormError("");

    if (fieldErrors[name]) {
      const valueForValidation =
        name === "notes" ? nextValue : nextValue.trim();

      setFieldErrors((prev) => ({
        ...prev,
        [name]: validateField(name, valueForValidation, t),
      }));
    }
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    const nextValue = name === "notes" ? value : value.trim();

    setFieldErrors((prev) => ({
      ...prev,
      [name]: validateField(name, nextValue, t),
    }));
  };

  const handlePaymentProviderSelect = (provider) => {
    setPaymentProvider(provider);
    setFormError("");

    if (fieldErrors.paymentProvider) {
      setFieldErrors((prev) => ({
        ...prev,
        paymentProvider: "",
      }));
    }
  };

  const handlePaymentProviderKeyDown = (event) => {
    const keys = [
      "ArrowRight",
      "ArrowDown",
      "ArrowLeft",
      "ArrowUp",
      "Home",
      "End",
    ];

    if (!keys.includes(event.key)) return;

    event.preventDefault();

    const currentIndex = PAYMENT_PROVIDERS.findIndex(
      (provider) => provider.value === paymentProvider,
    );

    let nextIndex = currentIndex >= 0 ? currentIndex : 0;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (nextIndex + 1) % PAYMENT_PROVIDERS.length;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex =
        nextIndex === 0 ? PAYMENT_PROVIDERS.length - 1 : nextIndex - 1;
    }

    if (event.key === "Home") {
      nextIndex = 0;
    }

    if (event.key === "End") {
      nextIndex = PAYMENT_PROVIDERS.length - 1;
    }

    const nextProvider = PAYMENT_PROVIDERS[nextIndex];

    if (!nextProvider) return;

    handlePaymentProviderSelect(nextProvider.value);

    window.requestAnimationFrame(() => {
      paymentButtonRefs.current[nextProvider.value]?.focus();
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const {
      fieldErrors: nextFieldErrors,
      formError: nextFormError,
      normalized,
    } = validateForm(formData, paymentProvider, isCartEmpty, t);

    setFieldErrors(nextFieldErrors);
    setFormError(nextFormError);

    if (nextFormError || Object.values(nextFieldErrors).some(Boolean)) {
      focusFirstInvalidField(nextFieldErrors);
      return;
    }

    try {
      setSubmitting(true);
      setFormError("");

      const payload = {
        ...normalized,
        provider: paymentProvider,
        language,
        items: cart.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
      };

      const result = await initiatePayment(payload);

      if (!result?.redirectUrl) {
        throw new Error(t("checkoutErrors.redirectMissing"));
      }

      window.location.assign(result.redirectUrl);
    } catch (err) {
      if (err.fieldErrors) {
        setFieldErrors((prev) => ({
          ...prev,
          ...err.fieldErrors,
        }));

        focusFirstInvalidField(err.fieldErrors);
      }

      setFormError(err.message || t("checkoutErrors.continueFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  if (isCartEmpty) {
    return (
      <section className={styles.page} aria-labelledby="checkout-empty-title">
        <div className="container py-5">
          <div className={styles.emptyState}>
            <span className={styles.kicker}>{t("checkout.emptyKicker")}</span>

            <h1 id="checkout-empty-title" className={styles.emptyTitle}>
              {t("checkout.emptyTitle")}
            </h1>

            <p className={styles.emptyText}>{t("checkout.emptyText")}</p>

            <Link to="/products" className={styles.primaryBtn}>
              {t("checkout.backToProducts")}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.page} aria-labelledby="checkout-title">
      <div className="container py-4 py-lg-5">
        <div className="mb-4 mb-lg-5">
          <span className={styles.kicker}>{t("checkout.kicker")}</span>

          <h1 id="checkout-title" className={styles.pageTitle}>
            {t("checkout.title")}
          </h1>

          <p id="checkout-description" className={styles.pageLead}>
            {t("checkout.description")}
          </p>
        </div>

        <div className="row g-4 g-xl-5">
          <div className="col-12 col-lg-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              aria-describedby={
                formError
                  ? "checkout-form-error checkout-description"
                  : "checkout-description"
              }
              aria-busy={submitting}
            >
              <div className={styles.panel}>
                <div className={styles.sectionHeader}>
                  <div>
                    <h2 className={styles.sectionTitle}>
                      {t("checkout.contactTitle")}
                    </h2>

                    <p className={styles.sectionText}>
                      {t("checkout.contactText")}
                    </p>
                  </div>

                  <span className={styles.badgePill}>
                    {t("checkout.noAccountNeeded")}
                  </span>
                </div>

                <p className={styles.requiredNote}>
                  {t("checkout.requiredNoteStart")}{" "}
                  <span aria-hidden="true">*</span>{" "}
                  <span className="visually-hidden">
                    {t("checkout.asterisk")}
                  </span>{" "}
                  {t("checkout.requiredNoteEnd")}
                </p>

                <div className="row g-3">
                  <div className="col-12">
                    <label htmlFor="customer_name" className={styles.label}>
                      {t("checkout.fullName")} <span aria-hidden="true">*</span>
                    </label>

                    <input
                      ref={(el) => {
                        fieldRefs.current.customer_name = el;
                      }}
                      id="customer_name"
                      name="customer_name"
                      type="text"
                      value={formData.customer_name}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`form-control ${styles.inputControl} ${
                        fieldErrors.customer_name ? styles.inputError : ""
                      }`}
                      placeholder={t("checkout.fullNamePlaceholder")}
                      autoComplete="name"
                      required
                      aria-required="true"
                      aria-invalid={Boolean(fieldErrors.customer_name)}
                      aria-describedby={
                        fieldErrors.customer_name
                          ? "customer_name_error"
                          : undefined
                      }
                    />

                    {fieldErrors.customer_name ? (
                      <p
                        id="customer_name_error"
                        className={styles.errorText}
                        role="alert"
                      >
                        {fieldErrors.customer_name}
                      </p>
                    ) : null}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="customer_phone" className={styles.label}>
                      {t("checkout.phone")} <span aria-hidden="true">*</span>
                    </label>

                    <input
                      ref={(el) => {
                        fieldRefs.current.customer_phone = el;
                      }}
                      id="customer_phone"
                      name="customer_phone"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{9}"
                      maxLength={9}
                      value={formData.customer_phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`form-control ${styles.inputControl} ${
                        fieldErrors.customer_phone ? styles.inputError : ""
                      }`}
                      placeholder={t("checkout.phonePlaceholder")}
                      autoComplete="tel"
                      required
                      aria-required="true"
                      aria-invalid={Boolean(fieldErrors.customer_phone)}
                      aria-describedby={
                        fieldErrors.customer_phone
                          ? "customer_phone_error"
                          : "customer_phone_hint"
                      }
                    />

                    {fieldErrors.customer_phone ? (
                      <p
                        id="customer_phone_error"
                        className={styles.errorText}
                        role="alert"
                      >
                        {fieldErrors.customer_phone}
                      </p>
                    ) : (
                      <p
                        id="customer_phone_hint"
                        className={styles.helperTextMuted}
                      >
                        {t("checkout.phoneHint")}
                      </p>
                    )}
                  </div>

                  <div className="col-12 col-md-6">
                    <label htmlFor="customer_email" className={styles.label}>
                      {t("checkout.email")} <span aria-hidden="true">*</span>
                    </label>

                    <input
                      ref={(el) => {
                        fieldRefs.current.customer_email = el;
                      }}
                      id="customer_email"
                      name="customer_email"
                      type="email"
                      value={formData.customer_email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`form-control ${styles.inputControl} ${
                        fieldErrors.customer_email ? styles.inputError : ""
                      }`}
                      placeholder={t("checkout.emailPlaceholder")}
                      autoComplete="email"
                      required
                      aria-required="true"
                      aria-invalid={Boolean(fieldErrors.customer_email)}
                      aria-describedby={
                        fieldErrors.customer_email
                          ? "customer_email_error"
                          : undefined
                      }
                    />

                    {fieldErrors.customer_email ? (
                      <p
                        id="customer_email_error"
                        className={styles.errorText}
                        role="alert"
                      >
                        {fieldErrors.customer_email}
                      </p>
                    ) : null}
                  </div>

                  <div className="col-12 col-md-5">
                    <label htmlFor="shipping_city" className={styles.label}>
                      {t("checkout.city")} <span aria-hidden="true">*</span>
                    </label>

                    <input
                      ref={(el) => {
                        fieldRefs.current.shipping_city = el;
                      }}
                      id="shipping_city"
                      name="shipping_city"
                      type="text"
                      value={formData.shipping_city}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`form-control ${styles.inputControl} ${
                        fieldErrors.shipping_city ? styles.inputError : ""
                      }`}
                      placeholder={t("checkout.cityPlaceholder")}
                      autoComplete="address-level2"
                      required
                      aria-required="true"
                      aria-invalid={Boolean(fieldErrors.shipping_city)}
                      aria-describedby={
                        fieldErrors.shipping_city
                          ? "shipping_city_error"
                          : undefined
                      }
                    />

                    {fieldErrors.shipping_city ? (
                      <p
                        id="shipping_city_error"
                        className={styles.errorText}
                        role="alert"
                      >
                        {fieldErrors.shipping_city}
                      </p>
                    ) : null}
                  </div>

                  <div className="col-12 col-md-7">
                    <label htmlFor="shipping_address" className={styles.label}>
                      {t("checkout.address")} <span aria-hidden="true">*</span>
                    </label>

                    <input
                      ref={(el) => {
                        fieldRefs.current.shipping_address = el;
                      }}
                      id="shipping_address"
                      name="shipping_address"
                      type="text"
                      value={formData.shipping_address}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`form-control ${styles.inputControl} ${
                        fieldErrors.shipping_address ? styles.inputError : ""
                      }`}
                      placeholder={t("checkout.addressPlaceholder")}
                      autoComplete="street-address"
                      required
                      aria-required="true"
                      aria-invalid={Boolean(fieldErrors.shipping_address)}
                      aria-describedby={
                        fieldErrors.shipping_address
                          ? "shipping_address_error"
                          : undefined
                      }
                    />

                    {fieldErrors.shipping_address ? (
                      <p
                        id="shipping_address_error"
                        className={styles.errorText}
                        role="alert"
                      >
                        {fieldErrors.shipping_address}
                      </p>
                    ) : null}
                  </div>

                  <div className="col-12">
                    <label htmlFor="notes" className={styles.label}>
                      {t("checkout.notes")}{" "}
                      <span className={styles.optional}>
                        {t("checkout.optional")}
                      </span>
                    </label>

                    <textarea
                      ref={(el) => {
                        fieldRefs.current.notes = el;
                      }}
                      id="notes"
                      name="notes"
                      rows="4"
                      maxLength={500}
                      value={formData.notes}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`form-control ${styles.inputControl} ${
                        fieldErrors.notes ? styles.inputError : ""
                      }`}
                      placeholder={t("checkout.notesPlaceholder")}
                      aria-invalid={Boolean(fieldErrors.notes)}
                      aria-describedby={
                        fieldErrors.notes ? "notes_error" : "notes_hint"
                      }
                    />

                    {fieldErrors.notes ? (
                      <p
                        id="notes_error"
                        className={styles.errorText}
                        role="alert"
                      >
                        {fieldErrors.notes}
                      </p>
                    ) : (
                      <p
                        id="notes_hint"
                        className={styles.helperTextMuted}
                        aria-live="polite"
                      >
                        {formData.notes.length}/500 {t("checkout.characters")}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className={`${styles.panel} mt-4`}>
                <div className={styles.paymentRow}>
                  <div>
                    <h2 id="payment-heading" className={styles.sectionTitle}>
                      {t("checkout.paymentTitle")}
                    </h2>

                    <p id="payment-description" className={styles.sectionText}>
                      {t("checkout.paymentDescription")}
                    </p>
                  </div>

                  <div className={styles.secureTag}>
                    <i className="bi bi-shield-lock" aria-hidden="true" />
                    <span>{t("checkout.secureBankPage")}</span>
                  </div>
                </div>

                <div
                  ref={(el) => {
                    fieldRefs.current.paymentProvider = el;
                  }}
                  className={styles.paymentMethods}
                  role="radiogroup"
                  aria-labelledby="payment-heading"
                  aria-describedby={
                    fieldErrors.paymentProvider
                      ? "payment-provider-error payment-description"
                      : "payment-description"
                  }
                  aria-invalid={Boolean(fieldErrors.paymentProvider)}
                  tabIndex={-1}
                  onKeyDown={handlePaymentProviderKeyDown}
                >
                  {PAYMENT_PROVIDERS.map((provider) => {
                    const isSelected = paymentProvider === provider.value;

                    return (
                      <button
                        key={provider.value}
                        ref={(el) => {
                          paymentButtonRefs.current[provider.value] = el;
                        }}
                        type="button"
                        role="radio"
                        className={`${styles.paymentMethodCard} ${
                          isSelected ? styles.paymentMethodCardActive : ""
                        } ${
                          fieldErrors.paymentProvider
                            ? styles.paymentMethodError
                            : ""
                        }`}
                        onClick={() =>
                          handlePaymentProviderSelect(provider.value)
                        }
                        aria-checked={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                      >
                        <span
                          className={styles.paymentRadioDot}
                          aria-hidden="true"
                        />

                        <span className={styles.paymentMethodContent}>
                          <span className={styles.paymentMethodTitle}>
                            {t(provider.labelKey)}
                          </span>

                          <span className={styles.paymentMethodText}>
                            {t(provider.textKey)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {fieldErrors.paymentProvider ? (
                  <p
                    id="payment-provider-error"
                    className={styles.errorText}
                    role="alert"
                  >
                    {fieldErrors.paymentProvider}
                  </p>
                ) : null}

                <div className={styles.paymentNote}>
                  <p className="mb-0">
                    {t("checkout.paymentNoteBefore")}{" "}
                    <strong>{selectedProviderLabel}</strong>{" "}
                    {t("checkout.paymentNoteAfter")}
                  </p>
                </div>

                <div className="border rounded-3 p-3 bg-light mt-3">
                  {termsPage && privacyPage ? (
                    <p className="small text-muted mb-2">
                      {t("checkout.policyAgreeBefore")}{" "}
                      {renderLinkedPages([termsPage, privacyPage], language, t)}
                      .
                    </p>
                  ) : null}

                  {reviewPages.length > 0 ? (
                    <p className="small text-muted mb-0">
                      {t("checkout.policyReviewBefore")}{" "}
                      {renderLinkedPages(reviewPages, language, t)}{" "}
                      {t("checkout.policyReviewAfter")}
                    </p>
                  ) : null}
                </div>

                {formError ? (
                  <div
                    id="checkout-form-error"
                    className="alert alert-danger mt-3 mb-0"
                    role="alert"
                  >
                    {formError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className={`${styles.primaryBtn} mt-4 w-100`}
                  disabled={submitting}
                >
                  {submitting
                    ? t("checkout.redirecting")
                    : `${t("checkout.continueTo")} ${selectedProviderLabel}`}
                </button>

                <p
                  className={styles.microcopy}
                  role="status"
                  aria-live="polite"
                >
                  {submitting
                    ? t("checkout.redirectingStatus")
                    : t("checkout.reviewBeforePayment")}
                </p>
              </div>
            </form>
          </div>

          <div className="col-12 col-lg-5">
            <aside
              className={`${styles.panel} ${styles.summaryPanel}`}
              aria-labelledby="order-summary-title"
            >
              <div className={styles.sectionHeader}>
                <div>
                  <h2 id="order-summary-title" className={styles.sectionTitle}>
                    {t("checkout.summaryTitle")}
                  </h2>

                  <p className={styles.sectionText}>
                    {totalItems}{" "}
                    {totalItems === 1
                      ? t("checkout.itemSingular")
                      : t("checkout.itemPlural")}{" "}
                    {t("checkout.itemsInCart")}
                  </p>
                </div>
              </div>

              <div
                className={styles.summaryItems}
                role="list"
                aria-label={t("checkout.itemsInOrder")}
              >
                {cart.map((item) => {
                  const itemTotal = Number(item.price) * Number(item.quantity);
                  const color =
                    item.selectedColor ||
                    item.color ||
                    t("checkout.colorFallback");
                  const size =
                    item.selectedSize ||
                    item.size ||
                    t("checkout.sizeFallback");

                  return (
                    <div
                      className={styles.summaryItem}
                      key={item.variantId}
                      role="listitem"
                    >
                      <SafeImage
                        src={item.image}
                        alt={`${item.name}, ${color}, ${size}`}
                        className={styles.summaryImage}
                        fallbackClassName={`${styles.summaryImage} ${styles.summaryImageFallback}`}
                        fallbackText={t("checkout.noImage")}
                        loading="lazy"
                      />

                      <div className={styles.summaryContent}>
                        <div className={styles.summaryTop}>
                          <h3 className={styles.productName}>{item.name}</h3>

                          <span className={styles.itemTotal}>
                            {formatMoney(itemTotal)}
                          </span>
                        </div>

                        <p className={styles.variantText}>
                          {color} / {size}
                        </p>

                        <p className={styles.quantityText}>
                          {t("checkout.qty")}: {item.quantity}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                className={styles.summaryTotals}
                aria-label={t("checkout.orderTotals")}
                aria-live="polite"
              >
                <div className={styles.totalRow}>
                  <span>{t("checkout.shippingSummary")}</span>
                  <span>{formatMoney(shippingAmount)}</span>
                </div>

                <p className="small text-muted mb-2">
                  {t("checkout.shippingLater")}
                </p>

                <div className={`${styles.totalRow} ${styles.grandTotal}`}>
                  <span>{t("checkout.total")}</span>
                  <span>{formatMoney(totalAmount)}</span>
                </div>

                <div className={`${styles.totalRow} ${styles.grandTotal}`}>
                  <span>{t("checkout.total")}</span>
                  <span>{formatMoney(subtotal)}</span>
                </div>
              </div>

              <Link to="/products" className={styles.secondaryLink}>
                {t("checkout.continueShopping")}
              </Link>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
