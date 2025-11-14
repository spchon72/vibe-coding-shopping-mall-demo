import api from './api';

export const ALLOWED_CATEGORIES = Object.freeze(['상위', '하위', '신발', '악세사리']);

const REQUIRED_FIELDS = ['sku', 'name', 'price', 'category', 'image'];

const formatSku = (sku) => sku?.trim();

const formatName = (name) => name?.trim();

const parsePrice = (price) => {
  if (typeof price === 'number') {
    return price;
  }

  if (typeof price === 'string') {
    const parsed = Number(price.replace(/[^\d.]/g, ''));
    return Number.isFinite(parsed) ? parsed : NaN;
  }

  return NaN;
};

const formatDescription = (description) =>
  typeof description === 'string' ? description.trim() : '';

const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return Boolean(url.protocol && url.host);
  } catch {
    return false;
  }
};

export const validateProductDraft = (draft) => {
  const errors = {};
  const report = {
    valid: true,
    errors,
  };

  if (!draft || typeof draft !== 'object') {
    report.valid = false;
    errors.base = '상품 정보가 올바르지 않습니다.';
    return report;
  }

  for (const field of REQUIRED_FIELDS) {
    if (!draft[field] && draft[field] !== 0) {
      report.valid = false;
      errors[field] = '필수 입력 항목입니다.';
    }
  }

  const normalizedSku = formatSku(draft.sku);
  if (!normalizedSku) {
    report.valid = false;
    errors.sku = errors.sku || '상품 ID(sku)를 입력해 주세요.';
  } else if (!/^[A-Za-z0-9-_]+$/.test(normalizedSku)) {
    report.valid = false;
    errors.sku = 'sku는 영문, 숫자, -, _만 사용할 수 있습니다.';
  }

  const normalizedName = formatName(draft.name);
  if (!normalizedName) {
    report.valid = false;
    errors.name = errors.name || '상품 이름을 입력해 주세요.';
  }

  const numericPrice = parsePrice(draft.price);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    report.valid = false;
    errors.price = '상품 가격은 0보다 큰 숫자여야 합니다.';
  }

  if (!ALLOWED_CATEGORIES.includes(draft.category)) {
    report.valid = false;
    errors.category = `카테고리는 ${ALLOWED_CATEGORIES.join(', ')} 중 하나여야 합니다.`;
  }

  if (!isValidUrl(draft.image) || !draft.image.includes('cloudinary')) {
    report.valid = false;
    errors.image = 'Cloudinary 이미지 링크를 입력해 주세요.';
  }

  return report;
};

export const checkSkuAvailability = async (sku) => {
  const normalizedSku = formatSku(sku);
  if (!normalizedSku) {
    throw new Error('유효한 sku를 입력해 주세요.');
  }

  try {
    const response = await api.get(`/products/sku/${encodeURIComponent(normalizedSku)}`);
    return { available: !response.data?.exists, exists: Boolean(response.data?.exists) };
  } catch (error) {
    if (error.response?.status === 404) {
      return { available: true, exists: false };
    }

    console.error('Failed to check SKU availability:', error);
    throw error;
  }
};

const buildProductPayload = (draft) => ({
  sku: formatSku(draft.sku),
  name: formatName(draft.name),
  price: parseFloat(parsePrice(draft.price).toFixed(2)),
  category: draft.category,
  image: draft.image?.trim(),
  description: formatDescription(draft.description),
});

export const createProduct = async (draft) => {
  const { valid, errors } = validateProductDraft(draft);
  if (!valid) {
    const error = new Error('상품 정보가 올바르지 않습니다.');
    error.details = errors;
    throw error;
  }

  const skuCheck = await checkSkuAvailability(draft.sku);
  if (!skuCheck.available) {
    const error = new Error('이미 사용 중인 SKU 입니다.');
    error.code = 'SKU_DUPLICATED';
    throw error;
  }

  try {
    const payload = buildProductPayload(draft);
    const response = await api.post('/products', payload);
    return response.data;
  } catch (error) {
    console.error('Failed to create product:', error);

    if (error.response?.status === 409) {
      const conflictError = new Error('이미 사용 중인 SKU 입니다.');
      conflictError.code = 'SKU_CONFLICT';
      throw conflictError;
    }

    throw error;
  }
};

