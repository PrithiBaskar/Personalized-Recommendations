import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { collection, addDoc, getDocs, deleteDoc, doc, serverTimestamp, query, orderBy, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Plus, Trash2, Database, BarChart3, Settings, Edit3, X, Search } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useSearchParams } from "react-router-dom";
import { cn } from "../lib/utils";

export default function AdminPanel() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Movies");
  const [imageUrl, setImageUrl] = useState("");
  const [tags, setTags] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    const editId = searchParams.get("edit");
    if (editId && items.length > 0) {
      const itemToEdit = items.find(i => i.id === editId);
      if (itemToEdit) {
        startEdit(itemToEdit);
      }
    }
  }, [searchParams, items]);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, "items"), orderBy("createdAt", "desc")));
      setItems(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (item: any) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setImageUrl(item.imageUrl);
    setTags(item.tags?.join(", ") || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setTags("");
    setImageUrl("");
    setSearchParams({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        title,
        category,
        imageUrl: imageUrl || `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80`,
        tags: tags.split(",").map(t => t.trim()).filter(Boolean),
        updatedAt: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, "items", editingId), data);
      } else {
        await addDoc(collection(db, "items"), {
          ...data,
          createdAt: serverTimestamp(),
          rating: (4 + Math.random()).toFixed(1),
          ratingCount: Math.floor(Math.random() * 1000)
        });
      }
      
      resetForm();
      fetchItems();
    } catch (err) {
      console.error("Save Item Error:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    await deleteDoc(doc(db, "items", id));
    fetchItems();
  };

  return (
    <div className="space-y-10">
      {/* Admin Header */}
      <div className="flex items-center justify-between bg-slate-900 p-8 rounded-3xl text-white">
        <div className="space-y-2">
          <h2 className="text-3xl font-bold flex items-center gap-3">
            <Settings className="w-8 h-8 text-blue-400" />
            System Administration
          </h2>
          <p className="text-slate-400 font-medium">Manage recommendation assets and monitor neural network health.</p>
        </div>
        <div className="hidden md:flex gap-4">
           <div className="bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-widest">Active Users</span>
              <span className="text-lg font-bold">1.2k</span>
           </div>
           <div className="bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-widest">AI Accuracy</span>
              <span className="text-lg font-bold text-green-400">94.2%</span>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Add/Edit Item Form */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              {editingId ? <Edit3 className="w-5 h-5 text-indigo-600" /> : <Plus className="w-5 h-5 text-blue-600" />}
              {editingId ? "Update Asset" : "Add New Asset"}
            </h3>
            {editingId && (
              <button onClick={resetForm} className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-sm font-bold">
                <X className="w-4 h-4" /> Cancel
              </button>
            )}
          </div>
          <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-600">Title</label>
              <input 
                type="text" 
                required 
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. Inception"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-600">Category</label>
              <select 
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option>Movies</option>
                <option>Music</option>
                <option>Courses</option>
                <option>Products</option>
                <option>Books</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-600">Image URL (Optional)</label>
              <input 
                type="text" 
                value={imageUrl}
                onChange={e => setImageUrl(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-600">Tags (comma separated)</label>
              <input 
                type="text" 
                value={tags}
                onChange={e => setTags(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Sci-Fi, Thriller, Mind-bending"
              />
            </div>
            <button 
              type="submit"
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200"
            >
              {editingId ? "Update Asset" : "Add Asset"}
            </button>
          </form>
        </section>

        {/* Assets List */}
        <section className="lg:col-span-2 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-600" />
              Asset Catalog ({items.length})
            </h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Search catalog..."
                value={catalogSearch}
                onChange={e => setCatalogSearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 w-full"
              />
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
             {loading ? (
                <div className="p-8 space-y-4">
                  {[1, 2, 3].map(n => <div key={n} className="h-10 bg-slate-50 rounded-lg animate-pulse" />)}
                </div>
             ) : (
               <table className="w-full text-left">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Asset</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items
                      .filter(i => i.title.toLowerCase().includes(catalogSearch.toLowerCase()))
                      .map(item => (
                      <tr key={item.id} className={cn("hover:bg-slate-50 transition-colors", editingId === item.id && "bg-blue-50/50")}>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img src={item.imageUrl} className="w-10 h-10 rounded-lg object-cover" referrerPolicy="no-referrer" />
                            <span className="font-bold text-slate-700">{item.title}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                           <span className="text-xs font-bold text-slate-400">{item.category}</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => startEdit(item)}
                              className="p-2 text-slate-400 hover:text-blue-500 transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => handleDelete(item.id)}
                              className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
               </table>
             )}
          </div>
        </section>
      </div>

      {/* Analytics Mockup */}
      <section className="space-y-6">
        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-violet-600" />
          Neural Engine Performance
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
           <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm text-center">
              <span className="text-3xl font-bold text-blue-600">8.4k</span>
              <span className="block text-xs font-bold text-slate-400 uppercase mt-2">Predictions Generated</span>
           </div>
           <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm text-center">
              <span className="text-3xl font-bold text-green-600">12ms</span>
              <span className="block text-xs font-bold text-slate-400 uppercase mt-2">Avg. Latency</span>
           </div>
           <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm text-center">
              <span className="text-3xl font-bold text-indigo-600">42%</span>
              <span className="block text-xs font-bold text-slate-400 uppercase mt-2">Click-Thru Rate</span>
           </div>
           <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm text-center">
              <span className="text-3xl font-bold text-violet-600">1.2m</span>
              <span className="block text-xs font-bold text-slate-400 uppercase mt-2">Data Points Learned</span>
           </div>
        </div>
      </section>
    </div>
  );
}
