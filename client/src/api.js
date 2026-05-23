export const API_BASE_URL = "http://localhost:5000";

export const ENDPOINTS = {
  getMenu: { method: 'get', route: "/api/menu" },
  createOrder: { method: 'POST', route: "/api/orders" },
  getOrderStatus: { method: 'GET', route: "/api/orders" },
  getActiveOrder: { method: 'GET', route: "/api/orders/active" }
};
