import { CATEGORIES, PRODUCT_TAGS } from '@shared/constants';

interface CategoryFilterProps {
  selected: string;
  onSelect: (category: string) => void;
  selectedTag?: string;
  onSelectTag?: (tag: string) => void;
}

export default function CategoryFilter({
  selected,
  onSelect,
  selectedTag = 'all',
  onSelectTag,
}: CategoryFilterProps) {
  return (
    <div className="category-filter">
      <button
        className={`category-btn ${selected === 'all' ? 'active' : ''}`}
        onClick={() => onSelect('all')}
      >
        All
      </button>
      <button
        className={`category-btn promo-btn ${selected === 'promos' ? 'active' : ''}`}
        onClick={() => onSelect('promos')}
      >
        Promos
      </button>
      {/* Tags work alongside the category: tap again to turn a tag off. */}
      {onSelectTag &&
        PRODUCT_TAGS.map((tag) => (
          <button
            key={tag.id}
            className={`category-btn tag-btn ${selectedTag === tag.id ? 'active' : ''}`}
            onClick={() => onSelectTag(selectedTag === tag.id ? 'all' : tag.id)}
          >
            {tag.name}
          </button>
        ))}
      {CATEGORIES.map((cat) => (
        <button
          key={cat.id}
          className={`category-btn ${selected === cat.id ? 'active' : ''}`}
          onClick={() => onSelect(cat.id)}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
