import WorldTest from './pages/__WorldTest';
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

/** Keep the app in fullscreen from the moment the user first interacts with it. */
function useAppFullscreen() {
  useEffect(() => {
    const enter = async () => {
      if (document.fullscreenElement) return;
      try {
        await document.documentElement.requestFullscreen();
        try { await (screen.orientation as any)?.lock?.('landscape'); } catch {}
      } catch {}
    };
    enter();
    const onGesture = () => { enter(); };
    document.addEventListener('pointerdown', onGesture);
    document.addEventListener('keydown', onGesture);
    document.addEventListener('touchstart', onGesture);
    return () => {
      document.removeEventListener('pointerdown', onGesture);
      document.removeEventListener('keydown', onGesture);
      document.removeEventListener('touchstart', onGesture);
    };
  }, []);
}

const App = () => {
  useAppFullscreen();
  return (

  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />

      {/* Landscape lock overlay - shown only in portrait on mobile */}
      <div
        className="landscape-lock-overlay fixed inset-0 z-[9999] items-center justify-center flex-col gap-4 hidden"
        style={{
          background: 'linear-gradient(180deg, #0a0e1a, #1a2040)',
        }}
      >
        <span className="text-5xl">📱</span>
        <span className="text-lg font-bold text-white text-center px-8" style={{ fontFamily: '"Public Sans", sans-serif' }}>
          Gire o celular para jogar
        </span>
        <span className="text-sm" style={{ color: '#8899bb' }}>Modo paisagem obrigatório</span>
      </div>

      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/__world" element={<WorldTest />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};


export default App;
