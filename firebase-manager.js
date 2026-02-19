import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getDatabase, ref, set, get, push, onValue, child } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-database.js";
import { getStorage, ref as sRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js";
import { firebaseConfig } from "./firebase-config.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const storage = getStorage(app);

// User ID Management (Simulating session/device-based ID since no Auth is requested)
const getUserId = () => {
    let userId = localStorage.getItem('mindcare_uid');
    if (!userId) {
        userId = 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
        localStorage.setItem('mindcare_uid', userId);
    }
    return userId;
};

const userId = getUserId();

// Database Helpers
export const dbOps = {
    getUid: () => userId,

    // Save data at a specific path
    save: async (path, data) => {
        try {
            await set(ref(db, path), data);
            return true;
        } catch (error) {
            console.error("Firebase Save Error:", error);
            return false;
        }
    },

    // Push data to a list
    add: async (path, data) => {
        try {
            const newRef = push(ref(db, path));
            await set(newRef, { ...data, id: newRef.key });
            return newRef.key;
        } catch (error) {
            console.error("Firebase Add Error:", error);
            return null;
        }
    },

    // Get data once
    read: async (path) => {
        try {
            const snapshot = await get(ref(db, path));
            return snapshot.exists() ? snapshot.val() : null;
        } catch (error) {
            console.error("Firebase Read Error:", error);
            return null;
        }
    },

    // Subscribe to real-time updates
    subscribe: (path, callback) => {
        const dataRef = ref(db, path);
        return onValue(dataRef, (snapshot) => {
            callback(snapshot.val());
        });
    },

    // Profile Helpers
    getProfile: async () => {
        return await dbOps.read(`users/${userId}/profile`);
    },

    saveProfile: async (data) => {
        return await dbOps.save(`users/${userId}/profile`, data);
    },

    // History Helpers
    getHistory: async () => {
        const history = await dbOps.read(`users/${userId}/history`);
        if (!history) return [];
        return Object.values(history).sort((a, b) => b.timestamp - a.timestamp);
    },

    // Community Helpers
    getGroups: async () => {
        const groups = await dbOps.read('groups');
        if (!groups) return [];
        return Object.values(groups);
    },

    addGroup: async (group) => {
        return await dbOps.add('groups', group);
    },

    getMessages: async (chatId) => {
        const msgs = await dbOps.read(`chats/${chatId}`);
        if (!msgs) return [];
        return Object.values(msgs).sort((a, b) => a.timestamp - b.timestamp);
    },

    sendDirectMessage: async (chatId, msg) => {
        return await dbOps.add(`chats/${chatId}`, msg);
    }
};

// Storage Helpers
export const storageOps = {
    upload: async (file, folder = 'uploads') => {
        try {
            const fileName = `${Date.now()}_${file.name}`;
            const fileRef = sRef(storage, `${folder}/${userId}/${fileName}`);
            await uploadBytes(fileRef, file);
            const url = await getDownloadURL(fileRef);
            return url;
        } catch (error) {
            console.error("Firebase Upload Error:", error);
            return null;
        }
    }
};
