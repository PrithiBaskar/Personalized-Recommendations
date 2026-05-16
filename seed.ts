import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const items = [
  {
    title: "Interstellar",
    category: "Movies",
    imageUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=800&q=80",
    tags: ["Sci-Fi", "Space", "Nolan"],
    description: "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival."
  },
  {
    title: "Inception",
    category: "Movies",
    imageUrl: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80",
    tags: ["Sci-Fi", "Thriller", "Action"],
    description: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea."
  },
  {
    title: "Complete Python Bootcamp",
    category: "Courses",
    imageUrl: "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800&q=80",
    tags: ["Programming", "Python", "Data Science"],
    description: "Learn Python like a Professional Start from the basics and go all the way to creating your own applications and games."
  },
  {
    title: "MacBook Pro M3",
    category: "Products",
    imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80",
    tags: ["Tech", "Apple", "Performance"],
    description: "The most powerful laptop ever built for creators and professionals."
  },
  {
    title: "Dark Knight",
    category: "Movies",
    imageUrl: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&q=80",
    tags: ["Action", "Crime", "Drama"],
    description: "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham."
  },
  {
    title: "UI/UX Design Masterclass",
    category: "Courses",
    imageUrl: "https://images.unsplash.com/photo-1586717791821-3f44a563eb4c?w=800&q=80",
    tags: ["Design", "Interface", "Creative"],
    description: "Master the art of user interface and user experience design from industry experts."
  },
  {
    title: "Atomic Habits",
    category: "Books",
    imageUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80",
    tags: ["Self-Help", "Productivity", "James Clear"],
    description: "An easy and proven way to build good habits and break bad ones."
  },
  {
    title: "The Alchemist",
    category: "Books",
    imageUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&q=80",
    tags: ["Fiction", "Adventure", "Paulo Coelho"],
    description: "A fable about following your dream."
  },
  {
    title: "Deep Work",
    category: "Books",
    imageUrl: "https://images.unsplash.com/photo-1491841573634-28140fc7ced7?w=800&q=80",
    tags: ["Productivity", "Focus", "Cal Newport"],
    description: "Rules for focused success in a distracted world."
  },
  {
    title: "Sony WH-1000XM5",
    category: "Products",
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80",
    tags: ["Audio", "Sony", "Lifestyle"],
    description: "Industry leading noise canceling headphones."
  },
  {
    title: "Kindle Paperwhite",
    category: "Products",
    imageUrl: "https://images.unsplash.com/photo-1594980596870-8cb5210135e1?w=800&q=80",
    tags: ["Reading", "Tech", "Amazon"],
    description: "The thinnest, lightest Kindle Paperwhite yet."
  },
  {
    title: "Sapiens",
    category: "Books",
    imageUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&q=80",
    tags: ["History", "Science", "Yuval Noah Harari"],
    description: "A brief history of humankind."
  },
  {
    title: "Clean Code",
    category: "Books",
    imageUrl: "https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=800&q=80",
    tags: ["Programming", "Software", "Robert Martin"],
    description: "A handbook of agile software craftsmanship."
  },
  {
    title: "The Pragmatic Programmer",
    category: "Books",
    imageUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&q=80",
    tags: ["Programming", "Software", "Best Practices"],
    description: "Your journey to mastery."
  },
  {
    title: "1984",
    category: "Books",
    imageUrl: "https://images.unsplash.com/photo-1543004218-ee141d8e950b?w=800&q=80",
    tags: ["Classic", "Dystopian", "George Orwell"],
    description: "A classic novel about a dystopian total state."
  },
  {
    title: "iPhone 15 Pro",
    category: "Products",
    imageUrl: "https://images.unsplash.com/photo-1696446701796-da61225697cc?w=800&q=80",
    tags: ["Tech", "Apple", "Phone"],
    description: "The latest and greatest from Apple."
  },
  {
    title: "Logitech MX Master 3S",
    category: "Products",
    imageUrl: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800&q=80",
    tags: ["Tech", "Accessories", "Logitech"],
    description: "The ultimate productivity mouse."
  },
  {
    title: "Keychron K2",
    category: "Products",
    imageUrl: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&q=80",
    tags: ["Tech", "Keyboard", "Keychron"],
    description: "A wireless mechanical keyboard."
  }
];

async function seed() {
  console.log("Seeding data...");
  const snap = await getDocs(collection(db, "items"));
  const existingTitles = new Set(snap.docs.map(doc => doc.data().title));

  for (const item of items) {
    if (existingTitles.has(item.title)) {
      console.log(`Skipping existing: ${item.title}`);
      continue;
    }
    await addDoc(collection(db, "items"), {
      ...item,
      rating: (4 + Math.random()).toFixed(1),
      ratingCount: Math.floor(Math.random() * 5000),
      createdAt: serverTimestamp()
    });
    console.log(`Added: ${item.title}`);
  }
  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
