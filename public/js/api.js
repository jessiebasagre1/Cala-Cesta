// public/js/api.js
class CalaCestaAPI {
    constructor(baseURL = window.location.origin) {
        this.baseURL = baseURL;
    }

    async request(endpoint, options = {}) {
        const token = localStorage.getItem('token');
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { Authorization: `Bearer ${token}` })
            },
            ...options
        };

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, config);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    async getShops(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.request(`/api/shops${query ? `?${query}` : ''}`);
    }

    async getProducts(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await this.request(`/api/products${query ? `?${query}` : ''}`);
    // Return the array directly
    return res.data || [];
}
}

window.api = new CalaCestaAPI();
//-------------------------------
const API_BASE = 'http://localhost:3000/api';

class ApiService {
  static async request(endpoint, options = {}) {
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      };

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE}${endpoint}`, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  static login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  }

  static register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  static getCurrentUser() {
    return this.request('/auth/me');
  }

  static logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
}

export default ApiService;