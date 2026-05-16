import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { db } from "../lib/firebase";
import { collection, addDoc, serverTimestamp, doc, setDoc, deleteDoc, getDoc } from "firebase/firestore";
import { Star, Eye, Tag, ArrowRight, Bookmark, BookmarkCheck } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";

interface Item {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  price?: number;
  rating?: number;
  tags?: string[];
  description?: string;
}

export default function ItemCard({ 
  item, 
  confidence,
  onBookmarkToggle,
  showRemoveButton
}: { 
  item: Item, 
  confidence?: number,
  onBookmarkToggle?: (itemId: string, isBookmarked: boolean) => void;
  showRemoveButton?: boolean;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loadingBookmark, setLoadingBookmark] = useState(false);

  useEffect(() => {
    if (!user) return;
    async function checkBookmark() {
      try {
        const bookmarkRef = doc(db, "users", user!.uid, "bookmarks", item.id);
        const snap = await getDoc(bookmarkRef);
        setIsBookmarked(snap.exists());
      } catch (err) {
        console.error("Check bookmark error:", err);
      }
    }
    checkBookmark();
  }, [user, item.id]);

  const handleBookmark = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }

    setLoadingBookmark(true);
    try {
      const bookmarkRef = doc(db, "users", user.uid, "bookmarks", item.id);
      if (isBookmarked) {
        await deleteDoc(bookmarkRef);
        setIsBookmarked(false);
        onBookmarkToggle?.(item.id, false);
      } else {
        await setDoc(bookmarkRef, {
          userId: user.uid,
          itemId: item.id,
          title: item.title,
          imageUrl: item.imageUrl,
          category: item.category,
          timestamp: serverTimestamp()
        });
        setIsBookmarked(true);
        onBookmarkToggle?.(item.id, true);

        // Track Bookmark Action
        await addDoc(collection(db, "users", user.uid, "activity"), {
          userId: user.uid,
          itemId: item.id,
          action: "bookmark",
          timestamp: serverTimestamp(),
          metadata: { title: item.title, category: item.category }
        });
      }
    } catch (err) {
      console.error("Bookmark Error:", err);
    } finally {
      setLoadingBookmark(false);
    }
  };

  const handleTrackClick = async () => {
    // Navigate immediately for fast UX
    navigate(`/item/${item.id}`);

    if (!user) return;
    try {
      await addDoc(collection(db, "users", user.uid, "activity"), {
        userId: user.uid,
        itemId: item.id,
        action: "click",
        timestamp: serverTimestamp(),
        metadata: {
          title: item.title,
          category: item.category
        }
      });
    } catch (err) {
      console.error("Tracking Error:", err);
    }
  };

  return (
    <motion.div 
      whileHover={{ y: -5 }}
      onClick={handleTrackClick}
      className="group bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl transition-all overflow-hidden cursor-pointer relative"
    >
      {confidence && (
        <div className="absolute top-3 right-3 z-10">
          <div className="px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-full shadow-lg flex items-center gap-1">
            <Star className="w-3 h-3 fill-current" />
            {confidence}% Match
          </div>
        </div>
      )}

      <div className="aspect-video relative overflow-hidden bg-slate-100">
        <img 
          src={item.imageUrl || `https://source.unsplash.com/seed/${item.id}/800x600`} 
          alt={item.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        
        {/* Bookmark Button */}
        <button 
          onClick={handleBookmark}
          disabled={loadingBookmark}
          className={cn(
            "absolute top-3 left-3 z-20 p-2 rounded-xl backdrop-blur-md transition-all shadow-lg active:scale-95 group/btn",
            isBookmarked 
              ? "bg-blue-600 text-white" 
              : "bg-white/80 text-slate-400 hover:text-blue-600 hover:bg-white"
          )}
        >
          {isBookmarked ? (
            <BookmarkCheck className="w-5 h-5" />
          ) : (
            <Bookmark className="w-5 h-5 group-hover/btn:fill-blue-50" />
          )}
        </button>

        {showRemoveButton && isBookmarked && (
          <button
            onClick={handleBookmark}
            className="absolute top-3 right-3 z-20 bg-red-500/90 text-white p-2 rounded-xl backdrop-blur-md hover:bg-red-600 transition-all shadow-lg text-[10px] font-bold uppercase tracking-tighter"
          >
            Remove
          </button>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
          <button className="w-full py-2 bg-white text-slate-900 rounded-lg font-bold flex items-center justify-center gap-2 text-sm shadow-xl transform translate-y-2 group-hover:translate-y-0 transition-transform">
             View Details <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-md uppercase tracking-wider">
            {item.category}
          </span>
          <div className="flex items-center gap-1 text-yellow-500 font-bold text-sm">
            <Star className="w-3.5 h-3.5 fill-current" />
            {item.rating || (4 + Math.random()).toFixed(1)}
          </div>
        </div>

        <div>
          <h3 className="font-bold text-slate-800 line-clamp-1 group-hover:text-blue-600 transition-colors">
            {item.title}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
            {item.description || "Deeply integrated recommendations based on your unique behavior and historical preferences."}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(item.tags || ["AI", "Neural", "DeepLearning"]).slice(0, 3).map(tag => (
            <span key={tag} className="text-[10px] flex items-center gap-0.5 text-slate-400 font-medium">
              <Tag className="w-2.5 h-2.5" />
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
