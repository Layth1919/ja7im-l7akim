/* ============================================================
   NEWS (Firebase)
   Shared by news.js, article.js and add-news.js.

   Every news is saved in 2 documents with the same id:
   - news/{id}         small card data: title, thumb (small picture), createdAt
   - newsContent/{id}  heavy data: description, image (big picture)
   So the list page loads only small documents and stays fast.
   ============================================================ */
import { db, getUser } from "./firebase.js";
import {
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  getDoc,
  doc,
  writeBatch,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// the latest news for the list page: [{ id, title, thumb, createdAt }, ...]
export async function getNewsList(max = 30) {
  const q = query(collection(db, "news"), orderBy("createdAt", "desc"), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map(function (d) {
    return { id: d.id, ...d.data() };
  });
}

// one full news for the article page, or null if it doesn't exist
// returns { id, title, thumb, createdAt, description, image }
export async function getNewsItem(id) {
  const results = await Promise.all([
    getDoc(doc(db, "news", id)),
    getDoc(doc(db, "newsContent", id))
  ]);

  const card = results[0];
  const content = results[1];

  if (!card.exists()) return null;

  return { id: id, ...card.data(), ...(content.exists() ? content.data() : {}) };
}

// Firestore timestamp -> "19 nov. 2026"
export function formatDay(timestamp) {
  if (!timestamp) return "";
  return timestamp.toDate().toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

/* ---------- Adding a news (used by add-news.js) ---------- */

// one visitor can add one news every 10 minutes (the Firebase rules enforce it too)
export const COOLDOWN_MINUTES = 10;

// minutes left before this visitor can add another news (0 = he can add one now)
export async function getWaitMinutes() {
  const user = await getUser();
  const snap = await getDoc(doc(db, "posters", user.uid));
  if (!snap.exists() || !snap.data().lastPost) return 0;

  const left = snap.data().lastPost.toMillis() + COOLDOWN_MINUTES * 60000 - Date.now();
  return left > 0 ? Math.ceil(left / 60000) : 0;
}

// saves a news: { title, description, thumb, image }  (thumb and image are "data:image/jpeg;base64,..." texts)
// the 3 writes succeed together or fail together
export async function addNews(news) {
  const user = await getUser();

  const newsRef = doc(collection(db, "news")); // new id
  const batch = writeBatch(db);

  batch.set(newsRef, {
    title: news.title,
    thumb: news.thumb,
    createdAt: serverTimestamp()
  });

  batch.set(doc(db, "newsContent", newsRef.id), {
    description: news.description,
    image: news.image
  });

  // remembers when this visitor posted (for the 10 minutes limit)
  batch.set(doc(db, "posters", user.uid), {
    lastPost: serverTimestamp()
  });

  await batch.commit();
  return newsRef.id;
}
