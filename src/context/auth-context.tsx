"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signInWithRedirect, 
  AuthError,
  User,
  GoogleAuthProvider,
  getRedirectResult,
  browserPopupRedirectResolver,
  signOut as firebaseSignOut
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
    prompt: 'select_account'
  });

  useEffect(() => {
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
      } finally {
        // Now set up the auth state listener *after* handling the redirect.
        const unsubscribe = onAuthStateChanged(auth, (user) => {
          setUser(user);
          setLoading(false);
        });
        return unsubscribe;
      }
    };

    const unsubscribePromise = handleRedirect();
    
    return () => {
      unsubscribePromise.then(unsubscribe => {
        if (unsubscribe) {
          unsubscribe();
        }
      });
    };
  }, [toast]);


  const clearError = () => setError(null);

  const handleAuthError = (error: AuthError) => {
    console.error("Authentication error:", error);
    
    // Don't show a toast for user-cancelled popups
    if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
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
      case 'auth/unauthorized-domain':
        errorMessage = "This domain is not authorized for authentication. Please add it in your Firebase console under Authentication -> Settings -> Authorized domains.";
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
      
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

      if (isMobile) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        try {
          await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
          toast({
            title: "Signed In",
            description: "You have successfully signed in.",
          });
        } catch (popupError) {
          const authError = popupError as AuthError;
          if (authError.code === 'auth/popup-blocked' || authError.code === 'auth/cancelled-popup-request' || authError.code === 'auth/popup-closed-by-user') {
             await signInWithRedirect(auth, googleProvider);
          } else {
            handleAuthError(authError);
          }
        }
      }
    } catch (error) {
      handleAuthError(error as AuthError);
    } finally {
      // Don't set loading to false here for redirect flow
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      if (!isMobile) {
        setLoading(false);
      }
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
      {!loading && children}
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
