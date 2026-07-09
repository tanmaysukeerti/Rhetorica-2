import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile, DebateFormat, SkillLevel } from '../types';
import { auth, getUserProfile, saveUserProfile } from '../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import Mascot from './Mascot';
import { Mail, Lock, User, Sparkles, LogIn, ArrowRight, Chrome } from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: (user: UserProfile, isNewUser: boolean) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [mascotExpression, setMascotExpression] = useState<'happy' | 'thinking' | 'neutral' | 'sad'>('neutral');
  const [mascotSpeech, setMascotSpeech] = useState('Welcome to Rhetorica! Let\'s sharpen your logical arguments together!');

  const handleMascotFocus = (field: string) => {
    switch (field) {
      case 'username':
        setMascotExpression('happy');
        setMascotSpeech("Ah, an excellent name for a master debater! Pick something memorable.");
        break;
      case 'email':
        setMascotExpression('thinking');
        setMascotSpeech("We'll use your email to track your achievements and leaderboard status.");
        break;
      case 'password':
        setMascotExpression('neutral');
        setMascotSpeech("Make your password secure, like an airtight argument framework!");
        break;
      default:
        setMascotExpression('neutral');
    }
  };

  const handleMascotBlur = () => {
    setMascotExpression('neutral');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password || (!isLogin && !username)) {
      setMascotExpression('sad');
      setMascotSpeech("Whoops! Don't leave any blanks in your constructive case!");
      setError("Please fill out all required fields.");
      return;
    }

    if (password.length < 6) {
      setMascotExpression('thinking');
      setMascotSpeech("A strong argument needs structure! Make your password at least 6 characters.");
      setError("Password must be at least 6 characters long.");
      return;
    }

    try {
      setMascotExpression('thinking');
      setMascotSpeech(isLogin ? "Verifying credentials with the tournament rules..." : "Setting up your orator workspace...");
      
      let userProfile: UserProfile;
      let isNewUser = false;

      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;
        const existingProfile = await getUserProfile(uid);

        if (existingProfile) {
          userProfile = existingProfile;
        } else {
          // Fallback if auth exists but no profile doc exists in firestore
          userProfile = {
            username: email.split('@')[0],
            email: email,
            stats: {
              xp: 120,
              streak: 3,
              lastActive: new Date().toISOString(),
              completedLessons: [],
              unlockedModules: ['policy_mod1', 'pf_mod1', 'ld_mod1', 'bp_mod1', 'ws_mod1'],
              hearts: 5,
              level: 'beginner',
              format: 'policy',
              foxOutfit: 'classic',
            }
          };
          await saveUserProfile(uid, userProfile);
        }
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;
        isNewUser = true;

        userProfile = {
          username: username,
          email: email,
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
        await saveUserProfile(uid, userProfile);
      }

      setMascotExpression('happy');
      setMascotSpeech(isLogin ? "Boom! Rebuttal ready. Logging you in!" : "Welcome to the team! Let's build your profile.");

      setTimeout(() => {
        onAuthSuccess(userProfile, isNewUser);
      }, 1000);

    } catch (err: any) {
      console.error(err);
      setMascotExpression('sad');
      
      let friendlyError = err.message || "An error occurred during authentication.";
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        friendlyError = "Invalid email or password. Please try again.";
        setMascotSpeech("Hmm, those credentials don't match our register. Check for typos!");
      } else if (err.code === 'auth/email-already-in-use') {
        friendlyError = "This email is already registered. Try signing in instead!";
        setMascotSpeech("That email already has a podium reserved! Try signing in.");
      } else if (err.code === 'auth/invalid-email') {
        friendlyError = "Please enter a valid email address.";
        setMascotSpeech("That email address doesn't look structurally valid!");
      } else if (err.code === 'auth/weak-password') {
        friendlyError = "Password must be at least 6 characters.";
        setMascotSpeech("Make your defense stronger! Use a longer password.");
      } else if (err.code === 'auth/operation-not-allowed') {
        friendlyError = "Email/Password sign-in is not enabled in the Firebase Console. Please enable it in your Auth settings, or sign in instantly using Google Sign-In below!";
        setMascotSpeech("Our arena's email gate is locked! Ask the tournament admin to enable it, or use Google Sign-In!");
      }

      setError(friendlyError);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setError('');
      setMascotExpression('thinking');
      setMascotSpeech("Connecting with your Google Account...");

      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUser = userCredential.user;
      const uid = firebaseUser.uid;

      let userProfile = await getUserProfile(uid);

      if (!userProfile) {
        userProfile = {
          username: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Orator',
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
        await saveUserProfile(uid, userProfile);
      }

      setMascotExpression('happy');
      setMascotSpeech("Boom! Google account authenticated successfully!");

      setTimeout(() => {
        onAuthSuccess(userProfile, true);
      }, 1000);

    } catch (err: any) {
      console.error(err);
      setMascotExpression('sad');
      let friendlyError = err.message || "An error occurred during Google Sign-In.";
      if (err.code === 'auth/popup-closed-by-user') {
        friendlyError = "The sign-in popup was closed before completing.";
        setMascotSpeech("Ah, the Google podium window was closed before signing in! Let's retry.");
      }
      setError(friendlyError);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF2F6] flex flex-col items-center justify-center p-4 md:p-6" id="auth_container">
      {/* Title Header */}
      <div className="text-center mb-8" id="auth_header">
        <h1 className="text-4xl md:text-5xl font-black text-[#A855F7] tracking-tight flex items-center justify-center gap-2">
          <span>Rhetorica</span>
          <span className="text-[10px] bg-[#F97316] text-white px-3 py-1 rounded-full font-black uppercase tracking-widest self-center shadow-sm">
            Debate
          </span>
        </h1>
        <p className="text-gray-500 font-bold mt-2 max-w-sm mx-auto">
          Learn, practice, and master speech and refutation in a gamified arena.
        </p>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center" id="auth_layout">
        {/* Mascot Column (Tablet/Desktop show, hides on small screens but keep accessible) */}
        <div className="col-span-12 md:col-span-5 flex flex-col items-center text-center p-4" id="auth_mascot_column">
          <Mascot
            expression={mascotExpression}
            outfit="classic"
            size={180}
            speechBubble={mascotSpeech}
          />
          <h2 className="text-xl font-black text-[#1F2937] mt-4 hidden md:block uppercase tracking-wide">Meet Felix</h2>
          <p className="text-sm text-gray-500 font-semibold max-w-xs mt-1 hidden md:block">
            Felix the Fox is your personal debate coach. He will guide you through multiple levels, exercises, and styles!
          </p>
        </div>

        {/* Input Form Column */}
        <div className="col-span-12 md:col-span-7" id="auth_form_column">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-white rounded-3xl border-2 border-[#E5E7EB] border-b-4 p-6 md:p-8"
          >
            <div className="flex border-b-2 border-[#E5E7EB] pb-4 mb-6 justify-around" id="auth_toggle_tabs">
              <button
                id="tab_login"
                onClick={() => {
                  setIsLogin(true);
                  setError('');
                  setMascotSpeech("Welcome back! What are we preparing to debate today?");
                }}
                className={`text-lg font-black uppercase tracking-wide pb-2 transition-all relative cursor-pointer ${
                  isLogin ? 'text-[#A855F7]' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                Sign In
                {isLogin && (
                  <motion.div
                    layoutId="active_tab_line"
                    className="absolute bottom-[-18px] left-0 right-0 h-1 bg-[#A855F7] rounded-full"
                  />
                )}
              </button>
              <button
                id="tab_signup"
                onClick={() => {
                  setIsLogin(false);
                  setError('');
                  setMascotSpeech("Create a new account and begin your journey as a master orator!");
                }}
                className={`text-lg font-black uppercase tracking-wide pb-2 transition-all relative cursor-pointer ${
                  !isLogin ? 'text-[#A855F7]' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                Create Account
                {!isLogin && (
                  <motion.div
                    layoutId="active_tab_line"
                    className="absolute bottom-[-18px] left-0 right-0 h-1 bg-[#A855F7] rounded-full"
                  />
                )}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" id="auth_form">
              {/* Username field (Signup only) */}
              {!isLogin && (
                <div className="space-y-1.5" id="field_username_group">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest" htmlFor="input_username">
                    Debater Handle / Username
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                      <User size={18} />
                    </span>
                    <input
                      id="input_username"
                      type="text"
                      placeholder="e.g., Cicero99"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      onFocus={() => handleMascotFocus('username')}
                      onBlur={handleMascotBlur}
                      className="w-full pl-10 pr-4 py-3.5 border-2 border-[#E5E7EB] rounded-2xl focus:border-[#A855F7] focus:outline-none font-bold text-gray-800 text-sm md:text-base focus:ring-4 focus:ring-[#A855F7]/10"
                    />
                  </div>
                </div>
              )}

              {/* Email field */}
              <div className="space-y-1.5" id="field_email_group">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest" htmlFor="input_email">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                    <Mail size={18} />
                  </span>
                  <input
                    id="input_email"
                    type="email"
                    placeholder="you@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => handleMascotFocus('email')}
                    onBlur={handleMascotBlur}
                    className="w-full pl-10 pr-4 py-3.5 border-2 border-[#E5E7EB] rounded-2xl focus:border-[#A855F7] focus:outline-none font-bold text-gray-800 text-sm md:text-base focus:ring-4 focus:ring-[#A855F7]/10"
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="space-y-1.5" id="field_password_group">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest" htmlFor="input_password">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                    <Lock size={18} />
                  </span>
                  <input
                    id="input_password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => handleMascotFocus('password')}
                    onBlur={handleMascotBlur}
                    className="w-full pl-10 pr-4 py-3.5 border-2 border-[#E5E7EB] rounded-2xl focus:border-[#A855F7] focus:outline-none font-bold text-gray-800 text-sm md:text-base focus:ring-4 focus:ring-[#A855F7]/10"
                  />
                </div>
              </div>

              {/* Error box */}
              {error && (
                <div className="bg-rose-50 border-2 border-rose-100 text-rose-600 text-xs md:text-sm p-3.5 rounded-2xl font-bold flex items-start gap-2 animate-shake" id="auth_error_box">
                  <span className="font-extrabold">❌ Error:</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                id="btn_auth_submit"
                type="submit"
                className={`w-full py-4 text-white font-black text-xs md:text-sm uppercase tracking-widest rounded-2xl shadow-3d transition-all cursor-pointer flex items-center justify-center gap-2 transform active:scale-95 ${
                  isLogin
                    ? 'bg-[#A855F7] shadow-[0_4px_0_0_#9333EA] hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#9333EA] active:translate-y-[4px] active:shadow-none'
                    : 'bg-[#F97316] shadow-[0_4px_0_0_#EA580C] hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#EA580C] active:translate-y-[4px] active:shadow-none'
                }`}
              >
                {isLogin ? (
                  <>
                    <LogIn size={16} /> Enter the Debate Club
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Claim Your Fox Mascot
                  </>
                )}
                <ArrowRight size={14} />
              </button>

              {/* Divider */}
              <div className="flex items-center my-4" id="auth_divider">
                <div className="flex-grow border-t-2 border-[#E5E7EB]"></div>
                <span className="px-3 text-[10px] font-black text-gray-400 uppercase tracking-widest">Or</span>
                <div className="flex-grow border-t-2 border-[#E5E7EB]"></div>
              </div>

              {/* Google Sign-In Button */}
              <button
                id="btn_google_signin"
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-4 bg-white border-2 border-[#E5E7EB] border-b-4 hover:border-gray-300 font-black text-xs md:text-sm uppercase tracking-widest rounded-2xl text-gray-700 transition-all cursor-pointer flex items-center justify-center gap-2 transform active:scale-95 shadow-sm active:translate-y-[2px]"
              >
                <Chrome size={16} className="text-[#A855F7]" />
                Continue with Google
              </button>

              {/* Temporary Admin Sign In */}
              <button
                id="btn_admin_bypass"
                type="button"
                onClick={() => {
                  const mockAdmin = {
                    username: 'RhetoricaAdmin',
                    email: 'rhetorica@gmail.com',
                    stats: {
                      xp: 9999,
                      streak: 365,
                      lastActive: new Date().toISOString(),
                      completedLessons: [],
                      unlockedModules: [
                        'policy_mod1', 'policy_mod2', 'policy_mod3',
                        'pf_mod1', 'pf_mod2', 'pf_mod3',
                        'ld_mod1', 'ld_mod2', 'ld_mod3',
                        'bp_mod1', 'bp_mod2', 'bp_mod3',
                        'ws_mod1', 'ws_mod2', 'ws_mod3'
                      ],
                      hearts: 9999,
                      level: 'beginner' as const,
                      format: 'policy' as const,
                      foxOutfit: 'classic' as const,
                    }
                  };
                  onAuthSuccess(mockAdmin, false);
                }}
                className="w-full mt-3 py-4 bg-[#F3E8FF] border-2 border-[#D8B4FE] border-b-4 hover:border-[#C084FC] font-black text-xs md:text-sm uppercase tracking-widest rounded-2xl text-[#9333EA] transition-all cursor-pointer flex items-center justify-center gap-2 transform active:scale-95 shadow-sm active:translate-y-[2px]"
              >
                <LogIn size={16} />
                Admin / Developer Sign In
              </button>
            </form>

            <div className="text-center mt-6 text-[11px] text-gray-400 font-semibold" id="auth_legal_footer">
              By joining, you agree to our 10-point orator's conduct and respectful feedback guideline. Enjoy learning in the community!
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
