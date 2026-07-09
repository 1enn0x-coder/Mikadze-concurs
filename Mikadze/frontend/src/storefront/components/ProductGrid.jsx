import ProductCard from "./ProductCard.jsx";
import "./product-grid.css";

export default function ProductGrid({ products = [] }) {
  if (!Array.isArray(products) || products.length === 0) {
    return null;
  }

  return (
    <div className="sf-product-grid">
      {products.map((product) => (
        <ProductCard key={product.id ?? product.slug} product={product} />
      ))}
    </div>
  );
}
