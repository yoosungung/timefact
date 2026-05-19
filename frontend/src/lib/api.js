import axios from 'axios';

const api = axios.create({
    baseURL: (function () {
        let url = import.meta.env.VITE_API_BASE_URL;
        if (!url) return '/api/v1';
        if (url.endsWith('/')) url = url.slice(0, -1);
        if (!url.endsWith('/api/v1')) url += '/api/v1';
        return url;
    })(),
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            if (error.response.status === 403 || (error.response.status === 400 && error.response.data.detail === "The user doesn't have enough privileges")) {
                window.dispatchEvent(new CustomEvent('show-toast', {
                    detail: {
                        message: "Permission Denied: You don't have enough privileges.",
                        type: 'error'
                    }
                }));
            }
            // Optional: Handle 401 for logout
            // if (error.response.status === 401) {
            //     localStorage.removeItem('token');
            //     window.location.href = '/login';
            // }
        }
        return Promise.reject(error);
    }
);

export const getUsers = async () => {
    const response = await api.get('/users/');
    return response.data;
};

export const getUser = async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
};

export const createUser = async (userData) => {
    const response = await api.post('/users/', userData);
    return response.data;
};

export const updateUser = async (id, userData) => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
};

export const deleteUser = async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
};

export default api;
