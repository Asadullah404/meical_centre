// ExportPage.tsx
import React from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase"; // adjust path to your firebase.ts

// 🔹 Function to export Firestore data
async function exportFirestore() {
  // List all your collections here
  const collections = ["users", "doctors", "appointments", "medicines"];

  let exportData: any = {};

  for (const col of collections) {
    const snap = await getDocs(collection(db, col));
    exportData[col] = {};
    snap.forEach((doc) => {
      exportData[col][doc.id] = doc.data();
    });
  }

  // Add timestamp to filename
  const date = new Date().toISOString().split("T")[0];
  const filename = `firestore-export-${date}.json`;

  // Download JSON in browser
  const blob = new Blob([JSON.stringify(exportData, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}

export default function ExportPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
      <h1 className="text-2xl font-bold mb-4">Firestore Export</h1>
      <button
        onClick={exportFirestore}
        className="px-6 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 shadow-lg"
      >
        Export Firestore Data
      </button>
    </div>
  );
}
