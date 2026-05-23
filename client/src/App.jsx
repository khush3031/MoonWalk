import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Menu from './pages/Menu';
import OrderStatus from './pages/OrderStatus';

export default function App() {
  return (
    <Router>
      <Routes>
        {/* Landing Page Route */}
        <Route path="/" element={<Home />} />
        
        {/* New Menu Page Route */}
        <Route path="/menu" element={<Menu />} />

        {/* Order Status with Countdown Timer */}
        <Route path="/order-status/:orderId" element={<OrderStatus />} />
      </Routes>
    </Router>
  );
}
