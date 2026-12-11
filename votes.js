/* ============================================================
   VOTES (Firebase)
   Used by motm.js. These functions replace the localStorage ones.
   ============================================================ */
import { db, getUser } from "./firebase.js";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getCountFromServer,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// when the voting of this match closes (a Date), or null if the match doesn't exist
export async function getEndTime(matchId) {
  const snap = await getDoc(doc(db, "matches", matchId));
  if (!snap.exists()) return null;
  return snap.data().endTime.toDate();
}

// the player id this browser already voted for in this match, or null
export async function getMyVote(matchId) {
  const user = await getUser();
  const snap = await getDoc(doc(db, "matches", matchId, "votes", user.uid));
  return snap.exists() ? snap.data().player : null;
}

// saves the vote (the document id is the user id, so only one vote per user per match)
export async function saveVote(matchId, playerId) {
  const user = await getUser();
  await setDoc(doc(db, "matches", matchId, "votes", user.uid), {
    player: playerId,
    createdAt: serverTimestamp()
  });
}

// number of votes of each player, e.g. { 1: 0, 2: 3, 5: 7 } (works only after endTime)
export async function getCounts(matchId, playerIds) {
  const votesRef = collection(db, "matches", matchId, "votes");
  const counts = {};

  await Promise.all(
    playerIds.map(async function (id) {
      const snap = await getCountFromServer(query(votesRef, where("player", "==", id)));
      counts[id] = snap.data().count;
    })
  );

  return counts;
}
