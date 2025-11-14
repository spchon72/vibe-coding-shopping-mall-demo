const Product = require('../models/Product');

const formatProduct = (product) => {
  if (!product) return null;
  const source = product.toObject ? product.toObject() : product;
  const {
    _id,
    id,
    sku,
    name,
    price,
    category,
    image,
    description,
    createdAt,
    updatedAt,
  } = source;

  return {
    id: id || (_id ? _id.toString() : undefined),
    sku,
    name,
    price,
    category,
    image,
    description,
    createdAt,
    updatedAt,
  };
};

exports.getAllProducts = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 2, 1);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Product.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(),
    ]);

    res.json({
      items: items.map(formatProduct),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

exports.getProductBySku = async (req, res, next) => {
  try {
    const product = await Product.findOne({ sku: req.params.sku.trim() });
    if (!product) {
      return res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
    }
    res.json(formatProduct(product));
  } catch (error) {
    next(error);
  }
};

exports.checkSkuExists = async (req, res, next) => {
  try {
    const sku = req.params.sku.trim();
    const exists = await Product.exists({ sku });
    res.json({ exists: Boolean(exists) });
  } catch (error) {
    next(error);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const { sku, name, price, category, image, description } = req.body;

    if (!sku || !name || !price || !category || !image) {
      return res.status(400).json({ message: '필수 항목이 누락되었습니다.' });
    }

    const exists = await Product.exists({ sku: sku.trim() });
    if (exists) {
      return res.status(409).json({ message: '이미 사용 중인 SKU 입니다.' });
    }

    const product = await Product.create({
      sku: sku.trim(),
      name: name.trim(),
      price: Number(price),
      category,
      image: image.trim(),
      description: description ? description.trim() : '',
    });

    res.status(201).json(formatProduct(product));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: '이미 사용 중인 SKU 입니다.' });
    }
    next(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.price !== undefined) {
      updates.price = Number(updates.price);
    }
    if (updates.name) {
      updates.name = updates.name.trim();
    }
    if (updates.image) {
      updates.image = updates.image.trim();
    }
    if (updates.description !== undefined) {
      updates.description = updates.description ? updates.description.trim() : '';
    }

    const product = await Product.findOneAndUpdate(
      { sku: req.params.sku.trim() },
      updates,
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
    }

    res.json(formatProduct(product));
  } catch (error) {
    next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndDelete({ sku: req.params.sku.trim() });
    if (!product) {
      return res.status(404).json({ message: '상품을 찾을 수 없습니다.' });
    }

    res.json({ message: '상품이 삭제되었습니다.', sku: product.sku });
  } catch (error) {
    next(error);
  }
};

