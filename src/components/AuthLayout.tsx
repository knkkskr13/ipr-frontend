import type { ReactNode } from 'react';
import { Emblem } from './Emblem';

interface AuthLayoutProps {
  children: ReactNode;
  cardClassName?: string;
}

export function AuthLayout({ children, cardClassName = '' }: AuthLayoutProps) {
  return (
    // Background matching the dark blue tech vibe of NextGen
    <div className="min-h-screen bg-gradient-to-br from-[#0a1128] via-[#101b3b] to-[#0a1128] flex items-center justify-center p-4 lg:p-12 relative overflow-hidden">
      
      {/* Optional: Add some subtle background glowing orbs to mimic the NextGen background dots */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center z-10">
        
        {/* LEFT COLUMN: Branding & Info */}
        <div className="hidden lg:flex flex-col text-white pr-8">
          <div className="flex items-center gap-4 mb-6">
            <Emblem className="w-14 h-14" />
            <h2 className="text-xl font-semibold tracking-wide">Government of Tripura</h2>
          </div>
          
          <h1 className="text-5xl font-extrabold leading-tight mb-4">
            <span className="text-orange-500">IPRMS</span><br />
            Annual Immovable Property Returns System
          </h1>
          
          <p className="text-gray-300 text-lg mb-10 leading-relaxed">
            A secure digital platform for government officials to file, manage, and review annual property returns with transparency and ease.
          </p>

          {/* Stat Cards matching the NextGen style */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 text-center hover:bg-white/15 transition">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mx-auto mb-2 text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              <h3 className="text-2xl font-bold">100%</h3>
              <p className="text-xs text-gray-300">Digital Filing</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 text-center hover:bg-white/15 transition">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mx-auto mb-2 text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              <h3 className="text-2xl font-bold">Secure</h3>
              <p className="text-xs text-gray-300">Authentication</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 text-center hover:bg-white/15 transition">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mx-auto mb-2 text-orange-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              <h3 className="text-2xl font-bold">24/7</h3>
              <p className="text-xs text-gray-300">Available</p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Card wrapper */}
        <div className="w-full max-w-md mx-auto">
          {/* Mobile Header (Hidden on Desktop) */}
          <div className="flex lg:hidden items-center justify-center gap-3 mb-8 text-white">
            <Emblem className="w-12 h-12" />
            <div>
              <h2 className="text-sm font-semibold">Govt. of Tripura</h2>
              <h1 className="text-xl font-bold text-orange-500">IPRMS</h1>
            </div>
          </div>

          <div className={`bg-white rounded-3xl p-8 shadow-2xl ${cardClassName}`}>
            {children}
          </div>
        </div>

      </div>
    </div>
  );
}
