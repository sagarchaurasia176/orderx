import type { Product } from "../products/types";

export function orderOptions(products: Product[]) {
  return products.filter(p => !p.archived).flatMap(product =>
    product.variants.filter(v => v.available).map(v => ({
      productId: product.id, variantId: v.id, label: product.name + " · " + v.label, price: v.pricePaise,
    })));
}
