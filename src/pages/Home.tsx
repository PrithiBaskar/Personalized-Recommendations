import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs, query, orderBy, limit } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Sparkles, TrendingUp, Filter, Search } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ItemCard from "../components/ItemCard";

export default function Home() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [category, setCategory] = useState("All");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  useEffect(() => {
    async function fetchItems() {
      try {
        const q = query(collection(db, "items"), limit(100)); // Fetch more for better search
        const snap = await getDocs(q);
        setItems(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error("Fetch Items Error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchItems();
  }, []);

  const suggestions = search.length > 1 
    ? items.filter(item => 
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase()) ||
        item.tags?.some((t: string) => t.toLowerCase().includes(search.toLowerCase()))
      ).slice(0, 5)
    : [];

  const filteredItems = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase()) || 
                         item.description?.toLowerCase().includes(search.toLowerCase()) ||
                         item.tags?.some((t: string) => t.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = category === "All" || item.category === category;
    const matchesTags = selectedTags.length === 0 || selectedTags.every(tag => item.tags?.includes(tag));
    return matchesSearch && matchesCategory && matchesTags;
  });

  const categories = ["All", ...Array.from(new Set(items.map(i => i.category)))];
  const allTags = Array.from(new Set(items.flatMap(i => i.tags || []))).slice(0, 8);

  const toggleTag = (tag: string) => {
    setSearch(tag); // Clicking a tag now populates the search bar
    setShowSuggestions(true);
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  // Close suggestions on click away
  useEffect(() => {
    const handleClickAway = () => setShowSuggestions(false);
    window.addEventListener("click", handleClickAway);
    return () => window.removeEventListener("click", handleClickAway);
  }, []);

  return (
    <div className="space-y-8" onClick={(e) => e.stopPropagation()}>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 py-20 px-8 rounded-3xl text-white shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />
        
        <div className="relative z-10 max-w-2xl">
          <motion.h1 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-5xl font-extrabold tracking-tight mb-6"
          >
            Discover Your Next <span className="text-blue-200">Obsession</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-blue-50 mb-8 leading-relaxed"
          >
            Powered by state-of-the-art Deep Neural Networks, our engine learns your patterns to recommend the content that truly matters to you.
          </motion.p>
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => {
                const el = document.getElementById('search-bar');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-6 py-3 bg-white text-blue-700 rounded-xl font-bold hover:bg-blue-50 transition-all shadow-lg flex items-center gap-2"
            >
              <TrendingUp className="w-5 h-5" />
              See Trending
            </button>
            <Link 
              to="/dashboard"
              className="px-6 py-3 bg-blue-500/30 backdrop-blur-md border border-white/20 text-white rounded-xl font-bold hover:bg-blue-500/40 transition-all flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5" />
              Personalized Feed
            </Link>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div id="search-bar" className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100 relative z-50">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search movies, courses, products..." 
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500 transition-all font-medium"
          />

          {/* Suggestions Dropdown */}
          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-[100]"
              >
                {suggestions.map((item) => (
                  <Link
                    key={item.id}
                    to={`/item/${item.id}`}
                    className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left"
                  >
                    <img src={item.imageUrl} className="w-10 h-10 rounded-lg object-cover" />
                    <div>
                      <p className="text-sm font-bold text-slate-800">{item.title}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">{item.category}</p>
                    </div>
                  </Link>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => {
                setCategory(cat);
                setSelectedTags([]); // Reset tags when category changes for efficiency
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                category === cat 
                ? "bg-blue-600 text-white shadow-md shadow-blue-200" 
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Tags Filter */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-2 px-2">
          {allTags.map((tag: any) => (
            <button
              key={String(tag)}
              onClick={() => toggleTag(String(tag))}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-all ${
                selectedTags.includes(String(tag))
                ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
                : "bg-white border-slate-200 text-slate-500 hover:border-indigo-300"
              }`}
            >
              # {String(tag)}
            </button>
          ))}
        </div>
      )}

      {/* Content Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
            <div key={n} className="h-80 bg-slate-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredItems.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <ItemCard item={item} />
            </motion.div>
          ))}
        </div>
      )}

      {!loading && filteredItems.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
          <p className="text-slate-400 font-medium">No items found matching your criteria.</p>
        </div>
      )}
    </div>
  );
}
