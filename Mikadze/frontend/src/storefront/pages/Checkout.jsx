import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { assetUrl } from "../lib/assets.js";
import { apiRequest } from "../lib/api.js";
import "./checkout.css";

const CART_STORAGE_KEY = "mikadze-cart";

const COPY = {
  en: {
    title: "CHECKOUT",
    contactTitle: "CONTACT",
    deliveryAddressTitle: "DELIVERY ADDRESS",
    deliveryMethodTitle: "DELIVERY METHOD",
    fullName: "Full name",
    phone: "Phone",
    email: "Email (optional)",
    city: "City (optional)",
    address: "Address",
    note: "Order note (optional)",
    summary: "ORDER SUMMARY",
    subtotal: "Subtotal",
    delivery: "Delivery",
    total: "TOTAL",
    continuePayment: "CONTINUE TO DEMO PAYMENT",
    retryPayment: "RETRY PAYMENT",
    secureNote:
      "Stock is reserved when checkout is created. The demo payment step follows next.",
    loadingDelivery: "Loading delivery options...",
    noDelivery: "No delivery options are currently available.",
    deliveryLoadError: "Delivery options could not be loaded.",
    retry: "TRY AGAIN",
    emptyTitle: "YOUR CART IS EMPTY",
    emptyBody: "Add a product before starting checkout.",
    backToProducts: "SHOP PRODUCTS",
    backToCart: "BACK TO CART",
    requiredDelivery: "Choose a delivery option.",
    requiredName: "Full name is required.",
    requiredPhone: "Phone number is required.",
    requiredAddress: "Delivery address is required.",
    invalidEmail: "Enter a valid email address.",
    invalidCart: "Your cart contains an invalid item. Return to cart and review it.",
    quantityLimit: "One item quantity cannot exceed 99 at checkout.",
    checkoutFailed: "Checkout could not be created.",
    paymentFailed:
      "Checkout was created, but payment could not start. Retry payment without creating another checkout.",
    processing: "PROCESSING...",
    free: "FREE",
    item: "item",
    items: "items",
  },
  ka: {
    title: "ჩექაუთი",
    contactTitle: "საკონტაქტო ინფორმაცია",
    deliveryAddressTitle: "მიწოდების მისამართი",
    deliveryMethodTitle: "მიწოდების მეთოდი",
    fullName: "სახელი და გვარი",
    phone: "ტელეფონი",
    email: "ელფოსტა (არასავალდებულო)",
    city: "ქალაქი (არასავალდებულო)",
    address: "მისამართი",
    note: "შეკვეთის შენიშვნა (არასავალდებულო)",
    summary: "შეკვეთის შეჯამება",
    subtotal: "ქვეჯამი",
    delivery: "მიწოდება",
    total: "სულ",
    continuePayment: "დემო გადახდაზე გადასვლა",
    retryPayment: "გადახდის ხელახლა ცდა",
    secureNote:
      "ჩექაუთის შექმნისას მარაგი დროებით ჯავშნდება. შემდეგი ეტაპია დემო გადახდა.",
    loadingDelivery: "მიწოდების ვარიანტები იტვირთება...",
    noDelivery: "მიწოდების ვარიანტები ამჟამად ხელმისაწვდომი არ არის.",
    deliveryLoadError: "მიწოდების ვარიანტების ჩატვირთვა ვერ მოხერხდა.",
    retry: "ხელახლა ცდა",
    emptyTitle: "კალათა ცარიელია",
    emptyBody: "ჩექაუთის დაწყებამდე დაამატეთ პროდუქტი.",
    backToProducts: "პროდუქტების ნახვა",
    backToCart: "კალათაში დაბრუნება",
    requiredDelivery: "აირჩიეთ მიწოდების ვარიანტი.",
    requiredName: "სახელი და გვარი აუცილებელია.",
    requiredPhone: "ტელეფონის ნომერი აუცილებელია.",
    requiredAddress: "მიწოდების მისამართი აუცილებელია.",
    invalidEmail: "შეიყვანეთ სწორი ელფოსტის მისამართი.",
    invalidCart: "კალათაში არასწორი ნივთია. დაბრუნდით კალათაში და გადაამოწმეთ.",
    quantityLimit: "ერთი ნივთის რაოდენობა ჩექაუთზე 99-ს ვერ გადააჭარბებს.",
    checkoutFailed: "ჩექაუთის შექმნა ვერ მოხერხდა.",
    paymentFailed:
      "ჩექაუთი შეიქმნა, მაგრამ გადახდა ვერ დაიწყო. ხელახლა სცადეთ გადახდა ახალი ჩექაუთის შექმნის გარეშე.",
    processing: "მუშავდება...",
    free: "უფასო",
    item: "ნივთი",
    items: "ნივთი",
  },
};

