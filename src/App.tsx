import React, { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, ActiveTab, LessonModule, DebateFormat, SkillLevel } from './types';
import { DebateProvider } from './contexts/DebateContext';
import { auth } from './lib/firebase';
import { getUserProfile, saveUserProfile } from './lib/api';
import { computeStreakUpdate } from './lib/streak';
import { QuestionResult, updateReviewQueue, seedModuleReview } from './lib/reviewQueue';
import {
  DAILY_WORD_MODULE_ID,
  RHETORIC_PER_COMPLETION,
  buildDailyWordModule,
  dayKey,
  isDailyWordDoneToday,
} from './lib/dailyWord';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import AuthScreen from './components/AuthScreen';
import LandingPage from './features/learning/EverydayLanding';
import Navigation from './components/Navigation';
import Mascot from './components/Mascot';
import BetaFeedback from './components/BetaFeedback';
import { graduateToIntermediate } from './lib/graduation';
import { hasCompletedBeginner } from './lib/graduation';
import { createOrderedSaveQueue } from './lib/orderedSaveQueue';
import {
  clearDeveloperProfile,
  createDeveloperProfile,
  loadDeveloperProfile,
  saveDeveloperProfile,
} from './lib/developerSession';
import { completeCurriculumSequence, getPolicyCurriculumModuleIds } from './lib/courseProgression';
import { assessLessonPerformance, MODULE_MASTERY_PERCENT, recordModuleAttempt } from './lib/mastery';
import {
  createDefaultProfile,
  heartsAfterLesson,
  MAX_HEARTS,
  migrateProfile,
  shouldShowOnboarding,
  takePendingSignupUsername,
} from './lib/profile';
import { Sparkles, Trophy, Heart, Flame, RefreshCw, Star, CheckCircle, ArrowRight, GraduationCap } from 'lucide-react';

const WelcomeScreen = lazy(() => import('./components/WelcomeScreen'));
const HomeTab = lazy(() => import('./components/HomeTab'));
const LessonsTab = lazy(() => import('./components/LessonsTab'));
const LeaderboardTab = lazy(() => import('./components/LeaderboardTab'));
const ProfileTab = lazy(() => import('./components/ProfileTab'));
const LessonActive = lazy(() => import('./components/LessonActive'));
const BossFight = lazy(() => import('./components/BossFight'));
const ClutchRoundScreen = lazy(() => import('./features/clutch/ClutchRoundScreen'));
const LearningWorkspace = lazy(() => import('./features/learning/LearningWorkspace'));
const Labs = lazy(() => import('./features/labs/Labs'));
// New assessment/curriculum, using the original app's navigation and visual design.
// The experimental replacement shell is deliberately not mounted.
const integratedLearningEnabled = true;

type ActiveExperience =
  | { type: 'lesson'; module: LessonModule }
  | { type: 'boss' }
  | { type: 'clutch' }
  | null;

function ScreenLoader() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center p-6" role="status">
      <div className="rounded-2xl border-2 border-gray-100 bg-white px-6 py-5 text-center shadow-sm">
        <RefreshCw className="mx-auto mb-2 animate-spin text-[#A855F7]" size={22} />
        <p className="text-xs font-black uppercase tracking-widest text-gray-500">Opening your case file…</p>
      </div>
    </div>
  );
}

