import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface InventoryItem {
  id?: string;
  name: string;
  category: string;
  type?: string;
  price: number;
  quantity: number;
  store_name?: string;
}

export interface OrderCreate {
  customer_name: string;
  store_name: string;
  total_amount: number;
  items: any[];
  delivery_address: string;
  delivery_lat?: number;
  delivery_lng?: number;
}

export const inventoryApi = {
  getAll: (search?: string, category?: string) => 
    api.get<InventoryItem[]>('/inventory/', { params: { search, category } }),
  
  add: (item: InventoryItem) => 
    api.post<InventoryItem>('/inventory/', item),
  
  uploadCsv: (file: File, storeName: string) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/inventory/upload-csv?store_name=${encodeURIComponent(storeName)}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

export const ordersApi = {
  create: (order: OrderCreate) => 
    api.post('/orders/', order),
  
  getByStatus: (status: string) => 
    api.get('/orders/', { params: { status } }),
  
  getByStore: (storeName: string) => 
    api.get('/orders/', { params: { store_name: storeName } }),
  
  updateStatus: (orderId: string, status: string) => 
    api.patch(`/orders/${orderId}/status?status=${status}`)
};

export const usersApi = {
  register: (data: { name: string, role: string, email: string }) => 
    api.post('/users/register', data),
  
  login: (email: string, role: string) => 
    api.post('/users/login', { email, role })
};

export default api;
