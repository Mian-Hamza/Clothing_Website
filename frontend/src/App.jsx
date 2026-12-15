import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";

import { useAuthStore } from "./store/authStore";

import ScrollToTop from "./components/ui/ScrollToTop";
import ProtectedRoute from "./components/ui/ProtectedRoute";
import AdminRoute from "./components/ui/AdminRoute";
import MainLayout from "./components/layout/MainLayout";
import AdminLayout from "./components/layout/AdminLayout";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Account from "./pages/Account";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

import Dashboard from "./pages/admin/Dashboard";
import AdminProducts from "./pages/admin/Products";
import AdminOrders from "./pages/admin/Orders";
import OrderSuccess from "./pages/OrderSuccess";
import ProductForm from "./pages/admin/ProductForm";
import Categories from "./pages/admin/Categories";
import Reports from "./pages/admin/Reports";

export default function App() {
  const init = useAuthStore((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Store */}
        <Route element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="product/:slug" element={<ProductDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />

          {/* Logged-in customers only */}
          <Route element={<ProtectedRoute />}>
            <Route path="checkout" element={<Checkout />} />
            <Route path="account" element={<Account />} />
            <Route path="order-success/:id" element={<OrderSuccess />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Admin dashboard (separate layout, admin only) */}
        <Route path="admin" element={<AdminRoute />}>
  <Route element={<AdminLayout />}>
    <Route index element={<Dashboard />} />
    <Route path="orders" element={<AdminOrders />} />
    <Route path="products" element={<AdminProducts />} />
    <Route path="products/new" element={<ProductForm />} />
    <Route path="products/:id" element={<ProductForm />} />
    <Route path="categories" element={<Categories />} />
    <Route path="reports" element={<Reports />} />
  </Route>
</Route>
      </Routes>
    </>
  );
}