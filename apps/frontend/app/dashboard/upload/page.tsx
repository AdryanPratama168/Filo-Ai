"use client";

import { useState } from "react";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUpload() {
    if (!file) return;
    setLoading(true);

    const key = `uploads/${Date.now()}-${file.name}`;

    // 1. minta signed URL dari backend
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/storage/upload?key=${encodeURIComponent(
        key,
      )}&type=${encodeURIComponent(file.type)}`,
    );
    const { url } = await res.json();

    // 2. upload langsung ke R2
    await fetch(url, {
      method: "PUT",
      body: file,
      headers: {
        "Content-Type": file.type,
      },
    });

    // 3. beritahu backend untuk bikin project + video_source + ai_job(transcribe)
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/projects/from-upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: file.name,
        storagePath: key,
        type: "video_clip",
      }),
    });

    setLoading(false);
    alert("Uploaded & processing started!");
  }

  return (
    <div className="p-8 space-y-4">
      <h1 className="text-2xl font-bold">Upload Video</h1>
      <input
        type="file"
        accept="video/*"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />
      <button
        onClick={handleUpload}
        disabled={!file || loading}
        className="px-4 py-2 rounded bg-black text-white"
      >
        {loading ? "Uploading..." : "Upload & Process"}
      </button>
    </div>
  );
}
