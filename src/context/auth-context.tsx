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
        message = `This domain (${window.location.hostname}) is not authorized. Please add it to Firebase Authorized Domains.`;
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
      // Check for redirect result first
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

      // Set up the auth state listener
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (isMounted) {
          setUser(currentUser);
          setLoading(false);
        }
      });

      return () => {
        isMounted = false;
        unsubscribe();
      };
    };

    initializeAuth();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithGoogle = async () => {
    clearError();
    setLoading(true);

    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
    );

    if (isMobile) {
        sessionStorage.setItem(REDIRECT_KEY, "true");
        await signInWithRedirect(auth, googleProvider);
        return; 
    }

    try {
        await signInWithPopup(auth, googleProvider);
        toast({
          title: "Signed In",
          description: "You have successfully signed in.",
        });
        setLoading(false);
    } catch (popupError) {
        const authError = popupError as AuthError;
        // If the popup fails for any reason (blocked, closed, etc.), fall back to redirect.
        // This is more robust for environments like iframes (e.g., Cloud Workstations).
        try {
            sessionStorage.setItem(REDIRECT_KEY, "true");
            await signInWithRedirect(auth, googleProvider);
        } catch (redirectError) {
            handleAuthError(redirectError as AuthError);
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
