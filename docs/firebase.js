import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    orderBy,
    query,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCOZXlSvdjk9_AxEzWhhpgfd92IV5wZgqw",
  authDomain: "voltguard-ai.firebaseapp.com",
  projectId: "voltguard-ai",
  storageBucket: "voltguard-ai.firebasestorage.app",
  messagingSenderId: "110294925807",
  appId: "1:110294925807:web:51cedf07b3ca74ec37761a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db=getFirestore(app);
async function saveReportToFirebase(reportData) {
    try {
        await addDoc(collection(db, "reports"), {
            ...reportData,
            createdAt: serverTimestamp()
        });

        console.log("✅ Report saved to Firebase");
    } catch (error) {
        console.error("Firebase Error:", error);
    }
}
async function loadReports() {
    const q = query(
        collection(db, "reports"),
        orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
}
export { 
  db, 
  collection,
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  serverTimestamp,
  loadReports,
  saveReportToFirebase
 };