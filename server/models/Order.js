const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    sku: { type: String, trim: true },
    name: { type: String, trim: true, required: true },
    image: { type: String, trim: true },
    color: { type: String, trim: true },
    size: { type: String, trim: true },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
      get: (value) => Number(value.toFixed(2)),
      set: (value) => Number(value.toFixed(2)),
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
      get: (value) => Number(value.toFixed(2)),
      set: (value) => Number(value.toFixed(2)),
    },
    currency: {
      type: String,
      default: 'KRW',
      uppercase: true,
      trim: true,
    },
  },
  { _id: false }
);

const OrderPricingSchema = new mongoose.Schema(
  {
    subtotal: {
      type: Number,
      required: true,
      min: 0,
      get: (value) => Number(value.toFixed(2)),
      set: (value) => Number(value.toFixed(2)),
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
      get: (value) => Number(value.toFixed(2)),
      set: (value) => Number(value.toFixed(2)),
    },
    shipping: {
      type: Number,
      default: 0,
      min: 0,
      get: (value) => Number(value.toFixed(2)),
      set: (value) => Number(value.toFixed(2)),
    },
    tax: {
      type: Number,
      default: 0,
      min: 0,
      get: (value) => Number(value.toFixed(2)),
      set: (value) => Number(value.toFixed(2)),
    },
    total: {
      type: Number,
      required: true,
      min: 0,
      get: (value) => Number(value.toFixed(2)),
      set: (value) => Number(value.toFixed(2)),
    },
    currency: {
      type: String,
      default: 'KRW',
      uppercase: true,
      trim: true,
    },
  },
  { _id: false }
);

const OrderShippingSchema = new mongoose.Schema(
  {
    recipient: { type: String, trim: true, required: true },
    phone: { type: String, trim: true },
    address1: { type: String, trim: true, required: true },
    address2: { type: String, trim: true },
    postalCode: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true, default: 'KR' },
    memo: { type: String, trim: true },
  },
  { _id: false }
);

const OrderPaymentSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      enum: ['card', 'bank_transfer', 'virtual_account', 'mobile', 'cash', 'point', 'other'],
      default: 'card',
    },
    status: {
      type: String,
      enum: ['pending', 'authorized', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    transactionId: { type: String, trim: true },
    paidAt: { type: Date },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cart: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cart',
    },
    items: {
      type: [OrderItemSchema],
      validate: [
        {
          validator: (items) => Array.isArray(items) && items.length > 0,
          message: '주문에는 최소 1개의 상품이 필요합니다.',
        },
      ],
    },
    pricing: {
      type: OrderPricingSchema,
      required: true,
    },
    shipping: {
      type: OrderShippingSchema,
      required: true,
    },
    payment: {
      type: OrderPaymentSchema,
      required: true,
      default: () => ({}),
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    // 취소 정보 (주문 취소 시 기록)
    cancellation: {
      cancelledAt: { type: Date },
      cancelledBy: {
        type: String,
        enum: ['customer', 'admin', 'system'],
        default: 'customer',
      },
      cancelledByUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      reason: {
        type: String,
        enum: [
          'customer_request',
          'out_of_stock',
          'payment_failed',
          'duplicate_order',
          'fraudulent',
          'other',
        ],
      },
      reasonDetail: { type: String, trim: true },
      refundStatus: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed', 'not_required'],
        default: 'pending',
      },
      refundAmount: { type: Number, min: 0 },
      refundedAt: { type: Date },
    },
  },
  { timestamps: true }
);

OrderSchema.pre('validate', function deriveTotals(next) {
  if (Array.isArray(this.items)) {
    this.items = this.items.map((item) => {
      const unitPrice = Number.isFinite(item.unitPrice) ? item.unitPrice : 0;
      const quantity = Number.isFinite(item.quantity) ? item.quantity : 0;
      const lineTotal = Number.isFinite(item.lineTotal) ? item.lineTotal : unitPrice * quantity;
      return {
        ...item,
        lineTotal,
      };
    });
  }

  if (this.pricing) {
    const subtotal =
      Number.isFinite(this.pricing.subtotal) && this.pricing.subtotal >= 0
        ? this.pricing.subtotal
        : this.items.reduce((acc, item) => acc + (item.lineTotal || 0), 0);

    const discount = Number.isFinite(this.pricing.discount) ? this.pricing.discount : 0;
    const shipping = Number.isFinite(this.pricing.shipping) ? this.pricing.shipping : 0;
    const tax = Number.isFinite(this.pricing.tax) ? this.pricing.tax : 0;

    const total =
      Number.isFinite(this.pricing.total) && this.pricing.total >= 0
        ? this.pricing.total
        : subtotal - discount + shipping + tax;

    this.pricing.subtotal = subtotal;
    this.pricing.discount = discount;
    this.pricing.shipping = shipping;
    this.pricing.tax = tax;
    this.pricing.total = total;
  }

  next();
});

OrderSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_, ret) => {
    delete ret._id;
  },
});

module.exports = mongoose.model('Order', OrderSchema);


