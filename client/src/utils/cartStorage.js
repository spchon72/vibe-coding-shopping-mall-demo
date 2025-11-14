const CART_COUNT_KEY = 'cartItemCount';
const CART_EVENT_NAME = 'cart-count-changed';

export const loadCartCount = () => {
  if (typeof window === 'undefined') {
    return 0;
  }

  const raw = window.localStorage.getItem(CART_COUNT_KEY);
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
};

export const saveCartCount = (count) => {
  if (typeof window === 'undefined') {
    return;
  }

  const normalized = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  window.localStorage.setItem(CART_COUNT_KEY, String(normalized));
  window.dispatchEvent(new CustomEvent(CART_EVENT_NAME, { detail: normalized }));
};

export const clearCartCount = () => {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(CART_COUNT_KEY);
  window.dispatchEvent(new CustomEvent(CART_EVENT_NAME, { detail: 0 }));
};

export const CART_COUNT_EVENT = CART_EVENT_NAME;