const INITIAL_FORM = {
  customer_name: "",
  customer_phone: "",
  customer_email: "",
  shipping_city: "",
  shipping_address: "",
  customer_note: "",
};

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validateCheckoutField(name, value, copy) {
  const normalized = String(value || "").trim();

  if (name === "customer_name" && !normalized) {
    return copy.requiredName;
  }

  if (name === "customer_phone" && !normalized) {
    return copy.requiredPhone;
  }

  if (name === "customer_email" && normalized && !isValidEmail(normalized)) {
    return copy.invalidEmail;
  }

  if (name === "shipping_address" && !normalized) {
    return copy.requiredAddress;
  }

  return "";
}

function validateCheckoutFields(form, selectedDeliveryId, copy) {
  const fieldErrors = {};
  const validatedFields = [
    "customer_name",
    "customer_phone",
    "customer_email",
    "shipping_address",
  ];

  validatedFields.forEach((name) => {
    const message = validateCheckoutField(name, form[name], copy);

    if (message) {
      fieldErrors[name] = message;
    }
  });

  return {
    fieldErrors,
    deliveryError: selectedDeliveryId ? "" : copy.requiredDelivery,
  };
}

function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "₾0";
  }

  return `₾${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function localizedValue(item, field, language) {
  const preferred = `${field}_${language === "ka" ? "ka" : "en"}`;
  const fallback = `${field}_${language === "ka" ? "en" : "ka"}`;

  return item?.[preferred] || item?.[fallback] || "";
}

function normalizedCartItems(cart) {
  return cart
    .filter((item) => Number(item?.variant_id) > 0)
    .map((item) => ({
      ...item,
      variant_id: Number(item.variant_id),
      quantity: Number(item.quantity || 0),
    }));
}

async function fetchDeliveryOptions(signal) {
  const data = await apiRequest("/delivery-options", { signal });
  return Array.isArray(data?.delivery_options) ? data.delivery_options : [];
}

function buildDemoPaymentUrl(checkoutToken, paymentAttempt) {
  if (paymentAttempt?.redirect_url) {
    return paymentAttempt.redirect_url;
  }

  const paymentId = String(paymentAttempt?.provider_payment_id || "").trim();

  if (!paymentId) {
    return "";
  }

  const params = new URLSearchParams({
    checkout_token: checkoutToken,
    payment_id: paymentId,
  });

  return `/demo-payment?${params.toString()}`;
}

export default function Checkout() {
  const { language } = useI18n();
  const copy = COPY[language] || COPY.en;
  const [cart] = useState(() => normalizedCartItems(readCart()));
  const [form, setForm] = useState(INITIAL_FORM);
  const [deliveryOptions, setDeliveryOptions] = useState([]);
  const [deliveryStatus, setDeliveryStatus] = useState("loading");
  const [selectedDeliveryId, setSelectedDeliveryId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [deliveryError, setDeliveryError] = useState("");
  const [pendingCheckoutToken, setPendingCheckoutToken] = useState("");

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + Number(item.price || 0) * Number(item.quantity || 0),
        0,
      ),
    [cart],
  );

  const totalQuantity = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart],
  );

  const selectedDelivery = useMemo(
    () =>
      deliveryOptions.find(
        (option) => Number(option.id) === Number(selectedDeliveryId),
      ) || null,
    [deliveryOptions, selectedDeliveryId],
  );

  const deliveryPrice = Number(selectedDelivery?.price_gel || 0);
  const total = subtotal + deliveryPrice;

  const loadDeliveryOptions = async (signal) => {
    setDeliveryStatus("loading");

    try {
      const options = await fetchDeliveryOptions(signal);
      setDeliveryOptions(options);
      setSelectedDeliveryId((current) => {
        if (options.some((option) => String(option.id) === String(current))) {
          return current;
        }

        return options[0] ? String(options[0].id) : "";
      });
      setDeliveryStatus("success");
    } catch (requestError) {
      if (requestError?.name === "AbortError") {
        return;
      }

      setDeliveryOptions([]);
      setSelectedDeliveryId("");
      setDeliveryStatus("error");
    }
  };

  useEffect(() => {
    if (cart.length === 0) {
      return undefined;
    }

    const controller = new AbortController();

    fetchDeliveryOptions(controller.signal)
      .then((options) => {
        setDeliveryOptions(options);
        setSelectedDeliveryId(options[0] ? String(options[0].id) : "");
        setDeliveryStatus("success");
      })
      .catch((requestError) => {
        if (requestError?.name === "AbortError") {
          return;
        }

        setDeliveryOptions([]);
        setSelectedDeliveryId("");
        setDeliveryStatus("error");
      });

    return () => controller.abort();
  }, [cart.length]);

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) {
        return current;
      }

      const next = { ...current };
      const message = validateCheckoutField(name, value, copy);

      if (message) {
        next[name] = message;
      } else {
        delete next[name];
      }

      return next;
    });
    setError("");
  };

  const startPayment = async (checkoutToken) => {
    const paymentData = await apiRequest("/payments/demo/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checkout_token: checkoutToken }),
    });

    const redirectUrl = buildDemoPaymentUrl(
      checkoutToken,
      paymentData?.payment_attempt,
    );

    if (!redirectUrl) {
      throw new Error(copy.paymentFailed);
    }

    window.location.assign(redirectUrl);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (submitting) {
      return;
    }

    if (pendingCheckoutToken) {
      setSubmitting(true);

      try {
        await startPayment(pendingCheckoutToken);
      } catch (requestError) {
        setError(requestError?.message || copy.paymentFailed);
        setSubmitting(false);
      }

      return;
    }

    const validation = validateCheckoutFields(
      form,
      selectedDeliveryId,
      copy,
    );

    setFieldErrors(validation.fieldErrors);
    setDeliveryError(validation.deliveryError);

    if (
      Object.keys(validation.fieldErrors).length > 0 ||
      validation.deliveryError
    ) {
      return;
    }

    if (cart.length === 0 || cart.some((item) => item.quantity < 1)) {
      setError(copy.invalidCart);
      return;
    }

    if (cart.some((item) => item.quantity > 99)) {
      setError(copy.quantityLimit);
      return;
    }

    setSubmitting(true);

    try {
      const checkoutData = await apiRequest("/checkouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: form.customer_name.trim(),
          customer_phone: form.customer_phone.trim(),
          customer_email: form.customer_email.trim() || null,
          customer_language: language === "ka" ? "ka" : "en",
          shipping_city: form.shipping_city.trim() || null,
          shipping_address: form.shipping_address.trim(),
          customer_note: form.customer_note.trim() || null,
          delivery_option_id: Number(selectedDeliveryId),
          items: cart.map((item) => ({
            variant_id: Number(item.variant_id),
            quantity: Number(item.quantity),
          })),
        }),
      });

      const checkoutToken = String(checkoutData?.checkout?.public_token || "");

      if (!checkoutToken) {
        throw new Error(copy.checkoutFailed);
      }

      setPendingCheckoutToken(checkoutToken);

      try {
        await startPayment(checkoutToken);
      } catch (paymentError) {
        setError(paymentError?.message || copy.paymentFailed);
        setSubmitting(false);
      }
    } catch (requestError) {
      setError(requestError?.message || copy.checkoutFailed);
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <main className="sf-checkout-page">
        <div className="sf-container">
          <div className="sf-checkout-page__empty">
            <p>MIKADZE</p>
            <h1>{copy.emptyTitle}</h1>
            <span>{copy.emptyBody}</span>
            <Link to="/products">{copy.backToProducts}</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="sf-checkout-page" aria-busy={submitting}>
      <div className="sf-container">
        <header className="sf-checkout-page__header">
          <h1>{copy.title}</h1>
          <Link to="/cart">{copy.backToCart}</Link>
        </header>

        <div className="sf-checkout-page__layout">
          <form
            className="sf-checkout-form"
            onSubmit={handleSubmit}
            noValidate
          >
            <fieldset disabled={submitting || Boolean(pendingCheckoutToken)}>
              <section className="sf-checkout-form__section">
                <h2>{copy.contactTitle}</h2>

                <div className="sf-checkout-form__grid">
                  <label
                    className={`sf-checkout-field sf-checkout-field--full${
                      fieldErrors.customer_name ? " has-error" : ""
                    }`}
                  >
                    <span>{copy.fullName}</span>
                    <input
                      type="text"
                      name="customer_name"
                      value={form.customer_name}
                      onChange={handleFieldChange}
                      maxLength={160}
                      autoComplete="name"
                      required
                      aria-invalid={Boolean(fieldErrors.customer_name)}
                      aria-describedby={
                        fieldErrors.customer_name
                          ? "checkout-customer-name-error"
                          : undefined
                      }
                    />
                    {fieldErrors.customer_name ? (
                      <small
                        className="sf-checkout-field__error"
                        id="checkout-customer-name-error"
                      >
                        {fieldErrors.customer_name}
                      </small>
                    ) : null}
                  </label>

                  <label
                    className={`sf-checkout-field${
                      fieldErrors.customer_phone ? " has-error" : ""
                    }`}
                  >
                    <span>{copy.phone}</span>
                    <input
                      type="tel"
                      name="customer_phone"
                      value={form.customer_phone}
                      onChange={handleFieldChange}
                      maxLength={60}
                      autoComplete="tel"
                      required
                      aria-invalid={Boolean(fieldErrors.customer_phone)}
                      aria-describedby={
                        fieldErrors.customer_phone
                          ? "checkout-customer-phone-error"
                          : undefined
                      }
                    />
                    {fieldErrors.customer_phone ? (
                      <small
                        className="sf-checkout-field__error"
                        id="checkout-customer-phone-error"
                      >
                        {fieldErrors.customer_phone}
                      </small>
                    ) : null}
                  </label>

                  <label
                    className={`sf-checkout-field${
                      fieldErrors.customer_email ? " has-error" : ""
                    }`}
                  >
                    <span>{copy.email}</span>
                    <input
                      type="email"
                      name="customer_email"
                      value={form.customer_email}
                      onChange={handleFieldChange}
                      maxLength={255}
                      autoComplete="email"
                      aria-invalid={Boolean(fieldErrors.customer_email)}
                      aria-describedby={
                        fieldErrors.customer_email
                          ? "checkout-customer-email-error"
                          : undefined
                      }
                    />
                    {fieldErrors.customer_email ? (
                      <small
                        className="sf-checkout-field__error"
                        id="checkout-customer-email-error"
                      >
                        {fieldErrors.customer_email}
                      </small>
                    ) : null}
                  </label>
                </div>
              </section>

              <section className="sf-checkout-form__section">
                <h2>{copy.deliveryAddressTitle}</h2>

                <div className="sf-checkout-form__grid">
                  <label className="sf-checkout-field">
                    <span>{copy.city}</span>
                    <input
                      type="text"
                      name="shipping_city"
                      value={form.shipping_city}
                      onChange={handleFieldChange}
                      maxLength={120}
                      autoComplete="address-level2"
                    />
                  </label>

                  <label
                    className={`sf-checkout-field sf-checkout-field--full${
                      fieldErrors.shipping_address ? " has-error" : ""
                    }`}
                  >
                    <span>{copy.address}</span>
                    <input
                      type="text"
                      name="shipping_address"
                      value={form.shipping_address}
                      onChange={handleFieldChange}
                      maxLength={500}
                      autoComplete="street-address"
                      required
                      aria-invalid={Boolean(fieldErrors.shipping_address)}
                      aria-describedby={
                        fieldErrors.shipping_address
                          ? "checkout-shipping-address-error"
                          : undefined
                      }
                    />
                    {fieldErrors.shipping_address ? (
                      <small
                        className="sf-checkout-field__error"
                        id="checkout-shipping-address-error"
                      >
                        {fieldErrors.shipping_address}
                      </small>
                    ) : null}
                  </label>

                  <label className="sf-checkout-field sf-checkout-field--full">
                    <span>{copy.note}</span>
                    <textarea
                      name="customer_note"
                      value={form.customer_note}
                      onChange={handleFieldChange}
                      maxLength={2000}
                      rows={4}
                    />
                  </label>
                </div>
              </section>

              <section className="sf-checkout-form__section">
                <h2>{copy.deliveryMethodTitle}</h2>

                {deliveryStatus === "loading" ? (
                  <p className="sf-checkout-form__message">
                    {copy.loadingDelivery}
                  </p>
                ) : null}

                {deliveryStatus === "error" ? (
                  <div className="sf-checkout-form__delivery-error">
                    <p>{copy.deliveryLoadError}</p>
                    <button
                      type="button"
                      onClick={() => loadDeliveryOptions()}
                    >
                      {copy.retry}
                    </button>
                  </div>
                ) : null}

                {deliveryStatus === "success" && deliveryOptions.length === 0 ? (
                  <p className="sf-checkout-form__message">{copy.noDelivery}</p>
                ) : null}

                {deliveryOptions.length > 0 ? (
                  <div
                    className={`sf-checkout-delivery-options${
                      deliveryError ? " has-error" : ""
                    }`}
                  >
                    {deliveryOptions.map((option) => {
                      const isSelected =
                        String(option.id) === String(selectedDeliveryId);
                      const name =
                        localizedValue(option, "name", language) || "Delivery";
                      const description = localizedValue(
                        option,
                        "description",
                        language,
                      );
                      const price = Number(option.price_gel || 0);

                      return (
                        <label
                          className={`sf-checkout-delivery-option${
                            isSelected ? " is-selected" : ""
                          }`}
                          key={option.id}
                        >
                          <input
                            type="radio"
                            name="delivery_option_id"
                            value={option.id}
                            checked={isSelected}
                            onChange={(event) => {
                              setSelectedDeliveryId(event.target.value);
                              setDeliveryError("");
                              setError("");
                            }}
                          />
                          <span className="sf-checkout-delivery-option__marker" />
                          <span className="sf-checkout-delivery-option__copy">
                            <strong>{name}</strong>
                            {description ? <small>{description}</small> : null}
                          </span>
                          <b>{price === 0 ? copy.free : formatPrice(price)}</b>
                        </label>
                      );
                    })}
                  </div>
                ) : null}

                {deliveryError ? (
                  <p className="sf-checkout-form__field-error" role="alert">
                    {deliveryError}
                  </p>
                ) : null}
              </section>
            </fieldset>

            {pendingCheckoutToken ? (
              <p className="sf-checkout-form__reserved-note">
                {copy.paymentFailed}
              </p>
            ) : null}

            {error ? (
              <p className="sf-checkout-form__error" role="alert">
                {error}
              </p>
            ) : null}

            <button
              className="sf-checkout-form__submit"
              type="submit"
              disabled={
                submitting ||
                deliveryStatus !== "success" ||
                deliveryOptions.length === 0
              }
            >
              {submitting
                ? copy.processing
                : pendingCheckoutToken
                  ? copy.retryPayment
                  : copy.continuePayment}
            </button>
          </form>

          <aside
            className="sf-checkout-summary"
            aria-labelledby="checkout-summary-title"
          >
            <h2 id="checkout-summary-title">{copy.summary}</h2>

            <div className="sf-checkout-summary__items">
              {cart.map((item) => {
                const name = localizedValue(item, "name", language) || "Product";
                const colorName = localizedValue(item, "color_name", language);
                const variant = [colorName, item.size].filter(Boolean).join(" / ");

                return (
                  <div className="sf-checkout-summary__item" key={item.variant_id}>
                    <div className="sf-checkout-summary__media">
                      {item.image_url ? (
                        <img src={assetUrl(item.image_url)} alt="" />
                      ) : (
                        <span aria-hidden="true" />
                      )}
                      <em>{item.quantity}</em>
                    </div>
                    <div className="sf-checkout-summary__item-copy">
                      <strong>{name}</strong>
                      {variant ? <span>{variant}</span> : null}
                    </div>
                    <b>
                      {formatPrice(
                        Number(item.price || 0) * Number(item.quantity || 0),
                      )}
                    </b>
                  </div>
                );
              })}
            </div>

            <p className="sf-checkout-summary__count">
              {totalQuantity} {totalQuantity === 1 ? copy.item : copy.items}
            </p>

            <dl className="sf-checkout-summary__rows">
              <div>
                <dt>{copy.subtotal}</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              <div>
                <dt>{copy.delivery}</dt>
                <dd>
                  {selectedDelivery
                    ? deliveryPrice === 0
                      ? copy.free
                      : formatPrice(deliveryPrice)
                    : "—"}
                </dd>
              </div>
            </dl>

            <div className="sf-checkout-summary__divider" />

            <div className="sf-checkout-summary__total">
              <span>{copy.total}</span>
              <strong>{formatPrice(total)}</strong>
            </div>

            <p className="sf-checkout-summary__note">{copy.secureNote}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
