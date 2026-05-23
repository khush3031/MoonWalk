import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';

/**
 * Custom hook to manage the order status tracking state, countdown timer, and status fetching.
 * 
 * @param {string} orderId - The unique identifier of the order.
 * @returns {object} The order state, helper functions, and status flags.
 */
export default function useOrderStatus(orderId) {
  const [order, setOrder] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch order status from the API (always gets fresh remaining time from DB)
  const fetchStatus = async () => {
    if (!orderId) return;
    try {
      const url = `${API_BASE_URL}/api/orders/${orderId}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error('Failed to fetch order status');
      const data = await response.json();

      if (data?.status === 'success') {
        setOrder(data.data.order);
        setRemainingSeconds(data.data.remainingSeconds);
      } else {
        setError('Order not found.');
      }
    } catch (err) {
      console.error('Error fetching order status:', err);
      setError('Failed to load order status.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch on mount and whenever orderId changes
  useEffect(() => {
    if (orderId) {
      fetchStatus();
    }
  }, [orderId]);

  // Countdown timer — ticks every second
  useEffect(() => {
    if (remainingSeconds === null || remainingSeconds <= 0) return;

    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          fetchStatus(); // Refetch status from backend to finalize order transition in DB and update UI
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [remainingSeconds]);

  // Format seconds into MM:SS
  const formatTime = (totalSeconds) => {
    if (totalSeconds <= 0) return '00:00';
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  // Calculate progress percentage
  const getProgress = () => {
    if (!order || !order.ordpreptime || !order.created_at) return 0;
    const total = (new Date(order.ordpreptime) - new Date(order.created_at)) / 1000;
    if (total <= 0) return 100;
    const elapsed = total - (remainingSeconds || 0);
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  };

  const isReady = remainingSeconds !== null && remainingSeconds <= 0;
  const progress = getProgress();

  return {
    order,
    remainingSeconds,
    loading,
    error,
    isReady,
    progress,
    formatTime,
    fetchStatus
  };
}
