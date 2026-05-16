import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { doc, getDoc, collection, query, where, limit, getDocs, addDoc, serverTimestamp, setDoc, deleteDoc, writeBatch } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../contexts/AuthContext";
import { Star, ArrowLeft, Tag, Info, ShoppingCart, MessageSquare, ShieldCheck, Share2, Edit3, Bookmark, BookmarkCheck } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ItemCard from "../components/ItemCard";
import RatingSystem from "../components/RatingSystem";

export default function ItemDetails() {
  const { itemId } = useParams();
  const { user, isAdmin } = useAuth();
  const [item, setItem] = useState<any>(null);
  const [similarItems, setSimilarItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [shared, setShared] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loadingBookmark, setLoadingBookmark] = useState(false);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  const handleBookmark = async () => {
    if (!user || !item) return;
    setLoadingBookmark(true);
    try {
      const bookmarkRef = doc(db, "users", user.uid, "bookmarks", item.id);
      if (isBookmarked) {
        await deleteDoc(bookmarkRef);
        setIsBookmarked(false);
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
      }
    } catch (err) {
      console.error("Bookmark Error:", err);
    } finally {
      setLoadingBookmark(false);
    }
  };

  useEffect(() => {
    async function checkBookmark() {
      if (!user || !itemId) return;
      try {
        const bookmarkRef = doc(db, "users", user.uid, "bookmarks", itemId);
        const snap = await getDoc(bookmarkRef);
        setIsBookmarked(snap.exists());
      } catch (err) {
        console.error("Check bookmark error:", err);
      }
    }
    checkBookmark();
  }, [user, itemId]);

  useEffect(() => {
    async function fetchItem() {
      if (!itemId) return;
      setLoading(true);
      try {
        const docRef = doc(db, "items", itemId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          setItem({ id: docSnap.id, ...data });

          // Fetch similar items in same category
          const similarQ = query(
            collection(db, "items"),
            where("category", "==", data.category),
            limit(5)
          );
          const similarSnap = await getDocs(similarQ);
          setSimilarItems(
            similarSnap.docs
              .map(d => ({ id: d.id, ...d.data() }))
              .filter(d => d.id !== itemId)
              .slice(0, 4)
          );

          // Track View
          if (user) {
            await addDoc(collection(db, "users", user.uid, "activity"), {
              userId: user.uid,
              itemId: itemId,
              action: "view",
              timestamp: serverTimestamp(),
              metadata: { title: data.title, category: data.category }
            });
          }
        }
      } catch (err) {
        console.error("Fetch Item Error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchItem();
    window.scrollTo(0, 0);
  }, [itemId, user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-slate-800">Item not found</h2>
        <Link to="/" className="text-blue-600 font-medium mt-4 inline-block">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-20">
      <div className="flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors font-medium">
          <ArrowLeft className="w-4 h-4" /> Back to exploration
        </Link>
        
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Link 
              to={`/admin?edit=${item.id}`} 
              className="p-2.5 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all flex items-center gap-2 text-sm font-bold"
            >
              <Edit3 className="w-4 h-4" /> Edit
            </Link>
          )}
          <button 
            onClick={handleBookmark}
            disabled={loadingBookmark}
            className={`p-2.5 rounded-xl transition-all flex items-center gap-2 text-sm font-bold ${
              isBookmarked 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-200" 
                : "bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-200"
            }`}
          >
            {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            {isBookmarked ? "Saved" : "Save"}
          </button>
          <button 
            onClick={handleShare}
            className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all flex items-center gap-2 text-sm font-bold relative"
          >
            <Share2 className="w-4 h-4" /> 
            {shared ? "Copied!" : "Share"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Gallery */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative aspect-square md:aspect-[4/3] lg:aspect-square rounded-[2.5rem] overflow-hidden shadow-2xl bg-slate-50 border border-slate-100"
        >
          <img 
            src={item.imageUrl} 
            alt={item.title} 
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover" 
          />
          <div className="absolute top-6 left-6 flex flex-wrap gap-2">
            {item.tags?.map((tag: string) => (
              <span key={tag} className="px-3 py-1 bg-white/90 backdrop-blur-md text-slate-800 text-xs font-bold rounded-lg shadow-sm flex items-center gap-1">
                <Tag className="w-3 h-3" /> {tag}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Info */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-8"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-lg uppercase tracking-wider">
                {item.category}
              </span>
              <div className="flex items-center gap-1 text-yellow-500 font-bold">
                <Star className="w-5 h-5 fill-current" />
                {item.rating || "4.8"}
              </div>
            </div>
            <h1 className="text-5xl font-black text-slate-900 tracking-tight leading-tight">
              {item.title}
            </h1>
          </div>

          <p className="text-xl text-slate-600 leading-relaxed font-medium">
            {item.description || "Experience the pinnacle of curated selection. Our AI engine has identified this as a high-affinity match for your current trajectory."}
          </p>

          <div className="grid grid-cols-2 gap-4">
             <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Pricing Model</p>
                <p className="text-xl font-bold text-slate-800">Contact for Quote</p>
             </div>
             <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Availability</p>
                <p className="text-xl font-bold text-green-600">In Stock</p>
             </div>
          </div>

          <div className="space-y-4 pt-4">
            <button className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg hover:bg-slate-800 transition-all shadow-xl flex items-center justify-center gap-3 active:scale-[0.98]">
               Interested <ShoppingCart className="w-6 h-6" />
            </button>
            <div className="flex items-center justify-center gap-6 text-slate-400 font-medium text-sm">
                <div className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Secure Transaction</div>
                <div className="flex items-center gap-1.5"><MessageSquare className="w-4 h-4" /> 24/7 Support</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Extended Info Section */}
      <section className="bg-white p-12 rounded-[3rem] shadow-sm border border-slate-100 grid md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 mb-2">
              <Info className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Technical Details</h3>
            <p className="text-slate-500 leading-relaxed">
              Every aspect of this {item.category.toLowerCase().slice(0, -1)} has been verified by our quality assurance neural networks to ensure it meets our strict community standards.
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 mb-2">
              <ArrowLeft className="w-6 h-6 rotate-180" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Community Impact</h3>
            <p className="text-slate-500 leading-relaxed">
              Join thousands of others who have explored this selection. Rated consistently high for impact and long-term value in the {item.category} quadrant.
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 mb-2">
              <Star className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">Expert Review</h3>
            <p className="text-slate-500 leading-relaxed">
              "A definitive example of excellence in its category. We recommend this for anyone prioritizing innovation and design integrity."
            </p>
          </div>
      </section>

      {/* Ratings and Reviews */}
      <section className="max-w-3xl mx-auto w-full">
        <RatingSystem itemId={item.id} />
      </section>

      {/* Similar Items */}
      {similarItems.length > 0 && (
        <section className="space-y-8">
           <div className="flex items-center justify-between px-4">
            <h3 className="text-3xl font-black text-slate-900 tracking-tight">More in {item.category}</h3>
            <Link to="/" className="text-blue-600 font-bold hover:underline">Explore all</Link>
          </div>
           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similarItems.map((similar, idx) => (
              <motion.div
                key={similar.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <ItemCard item={similar} />
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
