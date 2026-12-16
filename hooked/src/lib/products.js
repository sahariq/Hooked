/** True once at least one photo has been added to the product in Admin -> Products. */
export const hasPhoto = (product) => Array.isArray(product?.images) && product.images.length > 0;
