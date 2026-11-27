import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import CategoryFilter from '../components/CategoryFilter';
import SkeletonGrid from '../components/SkeletonGrid';
import { getProducts } from '../services/firebase';
import { PRODUCT_TAGS } from '@shared/constants';
import type { Product } from '@shared/types';

type SortOption = 'newest' | 'price-low' | 'price-high' | 'name';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const categoryParam = searchParams.get('category') as string | null;
  const selectedCategory = categoryParam || 'all';
  const selectedTag = searchParams.get('tag') || 'all';

  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true);
        setError(null);
        const data = await getProducts();
        setProducts(data);
      } catch (err) {
        console.error('Error fetching products:', err);
        setError('Unable to load products. Please try again later.');
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // Filter by category (or promos)
  let filteredProducts =
    selectedCategory === 'all'
      ? products
      : selectedCategory === 'promos'
      ? products.filter((p) => p.salePrice || p.promoLabel)
      : products.filter((p) => p.category === selectedCategory);

  // Filter by tag (combines with the category filter)
  if (selectedTag !== 'all') {
    filteredProducts = filteredProducts.filter((p) => p.tags?.includes(selectedTag));
  }

  // Filter by search
  if (searchQuery.trim()) {
    const query = searchQuery.toLowerCase();
    filteredProducts = filteredProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query)
    );
  }

  // Sort
  filteredProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case 'price-low':
        return a.price - b.price;
      case 'price-high':
        return b.price - a.price;
      case 'name':
        return a.name.localeCompare(b.name);
      case 'newest':
      default:
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
    }
  });

  // Update one filter while keeping the other.
  const updateFilter = (key: 'category' | 'tag', value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const handleCategoryChange = (category: string) => updateFilter('category', category);
  const handleTagChange = (tag: string) => updateFilter('tag', tag);

  return (
    <div className="products-page">
      <div className="products-header">
        <h1>Our Products</h1>
        <p>{filteredProducts.length} items available</p>
      </div>

      {/* Search Bar */}
      <div className="search-bar">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          type="text"
          placeholder="Search products..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
        {searchQuery && (
          <button className="search-clear" onClick={() => setSearchQuery('')}>
            &times;
          </button>
        )}
      </div>

      {/* Category Filter + Sort */}
      <div className="filter-sort-row">
        <CategoryFilter selected={selectedCategory} onSelect={handleCategoryChange} />
        <select
          className="sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
        >
          <option value="newest">Newest</option>
          <option value="price-low">Price: Low to High</option>
          <option value="price-high">Price: High to Low</option>
          <option value="name">Name: A-Z</option>
        </select>
      </div>

      {/* Tag Filter */}
      <div className="category-filter tag-filter">
        <button
          className={`category-btn ${selectedTag === 'all' ? 'active' : ''}`}
          onClick={() => handleTagChange('all')}
        >
          All Tags
        </button>
        {PRODUCT_TAGS.map((tag) => (
          <button
            key={tag.id}
            className={`category-btn ${selectedTag === tag.id ? 'active' : ''}`}
            onClick={() => handleTagChange(tag.id)}
          >
            {tag.name}
          </button>
        ))}
      </div>

      {loading && <SkeletonGrid />}

      {error && (
        <div className="error-state">
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && filteredProducts.length === 0 && (
        <div className="empty-state">
          <p>No products found{searchQuery ? ` for "${searchQuery}"` : ' in this category'}.</p>
        </div>
      )}

      {!loading && !error && filteredProducts.length > 0 && (
        <div className="products-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
