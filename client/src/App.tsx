import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Confirmation from "./pages/Confirmation";
import AdminLayout from "./admin/AdminLayout";
import Orders from "./admin/Orders";
import Products from "./admin/Products";
import Categories from "./admin/Categories";
import Settings from "./admin/Settings";

export default function App() {
  return (
    <Routes>
      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<Orders />} />
        <Route path="products" element={<Products />} />
        <Route path="categories" element={<Categories />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="food" element={<Menu type="food" />} />
        <Route path="podi" element={<Menu type="podi" />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order/:code" element={<Confirmation />} />
        <Route path="*" element={<p className="text-center py-16">Page not found.</p>} />
      </Route>
    </Routes>
  );
}
