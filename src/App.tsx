import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import AdminPanel from './components/AdminPanel';
import Generator from './components/Generator';
import { getSettings } from './lib/store';

export default function App() {
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const loadSettings = async () => {
      const settings = await getSettings();
      document.documentElement.style.setProperty('--app-primary', settings.primaryColor);
      document.documentElement.style.setProperty('--app-secondary', settings.secondaryColor);
      
      if (settings.appLogo) {
        let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = settings.appLogo;
      }
    };
    loadSettings();
  }, []);

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 md:flex md:items-center md:justify-center relative overflow-hidden transition-all duration-300 bg-[#030303]">
      
      <Toaster 
        position={isMobile ? "bottom-center" : "top-right"} 
        toastOptions={{ 
          duration: 3000,
          className: '!bg-[#141414] !text-slate-200 !border !border-neutral-800 !shadow-2xl hover:!border-neutral-700 transition-all font-medium',
          style: { padding: '12px 16px', borderRadius: '12px', fontSize: '14px' }
        }} 
      />

      <div className="relative z-10 w-full animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-[1400px]">
        {isAdminOpen ? (
          <AdminPanel onClose={() => setIsAdminOpen(false)} />
        ) : (
          <Generator onOpenAdmin={() => setIsAdminOpen(true)} />
        )}
      </div>
    </div>
  );
}
