import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { BrainCircuit, LayoutDashboard, Settings, LogOut, LogIn, Sparkles } from "lucide-react";
import { motion } from "motion/react";

export default function Navbar() {
  const { user, isAdmin, logout, loginWithGoogle } = useAuth();

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl text-primary">
          <BrainCircuit className="w-8 h-8" />
          <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">AI-Rec</span>
        </Link>

        <div className="flex items-center gap-6">
          <Link to="/" className="text-slate-600 hover:text-primary transition-colors flex items-center gap-1 font-medium">
             Home
          </Link>
          
          {user ? (
            <>
              <Link to="/dashboard" className="text-slate-600 hover:text-primary transition-colors flex items-center gap-1 font-medium">
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              {isAdmin && (
                <Link to="/admin" className="text-slate-600 hover:text-primary transition-colors flex items-center gap-1 font-medium">
                  <Settings className="w-4 h-4" />
                  Admin
                </Link>
              )}
              <div className="flex items-center gap-4 ml-4 pl-4 border-l border-slate-200">
                <div className="flex items-center gap-2">
                  <img src={user.photoURL || ""} alt="Avatar" className="w-8 h-8 rounded-full border border-slate-200" />
                  <span className="text-sm font-medium text-slate-700 hidden sm:block">{user.displayName}</span>
                </div>
                <button 
                  onClick={() => logout()}
                  className="p-2 text-slate-500 hover:text-red-600 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <button 
              onClick={() => loginWithGoogle()}
              className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2 font-medium hover:bg-primary/90 transition-all shadow-sm"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
