import { useEffect, useState } from 'react';
import { getApps, initializeApp } from '@firebase/app';
import { getAuth, onAuthStateChanged } from '@firebase/auth';

export function useFirebaseAuth() {
  const [auth, setAuth] = useState(null);
  const [db, setDb] = useState(null);
  const [firestoreApi, setFirestoreApi] = useState(null);
  const [storage, setStorage] = useState(null);
  const [storageApi, setStorageApi] = useState(null);
  const [realtimeDb, setRealtimeDb] = useState(null);
  const [realtimeApi, setRealtimeApi] = useState(null);
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const env = import.meta.env;
    const config = {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || undefined,
      databaseURL: env.VITE_FIREBASE_DATABASE_URL || undefined,
    };
    if ([config.apiKey, config.authDomain, config.projectId, config.appId].some((item) => !item)) {
      setReady(true);
      return undefined;
    }
    try {
      const app = getApps().length ? getApps()[0] : initializeApp(config);
      const firebaseAuth = getAuth(app);
      setAuth(firebaseAuth);
      import('@firebase/firestore').then((firestore) => {
        let firestoreDb;
        try {
          firestoreDb = firestore.initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
        } catch {
          firestoreDb = firestore.getFirestore(app);
        }
        setDb(firestoreDb);
        setFirestoreApi(firestore);
      }).catch((error) => { console.error('Firestore SDK failed to load', error); });
      if (config.databaseURL) {
        import('@firebase/database').then((databaseModule) => {
          setRealtimeDb(databaseModule.getDatabase(app, config.databaseURL));
          setRealtimeApi(databaseModule);
        }).catch((error) => { console.error('Realtime Database SDK failed to load', error); });
      }
      if (config.storageBucket) {
        import('@firebase/storage').then((storageModule) => {
          setStorage(storageModule.getStorage(app));
          setStorageApi(storageModule);
        }).catch((error) => { console.error('Firebase Storage SDK failed to load', error); });
      }
      return onAuthStateChanged(firebaseAuth, (currentUser) => {
        setUser(currentUser);
        setReady(true);
      });
    } catch (error) {
      console.error('Firebase init failed', error);
      setReady(true);
      return undefined;
    }
  }, []);

  return { auth, db, firestoreApi, storage, storageApi, realtimeDb, realtimeApi, user, setUser, ready };
}
