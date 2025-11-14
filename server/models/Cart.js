const mongoose = require('mongoose');

const CartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, '상품 수량은 1개 이상이어야 합니다.'],
      default: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      get: (value) => Number(value.toFixed(2)),
      set: (value) => Number(value.toFixed(2)),
    },
    color: {
      type: String,
      trim: true,
      default: '',
    },
    size: {
      type: String,
      trim: true,
      default: '',
    },
    nameSnapshot: {
      type: String,
      trim: true,
    },
    imageSnapshot: {
      type: String,
      trim: true,
    },
  },
  {
    _id: false,
  }
);

const CartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: {
      type: [CartItemSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['active', 'ordered', 'abandoned'],
      default: 'active',
    },
    currency: {
      type: String,
      default: 'KRW',
      uppercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

CartSchema.virtual('totalQuantity').get(function totalQuantity() {
  if (!this.items || !Array.isArray(this.items)) {
    return 0;
  }
  return this.items.reduce((acc, item) => {
    const qty = Number.isFinite(item?.quantity) ? item.quantity : 0;
    return acc + qty;
  }, 0);
});

CartSchema.virtual('totalPrice').get(function totalPrice() {
  if (!this.items || !Array.isArray(this.items)) {
    return 0;
  }
  return this.items.reduce((acc, item) => {
    const price = Number.isFinite(item?.price) ? item.price : 0;
    const qty = Number.isFinite(item?.quantity) ? item.quantity : 0;
    return acc + price * qty;
  }, 0);
});

CartSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_, ret) => {
    delete ret._id;
  },
});

module.exports = mongoose.model('Cart', CartSchema);


