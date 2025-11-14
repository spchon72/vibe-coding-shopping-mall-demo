const Cart = require('../models/Cart');

const formatCart = (cart) => {
  if (!cart) return null;

  return {
    id: cart.id,
    user: cart.user,
    items: cart.items.map((item) => ({
      product: item.product,
      quantity: item.quantity,
      price: item.price,
      color: item.color,
      size: item.size,
      nameSnapshot: item.nameSnapshot,
      imageSnapshot: item.imageSnapshot,
    })),
    status: cart.status,
    currency: cart.currency,
    totalQuantity: cart.totalQuantity,
    totalPrice: cart.totalPrice,
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
};

exports.getCartById = async (req, res, next) => {
  try {
    const cart = await Cart.findById(req.params.cartId).populate('items.product', 'sku name price image');
    if (!cart) {
      return res.status(404).json({ message: '장바구니를 찾을 수 없습니다.' });
    }

    res.json(formatCart(cart));
  } catch (error) {
    next(error);
  }
};

exports.getActiveCartByUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const cart = await Cart.findOne({ user: userId, status: 'active' }).populate(
      'items.product',
      'sku name price image'
    );

    if (!cart) {
      return res.status(404).json({ message: '활성 장바구니가 없습니다.' });
    }

    res.json(formatCart(cart));
  } catch (error) {
    next(error);
  }
};

exports.createCart = async (req, res, next) => {
  try {
    const { user, items, status, currency } = req.body;

    if (!user) {
      return res.status(400).json({ message: '사용자 ID는 필수입니다.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: '장바구니에는 최소 한 개의 상품이 필요합니다.' });
    }

    const cart = await Cart.create({
      user,
      items,
      status: status || 'active',
      currency: currency ? currency.trim() : undefined,
    });

    const populatedCart = await cart.populate('items.product', 'sku name price image');

    res.status(201).json(formatCart(populatedCart));
  } catch (error) {
    next(error);
  }
};

exports.updateCart = async (req, res, next) => {
  try {
    const updates = { ...req.body };

    if (updates.currency) {
      updates.currency = updates.currency.trim();
    }

    if (updates.items && (!Array.isArray(updates.items) || updates.items.length === 0)) {
      return res.status(400).json({ message: '장바구니에는 최소 한 개의 상품이 필요합니다.' });
    }

    const cart = await Cart.findByIdAndUpdate(req.params.cartId, updates, {
      new: true,
      runValidators: true,
    }).populate('items.product', 'sku name price image');

    if (!cart) {
      return res.status(404).json({ message: '장바구니를 찾을 수 없습니다.' });
    }

    res.json(formatCart(cart));
  } catch (error) {
    next(error);
  }
};

exports.deleteCart = async (req, res, next) => {
  try {
    const cart = await Cart.findByIdAndDelete(req.params.cartId);

    if (!cart) {
      return res.status(404).json({ message: '장바구니를 찾을 수 없습니다.' });
    }

    res.json({ message: '장바구니가 삭제되었습니다.', cartId: req.params.cartId });
  } catch (error) {
    next(error);
  }
};

exports.removeCartItem = async (req, res, next) => {
  try {
    const { cartId } = req.params;
    const { productId, color = '', size = '' } = req.body || {};

    if (!productId) {
      return res.status(400).json({ message: '상품 ID는 필수입니다.' });
    }

    const normalizedColor = color.trim();
    const normalizedSize = size.trim();

    const cart = await Cart.findById(cartId);

    if (!cart) {
      return res.status(404).json({ message: '장바구니를 찾을 수 없습니다.' });
    }

    const originalLength = cart.items.length;

    cart.items = cart.items.filter((item) => {
      const sameProduct = item.product?.toString() === productId;
      const sameColor = (item.color || '') === normalizedColor;
      const sameSize = (item.size || '') === normalizedSize;
      return !(sameProduct && sameColor && sameSize);
    });

    if (cart.items.length === originalLength) {
      return res.status(404).json({ message: '해당 상품을 장바구니에서 찾을 수 없습니다.' });
    }

    await cart.save();
    await cart.populate('items.product', 'sku name price image');

    res.json(formatCart(cart));
  } catch (error) {
    next(error);
  }
};

exports.updateCartItem = async (req, res, next) => {
  try {
    const { cartId } = req.params;
    const { productId, quantity, color = '', size = '' } = req.body || {};

    if (!productId || !Number.isFinite(Number(quantity))) {
      return res.status(400).json({ message: '상품 ID와 수량이 필요합니다.' });
    }

    const normalizedQuantity = Number(quantity);
    if (normalizedQuantity < 1) {
      return res.status(400).json({ message: '수량은 1 이상이어야 합니다.' });
    }

    const cart = await Cart.findById(cartId);

    if (!cart) {
      return res.status(404).json({ message: '장바구니를 찾을 수 없습니다.' });
    }

    const normalizedColor = color.trim();
    const normalizedSize = size.trim();

    const item = cart.items.find((cartItem) => {
      const sameProduct = cartItem.product?.toString() === productId;
      const sameColor = (cartItem.color || '') === normalizedColor;
      const sameSize = (cartItem.size || '') === normalizedSize;
      return sameProduct && sameColor && sameSize;
    });

    if (!item) {
      return res.status(404).json({ message: '해당 상품을 장바구니에서 찾을 수 없습니다.' });
    }

    item.quantity = normalizedQuantity;

    await cart.save();
    await cart.populate('items.product', 'sku name price image');

    res.json(formatCart(cart));
  } catch (error) {
    next(error);
  }
};


