import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useCart } from '../context/CartContext';
import { useToast } from '../components/Toast';
import { formatPrice, CATEGORIES, PRODUCT_TAGS } from '@shared/constants';
import type { Product } from '@shared/types';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const { addItem, getItemQuantity } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    async function fetchProduct() {
      if (!id) return;
      try {
        const docRef = doc(db, 'products', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProduct({ id: docSnap.id, ...docSnap.data() } as Product);
        }
      } catch (err) {
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="product-detail-page">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading product...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-detail-page">
        <div className="empty-state">
          <p>Product not found.</p>
          <Link to="/products" className="continue-shopping-btn">Back to Products</Link>
        </div>
      </div>
    );
  }

  const categoryName = CATEGORIES.find((c) => c.id === product.category)?.name || product.category;
  const isOutOfStock = product.stock <= 0;
  const currentInCart = getItemQuantity(product.id);
  const isMaxedOut = currentInCart >= product.stock;

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      productName: product.name,
      price: product.salePrice || product.price,
      originalPrice: product.salePrice ? product.price : undefined,
      quantity: 1,
      image: product.images[0] || undefined,
      paymentMode: 'full',
    }, product.stock);
    showToast(`${product.name} added to cart`);
  };

  const handleAddLayaway = () => {
    if (!product.layaway?.enabled) return;
    addItem({
      productId: product.id,
      productName: product.name,
      price: product.salePrice || product.price,
      originalPrice: product.salePrice ? product.price : undefined,
      quantity: 1,
      image: product.images[0] || undefined,
      paymentMode: 'layaway',
      paydayAmount: product.layaway.amountPerPayday,
      months: product.layaway.numberOfMonths,
    }, product.stock);
    showToast(`${product.name} added as layaway`);
  };

  const handleImageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  return (
    <div className="product-detail-page">
      <Link to="/products" className="back-link">
        &larr; Back to Products
      </Link>

      <div className="product-detail-layout">
        {/* Image Gallery */}
        <div className="product-gallery">
          <div
            className={`gallery-main ${zoomed ? 'gallery-zoomed' : ''}`}
            onMouseEnter={() => setZoomed(true)}
            onMouseLeave={() => setZoomed(false)}
            onMouseMove={handleImageMouseMove}
          >
            {product.images[selectedImage] ? (
              <img
                src={product.images[selectedImage]}
                alt={product.name}
                className="gallery-main-image"
                style={zoomed ? { transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` } : undefined}
              />
            ) : (
              <div className="gallery-placeholder">
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
              </div>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="gallery-thumbs">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  className={`gallery-thumb ${idx === selectedImage ? 'active' : ''}`}
                  onClick={() => setSelectedImage(idx)}
                >
                  <img src={img} alt={`${product.name} ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="product-detail-info">
          <span className="detail-category">{categoryName}</span>
          <h1 className="detail-name">{product.name}</h1>
          {product.tags && product.tags.length > 0 && (
            <div className="product-tags">
              {product.tags.map((id) => (
                <span key={id} className="product-tag">
                  {PRODUCT_TAGS.find((t) => t.id === id)?.name || id}
                </span>
              ))}
            </div>
          )}

          {product.salePrice ? (
            <div className="detail-price-group">
              <p className="detail-price sale">{formatPrice(product.salePrice)}</p>
              <p className="detail-price-original">{formatPrice(product.price)}</p>
              {product.promoLabel && <span className="detail-promo-tag">{product.promoLabel}</span>}
            </div>
          ) : (
            <p className="detail-price">{formatPrice(product.price)}</p>
          )}

          {product.layaway?.enabled && (
            <div className="layaway-terms">
              <span className="layaway-icon">&#128179;</span>
              <div>
                <p className="layaway-title">Layaway Available</p>
                <p className="layaway-detail">
                  {formatPrice(product.layaway.amountPerPayday)}/payday for {product.layaway.numberOfMonths} months
                </p>
              </div>
            </div>
          )}

          {product.description && (
            <div className="detail-description">
              <h3>Description</h3>
              <p>{product.description}</p>
            </div>
          )}

          <div className="detail-stock">
            {isOutOfStock ? (
              <span className="stock-out">Out of Stock</span>
            ) : (
              <span className="stock-in">{product.stock} in stock</span>
            )}
          </div>

          <button
            className="detail-add-to-cart"
            onClick={handleAddToCart}
            disabled={isOutOfStock || isMaxedOut}
          >
            {isOutOfStock ? 'Sold Out' : isMaxedOut ? `Max in Cart (${currentInCart})` : 'Add to Cart'}
          </button>

          {product.layaway?.enabled && (
            <button
              className="detail-add-layaway"
              onClick={handleAddLayaway}
              disabled={isOutOfStock || isMaxedOut}
            >
              Add as Layaway &middot; {formatPrice(product.layaway.amountPerPayday)}/payday
            </button>
          )}
        </div>
      </div>

      {/* Sticky Add to Cart (mobile) */}
      <div className="sticky-cart-bar">
        <div className="sticky-cart-price">{formatPrice(product.price)}</div>
        <button
          className="sticky-cart-btn"
          onClick={handleAddToCart}
          disabled={isOutOfStock || isMaxedOut}
        >
          {isOutOfStock ? 'Sold Out' : isMaxedOut ? 'Max Added' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
