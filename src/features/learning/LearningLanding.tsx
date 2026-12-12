import React from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Flag, Headphones, MessageCircle } from 'lucide-react';
import { TRACKS } from './curriculum';
import { TRACK_IDS } from './model';
import './learning.css';

const icons = { foundations: BookOpen, debate: MessageCircle, mun: Flag, articulation: Headphones };

export default function LearningLanding({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="learning-app learning-welcome">
      <header className="learning-top">
        <a className="learning-wordmark" href="/">rhetorica<span> / practice with purpose</span></a>
        <button className="learning-button secondary" onClick={onSignIn}>Pilot sign in <ArrowUpRight size={16} /></button>
      </header>
      <main className="learning-public">
        <p className="learning-eyebrow">A new chapter · controlled adult pilot</p>
        <h1>Have something to say.<br /><em>Learn to make it land.</em></h1>
        <p className="learning-intro">Build an argument. Answer another. Find the words you mean.<br />A personal practice path that starts with what you can actually do.</p>
        <button className="learning-button" onClick={onSignIn}>Find your starting point <ArrowRight size={18} /></button>
        <div className="learning-track-grid">
          {TRACK_IDS.map(id => {
            const Icon = icons[id];
            return <article className={`learning-card track-${id}`} key={id}>
              <Icon size={23} /><h2>{TRACKS[id].name}</h2><p>{TRACKS[id].description}</p>
            </article>;
          })}
        </div>
        <p className="learning-note">English · 2, 5, or 10 minutes a day · Ages 13+ planned; pilot enrollment is currently 18+.<br />No purchases or recording are enabled. Sales & Entrepreneurship will come later.</p>
      </main>
    </div>
  );
}
