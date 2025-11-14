import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import {
  ALLOWED_CATEGORIES,
  validateProductDraft,
  checkSkuAvailability,
  createProduct,
} from '../../services/productService';
import api from '../../services/api';

const CLOUDINARY_CONFIG = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
  apiKey: import.meta.env.VITE_CLOUDINARY_API_KEY,
};

const INITIAL_FORM = {
  sku: '',
  name: '',
  price: '',
  category: ALLOWED_CATEGORIES[0],
  image: '',
  description: '',
};

const AdminProductForm = ({ mode = 'create' }) => {
  const { sku: routeSku } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [checkingSku, setCheckingSku] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [imagePreview, setImagePreview] = useState('');

  const isEditMode = useMemo(() => mode === 'edit', [mode]);

  useEffect(() => {
    const loadProduct = async () => {
      if (!isEditMode || !routeSku) {
        return;
      }

      setLoading(true);
      setApiError(null);
      try {
        const response = await api.get(`/products/${encodeURIComponent(routeSku)}`);
        setForm({
          sku: response.data.sku,
          name: response.data.name,
          price: response.data.price,
          category: response.data.category,
          image: response.data.image,
          description: response.data.description,
        });
        setImagePreview(response.data.image);
      } catch (error) {
        console.error('Failed to load product:', error);
        setApiError('상품 정보를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [isEditMode, routeSku]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));

    if (name === 'image') {
      setImagePreview(value);
    }
  };

  const handleOpenUploadWidget = () => {
    setErrors((prev) => ({ ...prev, image: undefined }));
    setApiError(null);

    if (!CLOUDINARY_CONFIG.cloudName || !CLOUDINARY_CONFIG.uploadPreset) {
      setApiError('Cloudinary 설정이 누락되었습니다. 환경변수를 확인하세요.');
      return;
    }

    if (!window.cloudinary || !window.cloudinary.createUploadWidget) {
      setApiError('Cloudinary 위젯을 불러오지 못했습니다.');
      return;
    }

    const widget = window.cloudinary.createUploadWidget(
      {
        cloudName: CLOUDINARY_CONFIG.cloudName,
        uploadPreset: CLOUDINARY_CONFIG.uploadPreset,
        apiKey: CLOUDINARY_CONFIG.apiKey,
        sources: ['local', 'url', 'camera'],
        multiple: false,
        folder: 'products',
        cropping: false,
        maxFileSize: 5 * 1024 * 1024,
        clientAllowedFormats: ['png', 'jpg', 'jpeg', 'webp'],
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary widget error:', error);
          setApiError('이미지 업로드 중 오류가 발생했습니다.');
          return;
        }

        if (result.event === 'success') {
          const secureUrl = result.info?.secure_url;
          setForm((prev) => ({ ...prev, image: secureUrl }));
          setImagePreview(secureUrl);
        }
      }
    );

    widget.open();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError(null);
    setSubmitSuccess(false);

    const validation = validateProductDraft(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    if (!isEditMode) {
      setCheckingSku(true);
      try {
        const { available } = await checkSkuAvailability(form.sku);
        if (!available) {
          setErrors((prev) => ({ ...prev, sku: '이미 사용 중인 SKU 입니다.' }));
          setCheckingSku(false);
          return;
        }
      } catch (error) {
        console.error('SKU check failed:', error);
        setApiError('SKU 중복 확인 중 오류가 발생했습니다.');
        setCheckingSku(false);
        return;
      }
      setCheckingSku(false);
    }

    try {
      setLoading(true);

      if (isEditMode) {
        await api.put(`/products/${encodeURIComponent(form.sku)}`, form);
      } else {
        await createProduct(form);
      }

      setSubmitSuccess(true);
      setTimeout(() => {
        navigate('/admin/products');
      }, 800);
    } catch (error) {
      console.error('Failed to submit product:', error);
      if (error.response?.status === 409 || error.code === 'SKU_DUPLICATED' || error.code === 'SKU_CONFLICT') {
        setErrors((prev) => ({ ...prev, sku: '이미 사용 중인 SKU 입니다.' }));
      } else if (error.details) {
        setErrors(error.details);
      } else {
        setApiError('상품 저장에 실패했습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!isEditMode || !form.sku) return;
    if (!window.confirm('이 상품을 삭제하시겠습니까?')) return;

    try {
      setLoading(true);
      await api.delete(`/products/${encodeURIComponent(form.sku)}`);
      navigate('/admin/products');
    } catch (error) {
      console.error('Failed to delete product:', error);
      setApiError('상품 삭제에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout
      title={isEditMode ? 'Edit Product' : 'Add Product'}
      description="상품 정보를 작성하고 저장하세요."
    >
      <div className="admin-form-scroll">
        <form className="admin-product-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-grid admin-grid-cols-2">
          <div className="admin-form-group">
            <label htmlFor="sku">상품 ID (SKU)</label>
            <input
              id="sku"
              name="sku"
              type="text"
              placeholder="예: ZARA-2024-001"
              value={form.sku}
              onChange={handleChange}
              disabled={isEditMode}
              className={errors.sku ? 'admin-input-error' : ''}
            />
            {errors.sku && <p className="admin-error-text">{errors.sku}</p>}
          </div>

          <div className="admin-form-group">
            <label htmlFor="name">상품 이름</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="상품 이름을 입력하세요"
              value={form.name}
              onChange={handleChange}
              className={errors.name ? 'admin-input-error' : ''}
            />
            {errors.name && <p className="admin-error-text">{errors.name}</p>}
          </div>

          <div className="admin-form-group">
            <label htmlFor="price">상품 가격 (KRW)</label>
            <input
              id="price"
              name="price"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={form.price}
              onChange={handleChange}
              className={errors.price ? 'admin-input-error' : ''}
            />
            {errors.price && <p className="admin-error-text">{errors.price}</p>}
          </div>

          <div className="admin-form-group">
            <label htmlFor="category">카테고리</label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className={errors.category ? 'admin-input-error' : ''}
            >
              {ALLOWED_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {errors.category && <p className="admin-error-text">{errors.category}</p>}
          </div>
        </div>

        <div className="admin-form-group">
          <label htmlFor="image">상품 이미지 (Cloudinary URL)</label>
          <input
            id="image"
            name="image"
            type="url"
            placeholder="https://res.cloudinary.com/..."
            value={form.image}
            onChange={handleChange}
            className={errors.image ? 'admin-input-error' : ''}
          />
          <button type="button" className="admin-upload-button" onClick={handleOpenUploadWidget}>
            Cloudinary 업로드
          </button>
          {errors.image && <p className="admin-error-text">{errors.image}</p>}
          {imagePreview && (
            <div className="admin-image-preview">
              <img src={imagePreview} alt="상품 미리보기" />
            </div>
          )}
        </div>

        <div className="admin-form-group">
          <label htmlFor="description">상품 상세 설명 (선택)</label>
          <textarea
            id="description"
            name="description"
            rows={6}
            placeholder="상품의 특징, 소재, 관리 방법 등을 입력하세요."
            value={form.description}
            onChange={handleChange}
            className={errors.description ? 'admin-input-error' : ''}
          />
          {errors.description && <p className="admin-error-text">{errors.description}</p>}
        </div>

        {apiError && <p className="admin-error-banner">{apiError}</p>}
        {submitSuccess && <p className="admin-success-banner">상품이 저장되었습니다.</p>}

        <div className="admin-form-actions">
          <button
            type="submit"
            className="home-admin-link"
            disabled={loading || checkingSku}
          >
            {isEditMode ? 'Update Product' : 'Create Product'}
          </button>

          <button
            type="button"
            className="home-admin-logout"
            onClick={() => navigate('/admin/products')}
            disabled={loading}
          >
            Cancel
          </button>

          {isEditMode && (
            <button
              type="button"
              className="admin-delete-button"
              onClick={handleDelete}
              disabled={loading}
            >
              Delete Product
            </button>
          )}
        </div>
        </form>
      </div>
    </AdminLayout>
  );
};

export default AdminProductForm;

