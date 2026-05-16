import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { collection, getDocs, query, limit, orderBy, writeBatch, doc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { BrainCircuit, Sparkles, History, AlertCircle, Bookmark, BarChart3, Clock, Zap } from "lucide-react";
import { motion } from "motion/react";
import ItemCard from "../components/ItemCard";
import { getRecommendations } from "../services/geminiService";

export default function Dashboard() {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(true);
  const [loadingBookmarks, setLoadingBookmarks] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [clearingActivity, setClearingActivity] = useState(false);
  const [aiError, setAiError] = useState<"permission" | "quota" | "generic" | false>(false);

  const handleClearActivity = async () => {
    if (!user || activity.length === 0) return;
    if (!confirm("Are you sure you want to clear your activity history? This will reset your AI recommendations.")) return;

    setClearingActivity(true);
    try {
      const batch = writeBatch(db);
      const activitySnap = await getDocs(collection(db, "users", user.uid, "activity"));
      activitySnap.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      await batch.commit();
      setActivity([]);
      setRecommendations([]); // Recommendations are stale now
    } catch (err) {
      console.error("Clear Activity Error:", err);
    } finally {
      setClearingActivity(false);
    }
  };

  const handleRemoveBookmark = (itemId: string) => {
    setBookmarks(prev => prev.filter(bm => bm.itemId !== itemId));
  };

  useEffect(() => {
    if (!user) return;

    async function fetchData() {
      try {
        // Fetch User Activity
        const activityQ = query(
          collection(db, "users", user!.uid, "activity"), 
          orderBy("timestamp", "desc"), 
          limit(20)
        );
        const activitySnap = await getDocs(activityQ);
        const activityLogs = activitySnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setActivity(activityLogs);
        setLoadingActivity(false);

        // Fetch User Bookmarks
        const bookmarksSnap = await getDocs(collection(db, "users", user!.uid, "bookmarks"));
        const bookmarksList = bookmarksSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setBookmarks(bookmarksList);
        setLoadingBookmarks(false);

        // Fetch All Items for AI to pick from
        const itemsSnap = await getDocs(collection(db, "items"));
        const allItems = itemsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        if (allItems.length === 0) {
          setLoadingRecs(false);
          return;
        }

        // Call Recommendation AI (Frontend)
        try {
          const recData = await getRecommendations(
            { displayName: user!.displayName, email: user!.email },
            activityLogs,
            allItems.slice(0, 50)
          );
          
          if (recData && recData.length > 0) {
            const recs = recData.map((rec: any) => {
              const item = allItems.find(i => i.id === rec.itemId);
              return item ? { ...item, confidenceScore: rec.confidenceScore, reason: rec.reason } : null;
            }).filter(Boolean);
            setRecommendations(recs);
          } else {
            throw new Error("EMPTY_RECS");
          }
        } catch (err: any) {
          console.warn("AI Recommendations failed, showing popular items instead.");
          setAiError(err.message === "AI_PERMISSION_DENIED" ? "permission" : 
                    err.message === "AI_QUOTA_EXCEEDED" ? "quota" : "generic");
          
          const fallbackRecs = allItems
            .sort(() => 0.5 - Math.random())
            .slice(0, 4)
            .map(item => ({ 
              ...item, 
              confidenceScore: 80, 
              reason: "A popular choice among our community explorers!" 
            }));
          setRecommendations(fallbackRecs);
        }
      } catch (err) {
        console.error("Dashboard Fetch Error:", err);
      } finally {
        setLoadingRecs(false);
      }
    }

    fetchData();
  }, [user]);

  if (!user) return <Navigate to="/login" />;

  return (
    <div className="space-y-12">
      {/* Profile Header */}
      <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-8">
        <div className="relative">
          <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} alt="Profile" className="w-24 h-24 rounded-2xl border-4 border-blue-50 shadow-lg" />
          <div className="absolute -bottom-2 -right-2 p-1.5 bg-blue-600 rounded-lg text-white shadow-lg">
             <BrainCircuit className="w-5 h-5" />
          </div>
        </div>
        <div className="text-center md:text-left space-y-1">
          <h2 className="text-3xl font-bold text-slate-900">{user.displayName}</h2>
          <p className="text-slate-500 font-medium">{user.email}</p>
          <div className="flex flex-wrap gap-2 pt-2 justify-center md:justify-start">
             <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full">Explorer</span>
             <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-xs font-bold rounded-full">Early Adopter</span>
          </div>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <button 
          onClick={() => document.getElementById('activity-section')?.scrollIntoView({ behavior: 'smooth' })}
          className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 hover:border-blue-200 hover:shadow-md transition-all group text-left w-full"
        >
          <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900">{activity.length}</p>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Interactions</p>
          </div>
        </button>
        <button 
          onClick={() => document.getElementById('bookmarks-section')?.scrollIntoView({ behavior: 'smooth' })}
          className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 hover:border-indigo-200 hover:shadow-md transition-all group text-left w-full"
        >
          <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
            <Bookmark className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900">{bookmarks.length}</p>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Saved Items</p>
          </div>
        </button>
        <button 
          onClick={() => document.getElementById('recommendations-section')?.scrollIntoView({ behavior: 'smooth' })}
          className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 hover:border-emerald-200 hover:shadow-md transition-all group text-left w-full"
        >
          <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900">{recommendations.length}</p>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">AI Recs</p>
          </div>
        </button>
        <button 
          className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 hover:border-amber-200 transition-all text-left w-full cursor-default"
        >
          <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-black text-slate-900">
              {activity.length > 50 ? "Expert" : activity.length > 10 ? "Active" : "New"}
            </p>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Growth Phase</p>
          </div>
        </button>
      </section>

      {/* My Bookmarks */}
      {bookmarks.length > 0 && (
        <section id="bookmarks-section" className="space-y-6 scroll-mt-24">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
              <Bookmark className="w-6 h-6 text-blue-600" />
              Your Saved Items
            </h3>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full">{bookmarks.length} saved</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bookmarks.map((bm, idx) => (
              <motion.div
                key={bm.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <ItemCard 
                  item={bm} 
                  showRemoveButton={true}
                  onBookmarkToggle={(itemId, isBookmarked) => {
                    if (!isBookmarked) handleRemoveBookmark(itemId);
                  }}
                />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Personalized Recommendations */}
      <section id="recommendations-section" className="space-y-6 scroll-mt-24">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-indigo-500" />
            Recommended for You
          </h3>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full">
            {aiError ? "Trending Mode" : "AI Analysis Active"}
          </span>
        </div>

        {aiError && (
          <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3 text-amber-800 text-sm">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                {aiError === "permission" ? "AI Permission Denied" : 
                 aiError === "quota" ? "AI Quota Exceeded" : 
                 "AI Recommendations Paused"}
              </p>
              <p className="opacity-80">
                {aiError === "permission" ? "Please check your Gemini API key in Settings > Secrets. Ensure it has access to the gemini-3-flash-preview model." :
                 aiError === "quota" ? "Your API quota has been reached. Consider upgrading to a paid tier in Settings > Secrets for higher limits." :
                 "We're showing popular items as a fallback. Please ensure your Gemini API Key is configured in Settings > Secrets."}
              </p>
            </div>
          </div>
        )}

        {loadingRecs ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(n => <div key={n} className="h-72 bg-slate-100 rounded-2xl animate-pulse" />)}
          </div>
        ) : recommendations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommendations.map((rec, idx) => (
              <motion.div
                key={rec.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
              >
                <ItemCard item={rec} confidence={rec.confidenceScore} />
                <p className="mt-3 text-xs text-slate-400 italic font-medium px-2 line-clamp-2">
                  " {rec.reason} "
                </p>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="bg-indigo-50 p-12 rounded-3xl border border-indigo-100 text-center space-y-4">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <BrainCircuit className="w-8 h-8 text-indigo-600" />
            </div>
            <h4 className="text-xl font-bold text-indigo-900">Training in Progress...</h4>
            <p className="text-indigo-600/70 max-w-md mx-auto">
              Our neural network is learning from your behavior. Interact with more content on the Home page to unlock deep personalized recommendations.
            </p>
          </div>
        )}
      </section>

      {/* Activity History */}
      <section id="activity-section" className="space-y-6 scroll-mt-24">
         <div className="flex items-center justify-between">
           <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
             <History className="w-6 h-6 text-slate-400" />
             Recent Activity
           </h3>
           {activity.length > 0 && (
             <button 
               onClick={handleClearActivity}
               disabled={clearingActivity}
               className="text-xs font-bold text-red-500 hover:text-red-600 px-3 py-1 bg-red-50 rounded-lg transition-colors flex items-center gap-2"
             >
               {clearingActivity ? "Clearing..." : "Clear All"}
             </button>
           )}
         </div>
          
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            {loadingActivity ? (
              <div className="p-8 space-y-4">
                {[1, 2, 3].map(n => <div key={n} className="h-12 bg-slate-50 rounded-xl animate-pulse" />)}
              </div>
            ) : activity.length > 0 ? (
              <table className="w-full text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Item</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Action</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activity.map(log => (
                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-700">{log.metadata?.title || "Unknown Item"}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="px-2.5 py-1 bg-green-50 text-green-600 rounded-md font-bold text-[10px] uppercase">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-400">
                        {log.timestamp?.toDate().toLocaleString() || "Just now"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 font-medium">No activity recorded yet. Start exploring to see history!</div>
            )}
          </div>
      </section>
    </div>
  );
}
