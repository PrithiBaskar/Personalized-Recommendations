import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { BrainCircuit, Sparkles, AlertCircle } from "lucide-react";
import { motion } from "motion/react";

export default function Login() {
  const { user, loginWithGoogle } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  if (user) return <Navigate to="/dashboard" />;

  const handleLogin = async () => {
    setError(null);
    setIsLoggingIn(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      console.error("Login failed:", err);
      setError(err.message || "Failed to sign in. Please try again.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] px-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-100"
      >
        <div className="flex flex-col items-center gap-4 mb-8">
          <div className="p-4 bg-blue-50 rounded-2xl">
            <BrainCircuit className="w-12 h-12 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Welcome Back</h1>
          <p className="text-slate-500 text-center">
            Sign in to access your personalized AI-powered recommendations and dashboard.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl text-sm font-medium flex items-center gap-3 border border-red-100">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={isLoggingIn}
          className="w-full py-3 px-4 bg-white border border-slate-200 text-slate-700 rounded-xl flex items-center justify-center gap-3 font-medium hover:bg-slate-50 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoggingIn ? (
            <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin" />
          ) : (
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
          )}
          {isLoggingIn ? "Signing in..." : "Continue with Google"}
        </button>

        <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-2 gap-4 text-center text-xs text-slate-400">
          <div className="flex flex-col gap-1 items-center">
             <Sparkles className="w-4 h-4 text-blue-400" />
             <span>AI Analysis</span>
          </div>
          <div className="flex flex-col gap-1 items-center">
             <Sparkles className="w-4 h-4 text-indigo-400" />
             <span>Deep Learning</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