export default function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const userRef = useRef<UserProfile | null>(null);
  const saveQueueRef = useRef(createOrderedSaveQueue());
  const saveSequenceRef = useRef(0);
  const failedSaveRef = useRef<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [activeExperience, setActiveExperience] = useState<ActiveExperience>(null);
  const [pendingDailyWordId, setPendingDailyWordId] = useState<string | null>(null);
  const [lessonResult, setLessonResult] = useState<{
    moduleTitle: string;
    xpGained: number;
    heartsRemaining: number;
    isPassed: boolean;
    freezeConsumed: boolean;
    graduation?: boolean;
    rhetoricGained?: number;
    accuracy: number;
    masteryTracked: boolean;
    mastered: boolean;
    bestAccuracy?: number;
  } | null>(null);
  const activeLesson = activeExperience?.type === 'lesson' ? activeExperience.module : null;
  const activeBossFight = activeExperience?.type === 'boss';

  const replaceSessionUser = (profile: UserProfile | null) => {
    userRef.current = profile;
    setUser(profile);
  };

  const enqueueProfileSave = (profile: UserProfile) => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      if (loadDeveloperProfile()) saveDeveloperProfile(profile);
      return;
    }

    const snapshot = structuredClone(profile);
    const sequence = ++saveSequenceRef.current;
    failedSaveRef.current = null;
    setSaveStatus('saving');

    saveQueueRef.current.enqueue(async () => {
      const idToken = await firebaseUser.getIdToken();
      await saveUserProfile(idToken, firebaseUser.uid, snapshot);
    }).then(() => {
      if (sequence === saveSequenceRef.current) setSaveStatus('saved');
    }).catch((error) => {
      console.error('Failed to save user profile:', error);
      if (sequence === saveSequenceRef.current) {
        failedSaveRef.current = snapshot;
        setSaveStatus('error');
      }
    });
  };

  const commitUser = (nextUser: UserProfile) => {
    replaceSessionUser(nextUser);
    enqueueProfileSave(nextUser);
  };

  const updateUser = (updater: (current: UserProfile) => UserProfile) => {
    const current = userRef.current;
    if (!current) return;
    const next = updater(current);
    if (next !== current) commitUser(next);
  };

  const retryFailedSave = () => {
    if (failedSaveRef.current) enqueueProfileSave(failedSaveRef.current);
  };

  // Listen to Firebase Auth state changes and fetch profile from Firestore
  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (cancelled) return;
      setAuthError('');
      setIsAuthLoading(true);

      if (!firebaseUser) {
        const developerProfile = loadDeveloperProfile();
        replaceSessionUser(developerProfile);
        setIsOnboarding(developerProfile ? shouldShowOnboarding(developerProfile.stats) : false);
        setIsAuthLoading(false);
        return;
      }

      try {
        const idToken = await firebaseUser.getIdToken();
        const savedProfile = await getUserProfile(idToken, firebaseUser.uid);
        const profile = savedProfile
          ? migrateProfile(savedProfile)
          : createDefaultProfile(
              takePendingSignupUsername() || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Orator',
              firebaseUser.email || '',
            );

        if (!savedProfile) await saveUserProfile(idToken, firebaseUser.uid, profile);
        if (cancelled) return;
        replaceSessionUser(profile);
        setIsOnboarding(shouldShowOnboarding(profile.stats));
      } catch (error) {
        if (cancelled) return;
        console.error('Failed to initialize authenticated profile:', error);
        replaceSessionUser(null);
        setAuthError('We could not load your learner profile. Please retry.');
      } finally {
        if (!cancelled) setIsAuthLoading(false);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const handleSetupComplete = (format: DebateFormat, level: SkillLevel) => {
    if (format !== 'policy' || level === 'advanced') return;
    const firstModuleId = getPolicyCurriculumModuleIds(level)[0];
    updateUser((current) => ({
      ...current,
      stats: {
        ...current.stats,
        format,
        level,
        onboardingCompleted: true,
        unlockedModules: firstModuleId
          ? Array.from(new Set([...current.stats.unlockedModules, firstModuleId]))
          : current.stats.unlockedModules,
      },
    }));
    setIsOnboarding(false);
    setActiveTab('home');
  };

  const handleUpdateStats = (updatedStats: Partial<UserProfile['stats']>) => {
    updateUser((current) => ({
      ...current,
      stats: {
        ...current.stats,
        ...updatedStats,
      },
    }));
  };

  // Teaches today's word and quizzes it alongside a few already-learned words.
  const handleStartDailyWord = () => {
    if (!user || isDailyWordDoneToday(user.stats, new Date())) return;
    const { module, newWordId } = buildDailyWordModule(user.stats);
    if (module.questions.length === 0) return;
    setPendingDailyWordId(newWordId);
    setActiveExperience({ type: 'lesson', module });
  };

  const handleLessonFinish = (heartsRemaining: number, sessionCompleted: boolean, questionResults: QuestionResult[]) => {
    const currentUser = userRef.current;
    if (!currentUser || !activeLesson) return;

    const isDailyWord = activeLesson.id === DAILY_WORD_MODULE_ID;
    const moduleIds = currentUser.stats.level === 'advanced' ? [] : getPolicyCurriculumModuleIds(currentUser.stats.level);
    const curriculumProgress = completeCurriculumSequence(
      moduleIds,
      activeLesson.id,
      currentUser.stats.completedLessons,
      currentUser.stats.unlockedModules,
    );
    const isCurriculumLesson = curriculumProgress.isCurriculumLesson;
    const correctAnswers = questionResults.reduce((total, result) => total + (result.correct ? 1 : 0), 0);
    const performance = assessLessonPerformance(activeLesson.xpReward, correctAnswers, activeLesson.questions.length);
    // Every session is practice with a standard, not an attendance reward.
    // Curriculum, drills, review, and daily vocabulary all require 70% and use
    // the same accuracy-scaled XP curve.
    const isPassed = sessionCompleted && performance.isPassed;
    const gainedXp = isPassed ? performance.xpAwarded : 0;

    let updatedCompleted = [...currentUser.stats.completedLessons];
    let updatedUnlocked = [...currentUser.stats.unlockedModules];
    let updatedStreak = currentUser.stats.streak;
    let updatedStreakFreezes = currentUser.stats.streakFreezes;
    let freezeConsumed = false;

    const now = new Date();
    let lastActive = now.toISOString();

    if (isPassed) {
      // The daily word session is a synthetic module: it must not enter the
      // completed list or drive the course unlock chain.
      if (isCurriculumLesson) {
        updatedCompleted = curriculumProgress.completedLessons;
        updatedUnlocked = curriculumProgress.unlockedModules;
      }

      const streakUpdate = computeStreakUpdate(currentUser.stats, now);
      updatedStreak = streakUpdate.streak;
      updatedStreakFreezes = streakUpdate.streakFreezes;
      freezeConsumed = streakUpdate.freezeConsumed;
      lastActive = streakUpdate.lastActive;
    }

    // Completing a real module puts its WHOLE question set on spaced review
    // right away. Review sessions (and failed attempts) instead use normal
    // spaced advancement: correct answers push the interval out, misses reset.
    const updatedReviewQueue = (isPassed && isCurriculumLesson)
      ? seedModuleReview(currentUser.stats.reviewQueue, questionResults, now)
      : updateReviewQueue(currentUser.stats.reviewQueue, questionResults, now);

    const updatedModuleMastery = isCurriculumLesson && questionResults.length > 0
      ? recordModuleAttempt(currentUser.stats.moduleMastery, activeLesson.id, performance.accuracy, now)
      : currentUser.stats.moduleMastery;

    // Vocabulary progress only banks on a pass, so a failed attempt can be retried today.
    let updatedRhetoric = currentUser.stats.rhetoric;
    let updatedLearnedWords = currentUser.stats.learnedWords;
    let updatedLastWordDate = currentUser.stats.lastWordDate;
    let rhetoricGained = 0;

    if (isDailyWord && isPassed) {
      rhetoricGained = RHETORIC_PER_COMPLETION;
      updatedRhetoric += RHETORIC_PER_COMPLETION;
      updatedLastWordDate = dayKey(now);
      if (pendingDailyWordId && !updatedLearnedWords.includes(pendingDailyWordId)) {
        updatedLearnedWords = [...updatedLearnedWords, pendingDailyWordId];
      }
    }

    const updatedUser: UserProfile = {
      ...currentUser,
      stats: {
        ...currentUser.stats,
        xp: currentUser.stats.xp + gainedXp,
        rhetoric: updatedRhetoric,
        learnedWords: updatedLearnedWords,
        lastWordDate: updatedLastWordDate,
        hearts: heartsAfterLesson(heartsRemaining),
        completedLessons: updatedCompleted,
        unlockedModules: updatedUnlocked,
        streak: updatedStreak,
        streakFreezes: updatedStreakFreezes,
        reviewQueue: updatedReviewQueue,
        moduleMastery: updatedModuleMastery,
        lastActive
      }
    };

    commitUser(updatedUser);

    // Record results to show celebratory summary
    setLessonResult({
      moduleTitle: activeLesson.title,
      xpGained: gainedXp,
      heartsRemaining: heartsAfterLesson(heartsRemaining),
      isPassed,
      freezeConsumed,
      rhetoricGained,
      accuracy: performance.accuracy,
      masteryTracked: isCurriculumLesson,
      mastered: isCurriculumLesson && performance.accuracy >= MODULE_MASTERY_PERCENT,
      bestAccuracy: updatedModuleMastery[activeLesson.id]?.bestAccuracy,
    });

    setActiveExperience(null);
    setPendingDailyWordId(null);
  };

  const handleLessonQuit = (heartsRemaining: number, questionResults: QuestionResult[]) => {
    updateUser((current) => ({
      ...current,
      stats: {
        ...current.stats,
        hearts: heartsAfterLesson(heartsRemaining),
        reviewQueue: updateReviewQueue(current.stats.reviewQueue, questionResults, new Date()),
      },
    }));
    setActiveExperience(null);
    setPendingDailyWordId(null);
  };

  // Player defeated the boss -> graduate from Beginner to Intermediate.
  const handleBossWin = () => {
    const currentUser = userRef.current;
    if (!currentUser || !hasCompletedBeginner(currentUser.stats)) return;
    const graduatedStats = graduateToIntermediate(currentUser.stats);
    commitUser({ ...currentUser, stats: graduatedStats });
    setActiveExperience(null);
    setActiveTab('home');
    setLessonResult({
      moduleTitle: 'Beginner Track',
      xpGained: 0,
      heartsRemaining: currentUser.stats.hearts,
      isPassed: true,
      freezeConsumed: false,
      graduation: true,
      accuracy: 100,
      masteryTracked: false,
      mastered: false,
    });
  };

  const handleLogout = async () => {
    await saveQueueRef.current.flush();
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Failed to sign out from Firebase:', e);
    }
    clearDeveloperProfile();
    replaceSessionUser(null);
    setIsOnboarding(false);
    setActiveExperience(null);
    setLessonResult(null);
    setActiveTab('home');
  };

  const handleDeveloperSignIn = () => {
    if (auth.currentUser) return;
    const profile = loadDeveloperProfile() ?? createDeveloperProfile();
    saveDeveloperProfile(profile);
    replaceSessionUser(profile);
    setAuthError('');
    setShowAuth(false);
    setIsOnboarding(shouldShowOnboarding(profile.stats));
    setActiveTab('home');
  };

  const handleReplenishHearts = () => {
    updateUser((current) => {
      if (current.stats.hearts >= MAX_HEARTS || current.stats.xp < 50) return current;
      return {
        ...current,
        stats: {
          ...current.stats,
          hearts: MAX_HEARTS,
          xp: current.stats.xp - 50,
        },
      };
    });
  };

  // ----------------------------------------------------
  // ROUTING RENDER FLOW
  // ----------------------------------------------------

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#EEF2F6] flex items-center justify-center p-6">
        <div className="bg-white border-2 border-gray-100 border-b-4 rounded-3xl px-8 py-7 text-center shadow-sm">
          <RefreshCw className="animate-spin text-[#A855F7] mx-auto mb-3" size={28} />
          <p className="font-black text-gray-700">Preparing your debate arena…</p>
        </div>
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="min-h-screen bg-[#EEF2F6] flex items-center justify-center p-6">
        <div className="max-w-md bg-white border-2 border-rose-100 border-b-4 rounded-3xl p-8 text-center shadow-sm space-y-4">
          <h1 className="text-xl font-black text-gray-800">Profile unavailable</h1>
          <p className="text-sm font-semibold text-gray-500">{authError}</p>
          <button
            onClick={() => window.location.reload()}
            className="w-full py-3 bg-[#A855F7] text-white font-black rounded-2xl cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Step 1: No User -> Auth Screen
  if (!user) {
    if (!showAuth) {
      return (
        <LandingPage
          onEnterBeta={() => setShowAuth(true)}
          onSignIn={() => setShowAuth(true)}
          onEnterPreview={handleDeveloperSignIn}
        />
      );
    }
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setShowAuth(false)}
          className="fixed left-4 top-4 z-[80] rounded-xl border-2 border-[#1F2937] bg-white px-4 py-2 text-xs font-black text-[#1F2937] shadow-[0_3px_0_#1F2937] cursor-pointer"
        >
          ← Back to home
        </button>
        <AuthScreen
          developerAccessAvailable
          onDeveloperSignIn={handleDeveloperSignIn}
        />
      </div>
    );
  }

  if (integratedLearningEnabled) {
    return <Suspense fallback={<ScreenLoader />}><LearningWorkspace user={user} onLogout={handleLogout} /></Suspense>;
  }

  // Step 2: Legacy onboarding, preserved behind the redesign switch.
  if (isOnboarding) {
    return <><Suspense fallback={<ScreenLoader />}><WelcomeScreen user={user} onSetupComplete={handleSetupComplete} /></Suspense><BetaFeedback screen="Onboarding" /></>;
  }

  // Step 3: Active Fullscreen Lesson Player
  if (activeLesson) {
    return (
      <>
        <Suspense fallback={<ScreenLoader />}>
          <LessonActive
            module={activeLesson}
            initialHearts={user.stats.hearts}
            onQuit={handleLessonQuit}
            onLessonFinish={handleLessonFinish}
          />
        </Suspense>
      </>
    );
  }

  // Step 3.5: Boss fight (graduation gauntlet)
  if (activeBossFight) {
    return (
      <>
        <Suspense fallback={<ScreenLoader />}>
          <BossFight
            onWin={handleBossWin}
            onQuit={() => setActiveExperience(null)}
          />
        </Suspense>
        <BetaFeedback screen="Boss Fight" />
      </>
    );
  }

  // Step 3.75: isolated Clutch Round engine spike
  if (activeExperience?.type === 'clutch') {
    return (
      <Suspense fallback={<ScreenLoader />}>
        <ClutchRoundScreen onQuit={() => setActiveExperience(null)} />
      </Suspense>
    );
  }

  // Renders the specific tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'labs':
        return <Suspense fallback={<ScreenLoader />}><Labs /></Suspense>;
      case 'lessons':
        return <LessonsTab user={user} onStartLesson={(mod) => setActiveExperience({ type: 'lesson', module: mod })} />;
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
            onStartLesson={(mod) => setActiveExperience({ type: 'lesson', module: mod })}
            onStartBossFight={() => setActiveExperience({ type: 'boss' })}
            onStartClutchRound={() => setActiveExperience({ type: 'clutch' })}
            onStartDailyWord={handleStartDailyWord}
            onReplenishHearts={handleReplenishHearts}
          />
        );
    }
  };

  return (
    <DebateProvider user={user} onUpdateStats={handleUpdateStats}>
      <div className="min-h-screen bg-[#EEF2F6] flex flex-col justify-between text-gray-800 font-sans">
        {(saveStatus === 'saving' || saveStatus === 'error') && (
          <div
            className={`fixed right-4 top-4 z-[70] flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-lg ${
              saveStatus === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-purple-200 bg-white text-[#7E22CE]'
            }`}
            role="status"
          >
            {saveStatus === 'saving' ? (
              <><RefreshCw size={15} className="animate-spin" /> Saving progress…</>
            ) : (
              <>
                Progress was not saved.
                <button type="button" onClick={retryFailedSave} className="underline cursor-pointer">Retry</button>
              </>
            )}
          </div>
        )}
        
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
                lessonResult.graduation ? 'bg-purple-200/50 animate-pulse' : lessonResult.isPassed ? 'bg-emerald-100/40 animate-pulse' : 'bg-rose-100/40'
              }`} />

              <div className="flex flex-col items-center space-y-3">
                <Mascot
                  expression={lessonResult.isPassed ? 'celebrating' : 'sad'}
                  outfit={user.stats.foxOutfit || 'classic'}
                  size={150}
                />
                {lessonResult.graduation ? (
                  <>
                    <div className="flex items-center gap-2 text-[#A855F7]">
                      <GraduationCap size={28} />
                      <h2 className="text-2xl md:text-3xl font-black tracking-tight">You've Graduated!</h2>
                    </div>
                    <p className="text-gray-500 font-semibold text-xs md:text-sm">
                      You defeated Professor Argus and completed the <strong className="text-gray-800 font-extrabold">Beginner</strong> track. Welcome to <strong className="text-[#A855F7] font-extrabold">Intermediate</strong>!
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className={`text-2xl md:text-3xl font-black tracking-tight ${
                      lessonResult.isPassed ? 'text-[#22C55E]' : 'text-rose-600'
                    }`}>
                      {lessonResult.isPassed ? 'Lesson Passed!' : 'Constructive Defeat!'}
                    </h2>
                    <p className="text-gray-500 font-semibold text-xs md:text-sm">
                      {lessonResult.isPassed ? 'Completed' : 'Attempted'}: <strong className="text-gray-800 font-extrabold">{lessonResult.moduleTitle}</strong>
                    </p>
                  </>
                )}
              </div>

              {/* Stats roll-up indicators */}
              {!lessonResult.graduation && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100" id="result_summary_grid">
                {/* XP Reward */}
                <div className="text-center">
                  <div className="h-9 w-9 rounded-full bg-purple-100 text-[#A855F7] flex items-center justify-center mx-auto mb-1">
                    <Sparkles size={18} className="fill-[#A855F7]" />
                  </div>
                  <div className="font-extrabold text-gray-800 text-sm">+{lessonResult.xpGained} XP</div>
                  <div className="text-[9px] font-bold text-gray-400 uppercase">Earned</div>
                  {!!lessonResult.rhetoricGained && (
                    <div className="text-[9px] font-black text-[#F97316] uppercase mt-1" id="result_rhetoric_gain">
                      +{lessonResult.rhetoricGained} Rhetoric
                    </div>
                  )}
                </div>

                {/* Accuracy / curriculum mastery */}
                <div className="text-center">
                  <div className="h-9 w-9 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-1">
                    <CheckCircle size={18} />
                  </div>
                  <div className="font-extrabold text-gray-800 text-sm">{lessonResult.accuracy}%</div>
                  <div className="text-[9px] font-bold text-gray-400 uppercase">
                    {lessonResult.masteryTracked ? 'Accuracy' : 'Correct'}
                  </div>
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
              )}

              {lessonResult.masteryTracked && (
                <div className={`rounded-2xl border px-4 py-3 text-xs font-bold ${
                  lessonResult.mastered
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : lessonResult.isPassed
                      ? 'border-purple-200 bg-purple-50 text-purple-700'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                }`} id="result_mastery_note">
                  {lessonResult.mastered
                    ? `Mastery reached. Your best score is ${lessonResult.bestAccuracy}%.`
                    : lessonResult.isPassed
                      ? `Module passed. Reach ${MODULE_MASTERY_PERCENT}% to master it; your best is ${lessonResult.bestAccuracy}%.`
                      : `Score at least 70% to pass. Your best score is ${lessonResult.bestAccuracy}%.`}
                </div>
              )}

              {lessonResult.freezeConsumed && (
                <div className="flex items-center gap-2 justify-center text-xs md:text-sm font-bold text-sky-700 bg-sky-50 border border-sky-100 rounded-2xl px-4 py-2.5" id="streak_freeze_used_note">
                  🧊 Streak Freeze used. Your streak is safe!
                </div>
              )}

              {/* Encouragement text */}
              <p className="text-xs md:text-sm text-gray-500 leading-relaxed font-medium">
                {lessonResult.graduation
                  ? "You’ve mastered the fundamentals of Policy debate: the Plan, Disadvantages, Topicality, round structure, refutation, and championship delivery. A fresh Intermediate track awaits. Onward, orator!"
                  : lessonResult.isPassed
                  ? "Outstanding logical structure. You navigated stakeholder dynamics and constructed watertight rebuttals. Ready for the next node!"
                  : "Your argument fell into a slight structural trap! Don't fret, debate is about practice. We've replenished your lives so you can study again immediately!"}
              </p>

              <button
                id="btn_claim_rewards"
                onClick={() => setLessonResult(null)}
                className="w-full py-4 bg-[#A855F7] hover:bg-[#9333EA] text-white rounded-2xl font-bold text-sm md:text-base shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {lessonResult.graduation ? 'Enter Intermediate' : 'Claim Rewards & Return'} <ArrowRight size={18} />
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
            <Suspense fallback={<ScreenLoader />}>{renderTabContent()}</Suspense>
          </div>

          {/* Elegant Footer branding */}
          <footer className="w-full text-center py-6 text-xs text-gray-400 font-medium" id="page_branding_footer">
            Rhetorica Gamified Academy • Build airtight cases & champion debate tournaments.
          </footer>
        </main>

      </div>
      <BetaFeedback screen={activeTab} />
    </div>
    </DebateProvider>
  );
}
