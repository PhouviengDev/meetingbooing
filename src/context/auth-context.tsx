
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

const REDIRECT_KEY = "fb_auth_redirect_in_progress";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  const clearError = () => setError(null);

  const isMobile = () => {
    if (typeof window === 'undefined') return false;
    // The 'standalone' property is a good indicator for PWA on iOS
    const isIOSPWA = ('standalone' in window.navigator) && (window.navigator as any).standalone;
    const toMatch = [
      /Android/i,
      /webOS/i,
      /iPhone/i,
      /iPad/i,
      /iPod/i,
      /BlackBerry/i,
      /Windows Phone/i
    ];
    return isIOSPWA || toMatch.some((toMatchItem) => navigator.userAgent.match(toMatchItem));
  };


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
        message = "This domain is not authorized. Please add it to the authorized domains list in your Firebase Authentication settings.";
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
    const handleRedirect = async () => {
      try {
        // Check if we are in the middle of a redirect flow
        if (localStorage.getItem(REDIRECT_KEY)) {
            localStorage.removeItem(REDIRECT_KEY);
            const result = await getRedirectResult(auth);
             if (result) {
                toast({
                    title: "Signed In",
                    description: "You have successfully signed in.",
                });
            }
        }
      } catch (err) {
        handleAuthError(err as AuthError);
      } finally {
        setLoading(false);
      }
    };
    
    handleRedirect();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if(loading) { // only set loading to false on first auth state change
            setLoading(false);
        }
    });

    return () => unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithGoogle = async () => {
    clearError();
    setLoading(true);

    try {
       if (isMobile() || isIOS()) {
        localStorage.setItem(REDIRECT_KEY, "1");
        await signInWithRedirect(auth, googleProvider);
        return;
      }

      try {
        await signInWithPopup(auth, googleProvider);
        toast({
          title: "Signed In",
          description: "You have successfully signed in.",
        });
      } catch (popupErr: any) {
        if (popupErr?.code === "auth/popup-blocked" || 
            popupErr?.code === "auth/cancelled-popup-request" || 
            popupErr?.code === "auth/popup-closed-by-user"
        ) {
          localStorage.setItem(REDIRECT_KEY, "1");
          await signInWithRedirect(auth, googleProvider);
          return;
        }
        throw popupErr;
      }
    } catch (err) {
      handleAuthError(err as AuthError);
    } finally {
      // Don't set loading to false here for redirect flow
      if (localStorage.getItem(REDIRECT_KEY) !== "1") {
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
