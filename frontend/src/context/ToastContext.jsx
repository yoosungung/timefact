import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import Toast from '../components/Toast';

const ToastContext = createContext();

export const useToast = () => {
    return useContext(ToastContext);
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type = 'info') => {
        const id = Date.now();
        setToasts((prevToasts) => [...prevToasts, { id, message, type }]);

        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            removeToast(id);
        }, 5000);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts((prevToasts) => prevToasts.filter((toast) => toast.id !== id));
    }, []);

    // Listen for custom events from non-React parts of the app (like api.js)
    useEffect(() => {
        const handleShowToast = (event) => {
            const { message, type } = event.detail;
            addToast(message, type);
        };

        window.addEventListener('show-toast', handleShowToast);

        return () => {
            window.removeEventListener('show-toast', handleShowToast);
        };
    }, [addToast]);

    return (
        <ToastContext.Provider value={{ addToast, removeToast }}>
            {children}
            <Toast toasts={toasts} removeToast={removeToast} />
        </ToastContext.Provider>
    );
};
