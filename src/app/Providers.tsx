"use client";
import React from "react";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "react-hot-toast";

interface Props {
  children: React.ReactNode;
}

function Providers({ children }: Props) {
  return (
    <SessionProvider>
      {children}
      <Toaster
        position="top-center"
        containerStyle={{ top: 88, zIndex: 3000 }}
        toastOptions={{
          duration: 4500,
          style: { background: '#3a2618', color: '#f0e0bd', border: '2px solid #d9a441', fontWeight: 700 },
          error: { iconTheme: { primary: '#9b2d20', secondary: '#f0e0bd' } },
          success: { iconTheme: { primary: '#4d6b35', secondary: '#f0e0bd' } },
        }}
      />
    </SessionProvider>
  );
}

export default Providers;
