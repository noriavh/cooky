import type { Product } from '@/domain/Rows';

const NonFoodNotice = ({ product }: { product: Product }) => (
  <p role="status" className="px-2.5 py-2 text-sm text-muted-foreground">
    « {product.name} » est au rayon {product.aisles.name}, qui n'est pas alimentaire.
  </p>
);

export default NonFoodNotice;
