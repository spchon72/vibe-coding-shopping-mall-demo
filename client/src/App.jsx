import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Signup from './pages/Signup';
import Login from './pages/Login';
import {
  AdminDashboard,
  AdminProducts,
  AdminOrders,
  AdminCustomers,
  AdminAdmins,
  AdminSettings,
  AdminProductForm,
} from './pages/admin';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import Orders from './pages/Orders';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/products" element={<AdminProducts />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/admin/customers" element={<AdminCustomers />} />
        <Route path="/admin/admins" element={<AdminAdmins />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="/admin/products/new" element={<AdminProductForm mode="create" />} />
        <Route path="/admin/products/:sku/edit" element={<AdminProductForm mode="edit" />} />
        <Route path="/product/:sku" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/checkout/complete" element={<OrderConfirmation />} />
        <Route path="/order/:orderId" element={<OrderConfirmation />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;


