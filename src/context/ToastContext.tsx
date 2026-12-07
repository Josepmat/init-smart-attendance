import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info', duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message, duration }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast }}>
      {children}
      
      {/* Dynamic Toast Renderer Container */}
      <div style={toastContainerStyle}>
        {toasts.map((toast) => (
          <div 
            key={toast.id} 
            className={`glass-panel`}
            style={{
              ...toastStyle,
              borderColor: getToastBorderColor(toast.type),
              boxShadow: getToastBoxShadow(toast.type),
            }}
            onClick={() => removeToast(toast.id)}
          >
            <div style={indicatorStyle(toast.type)} />
            <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>{toast.message}</span>
            <button style={closeButtonStyle}>&times;</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

// Styling Object declarations
const toastContainerStyle: React.CSSProperties = {
  position: 'fixed',
  bottom: '24px',
  right: '24px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  zIndex: 9999,
  maxWidth: '380px',
  width: 'calc(100% - 48px)',
  pointerEvents: 'none'
};

const toastStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '14px 18px',
  borderRadius: '10px',
  background: 'rgba(23, 23, 23, 0.9)',
  color: '#fff',
  gap: '12px',
  cursor: 'pointer',
  pointerEvents: 'auto',
  animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
  position: 'relative',
  overflow: 'hidden',
  borderLeft: '4px solid'
};

const indicatorStyle = (type: ToastType): React.CSSProperties => {
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '4px',
    backgroundColor: getToastColor(type)
  };
};

const closeButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: 'rgba(255,255,255,0.4)',
  fontSize: '1.2rem',
  cursor: 'pointer',
  marginLeft: 'auto',
  paddingLeft: '10px',
  lineHeight: 1
};

const getToastColor = (type: ToastType): string => {
  switch (type) {
    case 'success': return '#00FF88';
    case 'error': return '#FF3B30';
    case 'warning': return '#FFCC00';
    case 'info':
    default: return '#00D2FF';
  }
};

const getToastBorderColor = (type: ToastType): string => {
  switch (type) {
    case 'success': return 'rgba(0, 255, 136, 0.3)';
    case 'error': return 'rgba(255, 59, 48, 0.3)';
    case 'warning': return 'rgba(255, 204, 0, 0.3)';
    case 'info':
    default: return 'rgba(0, 210, 255, 0.3)';
  }
};

const getToastBoxShadow = (type: ToastType): string => {
  switch (type) {
    case 'success': return '0 8px 32px rgba(0, 255, 136, 0.15)';
    case 'error': return '0 8px 32px rgba(255, 59, 48, 0.15)';
    case 'warning': return '0 8px 32px rgba(255, 204, 0, 0.15)';
    case 'info':
    default: return '0 8px 32px rgba(0, 210, 255, 0.15)';
  }
};

// Insert keyframes into document
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.innerHTML = `
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
  document.head.appendChild(style);
}
