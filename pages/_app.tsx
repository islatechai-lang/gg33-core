import type { AppProps } from "next/app";
import { queryClient } from "@/lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster as Sonner } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { PageTracker } from "@/components/PageTracker";
import { ChristmasOverlay } from "@/components/ChristmasOverlay";
import "@/index.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <PageTracker />
          <div className="dark min-h-screen bg-background relative">
            <ChristmasOverlay />
            <Component {...pageProps} />
          </div>
          <Toaster />
          <Sonner position="top-right" theme="dark" />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
