export default function RoutePlaceholder({ title }) {
  return (
    <main className="sf-page">
      <div className="sf-container storefront-placeholder">
        <p className="sf-eyebrow">MIKADZE storefront</p>
        <h1 className="sf-page-title">{title}</h1>
        <p className="sf-body storefront-placeholder__copy">
          The responsive design system is active. This placeholder will be
          replaced when the page is built.
        </p>
      </div>
    </main>
  );
}
