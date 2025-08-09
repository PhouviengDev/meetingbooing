"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  GoogleAuthProvider,
  getRedirectResult,
  signOut as firebaseSignOut,
  type User,
  type AuthError,
  browserPopupRedirectResolver,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const REDIRECT_KEY = "firebase_redirect_in_progress";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  const clearError = () => setError(null);

  const handleAuthError = (err: AuthError) => {
    console.error("[Auth] error:", err);
    const code = err?.code;

    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return;
    }

    let message = "Could not authenticate. Please try again.";

    switch (code) {
      case "auth/account-exists-with-different-credential":
        message = "An account already exists with this email.";
        break;
      case "auth/popup-blocked":
        message = "Popup was blocked. Please allow popups for this site.";
        break;
      case "auth/network-request-failed":
        message = "Network error. Please check your connection.";
        break;
      case "auth/unauthorized-domain":
        message = `This domain is not authorized for authentication. Please add '${window.location.hostname}' to the authorized domains list in your Firebase console under Authentication -> Settings -> Authorized domains.`;
        break;
    }

    setError(message);
    toast({
      variant: "destructive",
      title: "Authentication Error",
      description: message,
    });
  };

  useEffect(() => {
    let isMounted = true;
    
    const initializeAuth = async () => {
        // First, check for redirect result
        if (sessionStorage.getItem(REDIRECT_KEY)) {
            try {
                const result = await getRedirectResult(auth);
                sessionStorage.removeItem(REDIRECT_KEY);
                if (result?.user && isMounted) {
                    setUser(result.user);
                    toast({
                        title: "Signed In",
                        description: "You have successfully signed in.",
                    });
                }
            } catch (err) {
                 if (isMounted) {
                    handleAuthError(err as AuthError);
                }
            }
        }

        // Then, set up the onAuthStateChanged listener
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (isMounted) {
                setUser(currentUser);
                setLoading(false);
            }
        });

        // Cleanup subscription on unmount
        return () => {
            isMounted = false;
            unsubscribe();
        };
    };

    initializeAuth();

    return () => {
      isMounted = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const signInWithGoogle = async () => {
    clearError();
    setLoading(true);

    try {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

      if (isMobile) {
        sessionStorage.setItem(REDIRECT_KEY, "true");
        await signInWithRedirect(auth, googleProvider);
        return;
      }

      try {
        const result = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
        setUser(result.user);
        toast({
          title: "Signed In",
          description: "You have successfully signed in.",
        });
      } catch (popupError) {
        const authError = popupError as AuthError;
        if (
          authError.code === 'auth/popup-blocked' ||
          authError.code === 'auth/popup-closed-by-user' ||
          authError.code === 'auth/cancelled-popup-request'
        ) {
          sessionStorage.setItem(REDIRECT_KEY, "true");
          await signInWithRedirect(auth, googleProvider);
          return; // Redirect is in progress
        } else {
          handleAuthError(authError);
        }
      }
    } catch (err) {
      handleAuthError(err as AuthError);
    } finally {
       if (!sessionStorage.getItem(REDIRECT_KEY)) {
        setLoading(false);
      }
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      await firebaseSignOut(auth);
      setUser(null);
      toast({
        title: "Signed Out",
        description: "You have successfully signed out.",
      });
    } catch (err) {
      console.error("[Auth] signOut error:", err);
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
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        signInWithGoogle,
        signOut,
        clearError,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
