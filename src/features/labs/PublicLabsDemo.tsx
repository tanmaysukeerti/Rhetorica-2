import React from 'react';
import LabsSample from './LabsSample';
import './labs.css';

export default function PublicLabsDemo() {
  return <div className="min-h-screen bg-[#EEF2F6]">
    <header className="border-b-2 border-gray-200 bg-white">
      <div className="mx-auto flex min-h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="/" aria-label="Rhetorica home"><img src="/logo-horizontal.png" className="w-32 sm:w-40" alt="Rhetorica" /></a>
        <span className="text-right text-xs font-black text-purple-800">Interactive demo · No sign-in</span>
      </div>
    </header>
    <main className="px-4 py-5 sm:px-6 sm:py-8">
      <LabsSample exitHref="/" />
    </main>
  </div>;
}
