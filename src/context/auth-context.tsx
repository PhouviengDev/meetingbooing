
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signInWithRedirect, 
  signOut as firebaseSignOut,
  AuthError,
  User,
  GoogleAuthProvider,
  getRedirectResult
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({
    prompt: 'select_account',
    login_hint: ''
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    const handleRedirect = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (result?.user) {
          toast({
            title: "Signed In",
            description: "You have successfully signed in.",
          });
        }
      } catch (error) {
        handleAuthError(error as AuthError);
      }
    };

    handleRedirect();

    return () => unsubscribe();
  }, [toast]);

  const clearError = () => setError(null);

  const handleAuthError = (error: AuthError) => {
    console.error("Authentication error:", error);
    
    if (error.code === 'auth/popup-closed-by-user') {
      return;
    }

    let errorMessage = "Could not authenticate. Please try again.";
    
    switch (error.code) {
      case 'auth/account-exists-with-different-credential':
        errorMessage = "An account already exists with this email.";
        break;
      case 'auth/popup-blocked':
        errorMessage = "Popup was blocked. Please allow popups for this site.";
        break;
      case 'auth/network-request-failed':
        errorMessage = "Network error. Please check your connection.";
        break;
    }

    setError(errorMessage);
    toast({
      variant: "destructive",
      title: "Authentication Error",
      description: errorMessage,
    });
  };

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      clearError();
      window.focus();
      await new Promise(resolve => setTimeout(resolve, 100));

      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

      if (isMobile) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        // Fixed Promise.race implementation
        try {
          const popupPromise = signInWithPopup(auth, googleProvider);
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Popup timeout')), 5000);
          });
          
          await Promise.race([popupPromise, timeoutPromise]);
          
          toast({
            title: "Signed In",
            description: "You have successfully signed in.",
          });
        } catch (popupError) {
          console.log('Popup failed, falling back to redirect', popupError);
          await signInWithRedirect(auth, googleProvider);
        }
      }
    } catch (error) {
      handleAuthError(error as AuthError);
    } finally {
      setLoading(false);
    }
  };
  
  const signOut = async () => {
    try {
      setLoading(true);
      await firebaseSignOut(auth);
      toast({
        title: "Signed Out",
        description: "You have successfully signed out.",
      });
    } catch (error) {
      console.error("Error signing out: ", error);
      toast({
        variant: "destructive",
        title: "Sign-out Error",
        description: "Could not sign out. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      error,
      signInWithGoogle, 
      signOut,
      clearError
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
