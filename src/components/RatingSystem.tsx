import React, { useState, useEffect } from "react";
import { db } from "../lib/firebase";
import { collection, query, where, getDocs, addDoc, serverTimestamp, updateDoc, doc } from "firebase/firestore";
import { Star, MessageSquare, Send } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { cn } from "../lib/utils";

interface RatingSystemProps {
  itemId: string;
}

export default function RatingSystem({ itemId }: RatingSystemProps) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userRating, setUserRating] = useState<any>(null);
  const [allRatings, setAllRatings] = useState<any[]>([]);

  useEffect(() => {
    fetchRatings();
    if (user) {
      checkUserRating();
    }
  }, [itemId, user]);

  const fetchRatings = async () => {
    try {
      const q = query(collection(db, "items", itemId, "ratings"), where("value", ">", 0));
      const snap = await getDocs(q);
      setAllRatings(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error("Fetch ratings error:", err);
    }
  };

  const checkUserRating = async () => {
    try {
      const q = query(
        collection(db, "items", itemId, "ratings"), 
        where("userId", "==", user!.uid)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const data = snap.docs[0].data();
        setUserRating({ id: snap.docs[0].id, ...data });
        setRating(data.value);
        setComment(data.comment || "");
      }
    } catch (err) {
      console.error("Check user rating error:", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || rating === 0) return;

    setIsSubmitting(true);
    try {
      const ratingData = {
        userId: user.uid,
        userName: user.displayName,
        userPhoto: user.photoURL,
        itemId,
        value: rating,
        comment,
        timestamp: serverTimestamp()
      };

      if (userRating) {
        await updateDoc(doc(db, "items", itemId, "ratings", userRating.id), ratingData);
      } else {
        await addDoc(collection(db, "items", itemId, "ratings"), ratingData);
      }

      // Track Activity
      await addDoc(collection(db, "users", user.uid, "activity"), {
        userId: user.uid,
        itemId,
        action: "rating",
        timestamp: serverTimestamp(),
        metadata: { value: rating }
      });

      fetchRatings();
      checkUserRating();
    } catch (err) {
      console.error("Submit rating error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100">
        <h4 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600" />
          {userRating ? "Update Your Review" : "Share Your Thoughts"}
        </h4>

        {!user ? (
          <p className="text-slate-500 font-medium italic">Please sign in to leave a review.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Rate this selection</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHover(star)}
                    onMouseLeave={() => setHover(0)}
                    className="p-1 transition-transform active:scale-90"
                  >
                    <Star 
                      className={cn(
                        "w-8 h-8 transition-colors",
                        (hover || rating) >= star ? "fill-yellow-400 text-yellow-400" : "text-slate-300"
                      )} 
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Your comment (optional)</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What did you think of this?"
                className="w-full p-4 bg-white border border-slate-200 rounded-2xl h-24 focus:ring-2 focus:ring-blue-500 text-slate-700 font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || rating === 0}
              className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {isSubmitting ? "Submitting..." : userRating ? "Update Review" : "Submit Review"}
            </button>
          </form>
        )}
      </div>

      <div className="space-y-6">
        <h4 className="text-xl font-bold text-slate-800 flex items-center gap-2 px-2">
          Community Reviews
          <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{allRatings.length}</span>
        </h4>

        {allRatings.length === 0 ? (
          <p className="text-slate-400 italic px-2">No reviews yet. Be the first to share your experience!</p>
        ) : (
          <div className="grid gap-4">
            {allRatings.map((r) => (
              <div key={r.id} className="p-6 bg-white rounded-2xl border border-slate-100 shadow-sm flex gap-4">
                <img 
                  src={r.userPhoto || `https://ui-avatars.com/api/?name=${r.userName}`} 
                  className="w-10 h-10 rounded-xl" 
                />
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-800 text-sm">{r.userName || "Neural Explorer"}</p>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star 
                          key={s} 
                          className={cn("w-3 h-3", s <= r.value ? "fill-yellow-400 text-yellow-400" : "text-slate-200")} 
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-slate-600 text-sm italic">"{r.comment || "No comment provided."}"</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest pt-2">
                    {r.timestamp?.toDate().toLocaleDateString() || "Recently"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
