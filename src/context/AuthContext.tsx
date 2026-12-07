import React, { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { getFirebaseAuth, isFirebaseConfigured } from '../services/firebase';

interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  ensureAuthInitialized: () => void;
  isDemoMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const isPublicAttendanceRoute =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/attendance/');

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(!isPublicAttendanceRoute);
  const authStartedRef = useRef(false);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const ensureAuthInitialized = useCallback(() => {
    if (authStartedRef.current) return;
    authStartedRef.current = true;

    if (isFirebaseConfigured) {
      setLoading(true);
      Promise.all([getFirebaseAuth(), import('firebase/auth')])
        .then(([auth, { onAuthStateChanged }]) => {
          if (!auth) {
            setLoading(false);
            return;
          }
          unsubscribeRef.current = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
              setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName || 'Administrator'
              });
            } else {
              setUser(null);
            }
            setLoading(false);
          });
        })
        .catch(() => {
          setLoading(false);
        });
    } else {
      const demoAuth = localStorage.getItem('init_admin_auth');
      if (demoAuth) {
        setUser(JSON.parse(demoAuth));
      } else {
        setUser(null);
      }
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPublicAttendanceRoute) {
      ensureAuthInitialized();
    }
    return () => {
      unsubscribeRef.current?.();
    };
  }, [isPublicAttendanceRoute, ensureAuthInitialized]);

  const login = async (email: string, password: string) => {
    if (isFirebaseConfigured) {
      const [auth, { signInWithEmailAndPassword }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth')
      ]);
      if (!auth) {
        throw new Error('Firebase Authentication is not initialized.');
      }
      const credentials = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = credentials.user;
      setUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName || 'Administrator'
      });
    } else {
      if (email.trim().toLowerCase() === 'admin@init.org' && password === 'adminpassword123') {
        const mockUser: AuthUser = {
          uid: 'demo_admin_uid',
          email: 'admin@init.org',
          displayName: 'init() Faculty Admin'
        };
        localStorage.setItem('init_admin_auth', JSON.stringify(mockUser));
        setUser(mockUser);
      } else {
        throw new Error('Invalid email or password. Use email: admin@init.org, pass: adminpassword123 in demo mode.');
      }
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured) {
      const [auth, { signOut }] = await Promise.all([
        getFirebaseAuth(),
        import('firebase/auth')
      ]);
      if (auth) {
        await signOut(auth);
      }
    } else {
      localStorage.removeItem('init_admin_auth');
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      login, 
      logout, 
      ensureAuthInitialized,
      isDemoMode: !isFirebaseConfigured 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
