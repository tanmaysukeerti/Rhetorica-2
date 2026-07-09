import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, ActiveTab, LessonModule, DebateFormat, SkillLevel } from './types';
import { DebateProvider } from './contexts/DebateContext';
import { auth, getUserProfile, saveUserProfile } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import AuthScreen from './components/AuthScreen';
import WelcomeScreen from './components/WelcomeScreen';
import Navigation from './components/Navigation';
import HomeTab from './components/HomeTab';
import LessonsTab from './components/LessonsTab';
import LeaderboardTab from './components/LeaderboardTab';
import ProfileTab from './components/ProfileTab';
import LessonActive from './components/LessonActive';
import Mascot from './components/Mascot';
import { Sparkles, Trophy, Heart, Flame, RefreshCw, Star, CheckCircle, ArrowRight } from 'lucide-react';

const STORAGE_KEY = 'rhetorica_user_profile';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const cachedUser = localStorage.getItem(STORAGE_KEY);
    if (cachedUser) {
      try {
        const parsed = JSON.parse(cachedUser);
        if (parsed.email === 'rhetorica@gmail.com') return parsed;
      } catch (e) {}
    }
    return null;
  });
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [activeLesson, setActiveLesson] = useState<LessonModule | null>(null);
  const [lessonResult, setLessonResult] = useState<{
    moduleTitle: string;
    xpGained: number;
    heartsRemaining: number;
    isPassed: boolean;
  } | null>(null);

  // Listen to Firebase Auth state changes and fetch profile from Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const profile = await getUserProfile(firebaseUser.uid);
        if (profile) {
          setUser(profile);
          if (!profile.stats.format || !profile.stats.level) {
            setIsOnboarding(true);
          } else {
            setIsOnboarding(false);
          }
        } else {
          // Fallback user profile creation
          const defaultProfile: UserProfile = {
            username: firebaseUser.email?.split('@')[0] || 'Orator',
            email: firebaseUser.email || '',
            stats: {
              xp: 0,
              streak: 0,
              lastActive: new Date().toISOString(),
              completedLessons: [],
              unlockedModules: ['policy_mod1', 'pf_mod1', 'ld_mod1', 'bp_mod1', 'ws_mod1'],
              hearts: 5,
              level: 'beginner',
              format: 'policy',
              foxOutfit: 'classic',
            }
          };
          await saveUserProfile(firebaseUser.uid, defaultProfile);
          setUser(defaultProfile);
          setIsOnboarding(true);
        }
      } else {
        setUser((prevUser) => {
          if (prevUser?.email === 'rhetorica@gmail.com') {
            return prevUser;
          }
          setIsOnboarding(false);
          return null;
        });
      }
    });

    return () => unsubscribe();
  }, []);

  // Sync user state to localStorage and Firestore
  const saveUserSession = async (updatedUser: UserProfile | null) => {
    setUser(updatedUser);
    if (updatedUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUser));
      const currentUser = auth.currentUser;
      if (currentUser) {
        try {
          await saveUserProfile(currentUser.uid, updatedUser);
        } catch (e) {
          console.error('Failed to save user profile to Firestore:', e);
        }
      }
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const handleAuthSuccess = (authenticatedUser: UserProfile, isNewUser: boolean) => {
    saveUserSession(authenticatedUser);
    setIsOnboarding(true);
  };

  const handleSetupComplete = (format: DebateFormat, level: SkillLevel) => {
    if (!user) return;
    
    // Unlock first module of selected format
    const firstModuleId = `${format}_mod1`;

    const updatedUser: UserProfile = {
      ...user,
      stats: {
        ...user.stats,
        format,
        level,
        unlockedModules: Array.from(new Set([...user.stats.unlockedModules, firstModuleId])),
      }
    };

    saveUserSession(updatedUser);
    setIsOnboarding(false);
    setActiveTab('home');
  };

  const handleUpdateStats = (updatedStats: Partial<UserProfile['stats']>) => {
    if (!user) return;
    const updatedUser: UserProfile = {
      ...user,
      stats: {
        ...user.stats,
        ...updatedStats,
      }
    };
    saveUserSession(updatedUser);
  };

  const handleLessonFinish = (gainedXp: number, heartsRemaining: number, isPassed: boolean) => {
    if (!user || !activeLesson) return;

    let updatedCompleted = [...user.stats.completedLessons];
    let updatedUnlocked = [...user.stats.unlockedModules];
    let updatedStreak = user.stats.streak;

    if (isPassed) {
      // Record completed module
      updatedCompleted = Array.from(new Set([...updatedCompleted, activeLesson.id]));

      // Determine next module index and unlock it
      // Standard format module naming pattern: e.g. 'policy_mod1' -> unlock 'policy_mod2'
      const match = activeLesson.id.match(/^([a-z_]+)_mod(\d+)$/);
      if (match) {
        const formatPrefix = match[1];
        const nextIndex = parseInt(match[2], 10) + 1;
        const nextModuleId = `${formatPrefix}_mod${nextIndex}`;
        updatedUnlocked = Array.from(new Set([...updatedUnlocked, nextModuleId]));
      }

      // Increase streak if they completed a lesson today or keep active
      if (updatedStreak === 0) {
        updatedStreak = 1;
      } else {
        // Boost streak occasionally on consecutive days
        updatedStreak += 1;
      }
    }

    const updatedUser: UserProfile = {
      ...user,
      stats: {
        ...user.stats,
        xp: user.stats.xp + gainedXp,
        hearts: heartsRemaining <= 0 ? 5 : heartsRemaining, // replenish hearts on fail/finish for demo continuous play
        completedLessons: updatedCompleted,
        unlockedModules: updatedUnlocked,
        streak: updatedStreak,
        lastActive: new Date().toISOString()
      }
    };

    saveUserSession(updatedUser);
    
    // Record results to show celebratory summary
    setLessonResult({
      moduleTitle: activeLesson.title,
      xpGained: gainedXp,
      heartsRemaining: heartsRemaining <= 0 ? 5 : heartsRemaining,
      isPassed
    });

    setActiveLesson(null);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Failed to sign out from Firebase:', e);
    }
    saveUserSession(null);
    setIsOnboarding(false);
    setActiveLesson(null);
    setLessonResult(null);
    setActiveTab('home');
  };

  const handleReplenishHearts = () => {
    if (!user) return;
    // Replenish hearts manually inside the game tree using 50 XP
    if (user.stats.xp >= 50) {
      handleUpdateStats({
        hearts: 5,
        xp: user.stats.xp - 50
      });
    }
  };

  // ----------------------------------------------------
  // ROUTING RENDER FLOW
  // ----------------------------------------------------

  // Step 1: No User -> Auth Screen
  if (!user) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  // Step 2: Onboarding (Choose format & level)
  if (isOnboarding) {
    return <WelcomeScreen user={user} onSetupComplete={handleSetupComplete} />;
  }

  // Step 3: Active Fullscreen Lesson Player
  if (activeLesson) {
    return (
      <LessonActive
        module={activeLesson}
        onQuit={() => setActiveLesson(null)}
        onLessonFinish={handleLessonFinish}
      />
    );
  }

  // Renders the specific tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'lessons':
        return <LessonsTab user={user} onStartLesson={(mod) => setActiveLesson(mod)} />;
      case 'leaderboard':
        return <LeaderboardTab user={user} />;
      case 'profile':
        return (
          <ProfileTab
            user={user}
            onUpdateStats={handleUpdateStats}
            onSelectFormatAndLevel={() => setIsOnboarding(true)}
          />
        );
      case 'home':
      default:
        return (
          <HomeTab
            user={user}
            onStartLesson={(mod) => setActiveLesson(mod)}
            onUnlockModule={(modId) => {
              const currentUnlocked = [...user.stats.unlockedModules];
              handleUpdateStats({ unlockedModules: [...currentUnlocked, modId] });
            }}
          />
        );
    }
  };

  return (
    <DebateProvider user={user} onUpdateStats={handleUpdateStats}>
      <div className="min-h-screen bg-[#EEF2F6] flex flex-col justify-between text-gray-800 font-sans">
        
        {/* Dynamic Victory / Fail Lesson Overlays (Duolingo Style Summary) */}
      <AnimatePresence>
        {lessonResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#1F2937]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto"
            id="lesson_result_backdrop"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl text-center space-y-6 relative overflow-hidden"
              id="lesson_result_modal"
            >
              {/* Confetti or Alert Background Glow */}
              <div className={`absolute -right-16 -top-16 h-40 w-40 rounded-full ${
                lessonResult.isPassed ? 'bg-emerald-100/40 animate-pulse' : 'bg-rose-100/40'
              }`} />

              <div className="flex flex-col items-center space-y-3">
                <Mascot
                  expression={lessonResult.isPassed ? 'celebrating' : 'sad'}
                  outfit={user.stats.foxOutfit || 'classic'}
                  size={150}
                />
                <h2 className={`text-2xl md:text-3xl font-black tracking-tight ${
                  lessonResult.isPassed ? 'text-[#22C55E]' : 'text-rose-600'
                }`}>
                  {lessonResult.isPassed ? 'Lesson Passed!' : 'Constructive Defeat!'}
                </h2>
                <p className="text-gray-500 font-semibold text-xs md:text-sm">
                  Completed: <strong className="text-gray-800 font-extrabold">{lessonResult.moduleTitle}</strong>
                </p>
              </div>

              {/* Stats roll-up indicators */}
              <div className="grid grid-cols-3 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100" id="result_summary_grid">
                {/* XP Reward */}
                <div className="text-center">
                  <div className="h-9 w-9 rounded-full bg-purple-100 text-[#A855F7] flex items-center justify-center mx-auto mb-1">
                    <Sparkles size={18} className="fill-[#A855F7]" />
                  </div>
                  <div className="font-extrabold text-gray-800 text-sm">+{lessonResult.xpGained} XP</div>
                  <div className="text-[9px] font-bold text-gray-400 uppercase">Earned</div>
                </div>

                {/* Hearts remaining */}
                <div className="text-center">
                  <div className="h-9 w-9 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center mx-auto mb-1">
                    <Heart size={18} className="fill-rose-500" />
                  </div>
                  <div className="font-extrabold text-gray-800 text-sm">{lessonResult.heartsRemaining} / 5</div>
                  <div className="text-[9px] font-bold text-gray-400 uppercase">Lives</div>
                </div>

                {/* Streak status */}
                <div className="text-center">
                  <div className="h-9 w-9 rounded-full bg-orange-100 text-[#F97316] flex items-center justify-center mx-auto mb-1">
                    <Flame size={18} className="fill-[#F97316]" />
                  </div>
                  <div className="font-extrabold text-gray-800 text-sm">{user.stats.streak} Days</div>
                  <div className="text-[9px] font-bold text-gray-400 uppercase">Streak</div>
                </div>
              </div>

              {/* Encouragement text */}
              <p className="text-xs md:text-sm text-gray-500 leading-relaxed font-medium">
                {lessonResult.isPassed 
                  ? "Outstanding logical structure. You navigated stakeholder dynamics and constructed watertight rebuttals. Ready for the next node!" 
                  : "Your argument fell into a slight structural trap! Don't fret, debate is about practice. We've replenished your lives so you can study again immediately!"}
              </p>

              <button
                id="btn_claim_rewards"
                onClick={() => setLessonResult(null)}
                className="w-full py-4 bg-[#A855F7] hover:bg-[#9333EA] text-white rounded-2xl font-bold text-sm md:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                Claim Rewards & Return <ArrowRight size={18} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ----------------------------------------------------
          RESPONSIVE SITE FRAME
         ---------------------------------------------------- */}
      <div className="flex flex-col lg:flex-row w-full flex-1">
        
        {/* Navigation Sidebar/Bars Component */}
        <Navigation
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          user={user}
          onLogout={handleLogout}
        />

        {/* MAIN VIEW CONTENT DOCK */}
        <main
          id="main_content_area"
          className="flex-1 lg:pl-64 pt-16 sm:pt-20 lg:pt-8 pb-20 sm:pb-8 min-h-screen flex flex-col justify-between"
        >
          {/* Top Quick Profile bar for Desktop width */}
          <div className="hidden lg:flex max-w-6xl mx-auto w-full px-6 justify-end items-center gap-6 mb-4" id="desktop_quick_stats_panel">
            {/* Live Stats */}
            <div className="flex items-center gap-4 bg-white px-5 py-2.5 rounded-full border border-gray-100 shadow-sm text-xs font-extrabold text-gray-700">
              <span className="flex items-center gap-1.5 text-[#F97316]">
                <Flame size={16} className="fill-[#F97316]" /> {user.stats.streak} day streak
              </span>
              <div className="h-3 w-px bg-gray-200" />
              <span className="flex items-center gap-1.5 text-[#A855F7]">
                <Sparkles size={16} className="fill-[#A855F7]" /> {user.stats.xp} XP
              </span>
              <div className="h-3 w-px bg-gray-200" />
              <div className="flex items-center gap-1.5 text-rose-500">
                <Heart size={16} className="fill-rose-500" />
                <span>{user.stats.hearts} lives</span>
              </div>
            </div>

            {/* Quick profile circle */}
            <div className="flex items-center gap-2 bg-white px-4 py-1.5 rounded-full border border-gray-100 shadow-sm">
              <div className="h-7 w-7 bg-[#A855F7] rounded-lg text-white font-black text-xs flex items-center justify-center">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-bold text-gray-700">{user.username}</span>
            </div>
          </div>

          {/* Active Tab Component */}
          <div className="flex-1">
            {renderTabContent()}
          </div>

          {/* Elegant Footer branding */}
          <footer className="w-full text-center py-6 text-xs text-gray-400 font-medium" id="page_branding_footer">
            Rhetorica Gamified Academy • Build airtight cases & champion debate tournaments.
          </footer>
        </main>

      </div>
    </div>
    </DebateProvider>
  );
}
