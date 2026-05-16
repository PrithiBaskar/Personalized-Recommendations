export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  interests?: string[];
  createdAt: string;
}

export interface Item {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  imageUrl: string;
  price?: number;
  rating?: number;
  ratingCount?: number;
}

export interface Recommendation {
  itemId: string;
  confidenceScore: number;
  reason: string;
}
