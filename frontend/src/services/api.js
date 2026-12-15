
import axios from 'axios';

const api = axios.create({
    baseURL: 'https://dcasta-empanadas.onrender.com/api',
    headers: {
        'Content-Type': 'application/json'
    }
});

export default api;
