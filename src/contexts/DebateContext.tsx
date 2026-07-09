import React, { createContext, useContext, useState } from 'react';
import { DebateFormat, SkillLevel, UserProfile } from '../types';

interface DebateContextProps {
  selectedDebateTrack: DebateFormat;
  selectedSkillLevel: SkillLevel;
  setSelectedDebateTrack: (track: DebateFormat) => void;
  setSelectedSkillLevel: (level: SkillLevel) => void;
  updateSelection: (track: DebateFormat, level: SkillLevel) => void;
}

const DebateContext = createContext<DebateContextProps | undefined>(undefined);

interface DebateProviderProps {
  children: React.ReactNode;
  user: UserProfile | null;
  onUpdateStats: (updatedStats: Partial<UserProfile['stats']>) => void;
}

export const DebateProvider = ({ children, user, onUpdateStats }: DebateProviderProps) => {
  const [localTrack, setLocalTrack] = useState<DebateFormat>(() => {
    const saved = localStorage.getItem('selectedDebateTrack');
    return (saved as DebateFormat) || 'policy';
  });
  const [localLevel, setLocalLevel] = useState<SkillLevel>(() => {
    const saved = localStorage.getItem('selectedSkillLevel');
    return (saved as SkillLevel) || 'beginner';
  });

  // Dynamically resolve values from user stats if available, else fall back to local state
  const selectedDebateTrack = user ? user.stats.format : localTrack;
  const selectedSkillLevel = user ? user.stats.level : localLevel;

  const setSelectedDebateTrack = (track: DebateFormat) => {
    localStorage.setItem('selectedDebateTrack', track);
    if (user) {
      onUpdateStats({ format: track });
    } else {
      setLocalTrack(track);
    }
  };

  const setSelectedSkillLevel = (level: SkillLevel) => {
    localStorage.setItem('selectedSkillLevel', level);
    if (user) {
      onUpdateStats({ level });
    } else {
      setLocalLevel(level);
    }
  };

  const updateSelection = (track: DebateFormat, level: SkillLevel) => {
    localStorage.setItem('selectedDebateTrack', track);
    localStorage.setItem('selectedSkillLevel', level);
    if (user) {
      onUpdateStats({ format: track, level });
    } else {
      setLocalTrack(track);
      setLocalLevel(level);
    }
  };

  return (
    <DebateContext.Provider value={{
      selectedDebateTrack,
      selectedSkillLevel,
      setSelectedDebateTrack,
      setSelectedSkillLevel,
      updateSelection
    }}>
      {children}
    </DebateContext.Provider>
  );
};

export const useDebate = () => {
  const context = useContext(DebateContext);
  if (context === undefined) {
    throw new Error('useDebate must be used within a DebateProvider');
  }
  return context;
};
