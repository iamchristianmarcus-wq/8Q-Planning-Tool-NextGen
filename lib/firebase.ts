// We are using Global Scripts in index.html, so we access the global object
const firebase = (window as any).firebase;

const firebaseConfig = {
  apiKey: "AIzaSyBKH0WGMQleHkQaOcRS6XD5RVS84LZgsf4",
  authDomain: "q-startup-dashboard.firebaseapp.com",
  projectId: "q-startup-dashboard",
  storageBucket: "q-startup-dashboard.firebasestorage.app",
  messagingSenderId: "642660163696",
  appId: "1:642660163696:web:2443e01d6cade2462114b5",
  measurementId: "G-XM4T5NP05Q"
};

// Check if already initialized to prevent errors
const app = !firebase.apps.length ? firebase.initializeApp(firebaseConfig) : firebase.app();

export const auth = app.auth();
export const db = app.firestore();

try {
  db.enablePersistence().catch((err: any) => {
    console.warn("Firebase persistence error", err.code);
  });
} catch (e) {
  console.warn("Persistence enable error", e);
}

export const signInWithGoogle = async () => {
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    await auth.signInWithPopup(provider);
  } catch (error: any) {
    console.error("Login failed", error);
    if (error.code === 'auth/operation-not-supported-in-this-environment') {
        alert("Login failed: This application must be run on a web server (http or https). It seems you are running it from a file system or a restricted environment where web storage/cookies are blocked.");
    } else {
        alert("Login failed: " + error.message);
    }
  }
};

export const logout = () => auth.signOut();

// Wrappers for LandingPage.tsx compatibility
// The first argument is ignored because we use the global 'auth' instance
export const createUserWithEmailAndPassword = (authInstance: any, email: string, pass: string) => {
  return auth.createUserWithEmailAndPassword(email, pass);
};

export const signInWithEmailAndPassword = (authInstance: any, email: string, pass: string) => {
  return auth.signInWithEmailAndPassword(email, pass);
};