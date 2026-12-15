// Keep these in sync with backend/src/controllers/order.controller.js
export const SHIPPING_FEE = 250;
export const FREE_SHIPPING_ABOVE = 10000;
export const MAX_QTY_PER_ITEM = 10;

export const calcShipping = (subtotal) =>
  subtotal === 0 || subtotal >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;