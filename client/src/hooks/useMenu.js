import { useState, useEffect } from 'react';
import { commonApi } from '../apiClient';
import { ENDPOINTS } from '../api';

export default function useMenu(initialSortBy = 'id', initialOrder = 'ASC', initialCategory = []) {
  const [menuItems, setMenuItems] = useState([]);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [order, setOrder] = useState(initialOrder);
  const [category, setCategory] = useState(initialCategory);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMenu = async () => {
      setLoading(true);
      setError(null);
      const response = await commonApi({ action: ENDPOINTS.getMenu, payload: { sortBy, order, category } });

      if (response?.status === 'success') {
        setMenuItems(response.data);
      } else {
        setMenuItems([]);
        setError('Failed to scan stellar menu coordinates.');
      }
      setLoading(false);
    };

    fetchMenu();
  }, [sortBy, order, category]);

  // Return the data state and the updater functions for the UI to consume
  return {
    menuItems,
    loading,
    error,
    sortBy,
    order,
    category,
    setCategory,
    setSortBy,
    setOrder
  };
}

