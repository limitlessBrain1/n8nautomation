import { getCategoryStyles } from '../services/formatters';

export default function CategoryBadge({ category }) {
  const styles = getCategoryStyles(category);
  const label = category || 'UNKNOWN';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${styles.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      {label}
    </span>
  );
}
