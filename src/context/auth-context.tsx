
"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  GoogleAuthProvider,
  getRedirectResult,
  signOut as firebaseSignOut,
  setPersistence,
  browserLocalPersistence,
  type User,
  type AuthError,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { isIOS } from "@/lib/utils";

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

  const handleAuthError = (err: AuthError) => {
    console.error("[Auth] error:", err);
    let message = "Could not authenticate. Please try again.";

    switch (err?.code) {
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
        message = "This domain is not authorized. Add it in Firebase Authentication settings.";
        break;
      case "auth/popup-closed-by-user":
      case "auth/cancelled-popup-request":
        message = "Sign-in was cancelled.";
        break;
    }

    setError(message);
    toast({
      variant: "destructive",
      title: "Authentication Error",
      description: message,
    });
  };

  const clearError = () => setError(null);

  useEffect(() => {
    setPersistence(auth, browserLocalPersistence);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      console.log("Auth state changed:", currentUser);
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Alternative approach to handle redirect
  useEffect(() => {
    const checkRedirectOnLoad = async () => {
      // Check if we're coming back from a redirect by looking for specific URL patterns
      const isRedirectBack = window.location.hash.includes('google') || 
                            window.location.search.includes('google') ||
                            window.location.search.includes('state') ||
                            window.location.search.includes('code');

      if (isRedirectBack) {
        console.log("Detected redirect back from Google auth");
        setLoading(true);
        
        try {
          const result = await getRedirectResult(auth);
          console.log("Redirect result after detection:", result);
          
          if (result?.user) {
            setUser(result.user);
            toast({
              title: "Signed In",
              description: "You have successfully signed in.",
            });
            
            // Clean the URL
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        } catch (err) {
          console.error("Redirect result error:", err);
          handleAuthError(err as AuthError);
        } finally {
          setLoading(false);
        }
      }
    };

    checkRedirectOnLoad();
  }, []);

  const signInWithGoogle = async () => {
    clearError();
    setLoading(true);
    const googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: "select_account" });
    
    try {
      const shouldUseRedirect = isIOS() || window.matchMedia("(max-width: 768px)").matches;
      console.log("Signing in with Google, using redirect:", shouldUseRedirect);

      if (shouldUseRedirect) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        await signInWithPopup(auth, googleProvider);
        toast({
          title: "Signed In",
          description: "You have successfully signed in.",
        });
        setLoading(false);
      }
    } catch (err) {
      console.error("Sign in error:", err);
      handleAuthError(err as AuthError);
      setLoading(false);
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
      {children}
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
