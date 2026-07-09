import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nProvider";

export default function Home() {
  const { t } = useI18n();

  return (
    <main>
      <section className="bg-light py-5">
        <div className="container py-4">
          <div className="row align-items-center g-4">
            <div className="col-12 col-lg-7">
              <p className="text-uppercase small fw-semibold text-secondary mb-2">
                {t("home.eyebrow")}
              </p>

              <h1 className="display-5 fw-bold text-dark mb-3">
                {t("home.title")}
              </h1>

              <p className="lead text-secondary mb-4">
                {t("home.description")}
              </p>

              <div className="d-flex flex-column flex-sm-row gap-3">
                <Link to="/products" className="btn btn-dark btn-lg">
                  {t("home.shopProducts")}
                </Link>

                <Link
                  to="/shipping-delivery"
                  className="btn btn-outline-dark btn-lg"
                >
                  {t("home.deliveryInfo")}
                </Link>
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div className="bg-white border rounded-4 shadow-sm p-4 p-md-5">
                <h2 className="h4 fw-bold mb-3">{t("home.launchInfoTitle")}</h2>

                <ul className="list-unstyled d-grid gap-3 mb-0">
                  <li className="d-flex gap-3">
                    <span aria-hidden="true">✓</span>
                    <span>{t("home.launchInfoCheckout")}</span>
                  </li>

                  <li className="d-flex gap-3">
                    <span aria-hidden="true">✓</span>
                    <span>{t("home.launchInfoPolicies")}</span>
                  </li>

                  <li className="d-flex gap-3">
                    <span aria-hidden="true">✓</span>
                    <span>{t("home.launchInfoOwner")}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          <div className="row g-4 text-center">
            <div className="col-12 col-md-4">
              <div className="border rounded-4 p-4 h-100">
                <h2 className="h5 fw-bold">{t("home.deliveryTitle")}</h2>
                <p className="text-secondary mb-0">{t("home.deliveryText")}</p>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="border rounded-4 p-4 h-100">
                <h2 className="h5 fw-bold">{t("home.returnsTitle")}</h2>
                <p className="text-secondary mb-0">{t("home.returnsText")}</p>
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="border rounded-4 p-4 h-100">
                <h2 className="h5 fw-bold">{t("home.paymentTitle")}</h2>
                <p className="text-secondary mb-0">{t("home.paymentText")}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-dark text-white py-5">
        <div className="container text-center">
          <h2 className="h3 fw-bold mb-3">{t("home.ctaTitle")}</h2>

          <p className="text-white-50 mb-4">{t("home.ctaText")}</p>

          <Link to="/products" className="btn btn-light btn-lg">
            {t("home.ctaButton")}
          </Link>
        </div>
      </section>
    </main>
  );
}
