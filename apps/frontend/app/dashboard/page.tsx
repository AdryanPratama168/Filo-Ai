import Link from "next/link";

async function getProjects() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/projects`, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${/* ambil token dari cookie (nanti) */ ""}`,
    },
  });
  return res.json();
}

export default async function DashboardPage() {
  const projects = await getProjects();

  return (
    <div className="p-8 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Your Projects</h1>
        <Link
          href="/dashboard/upload"
          className="px-4 py-2 rounded bg-black text-white text-sm"
        >
          Upload Video
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {projects.map((p: any) => (
          <Link
            key={p.id}
            href={`/dashboard/projects/${p.id}`}
            className="border rounded-lg p-4 hover:bg-muted transition"
          >
            <h2 className="font-semibold">{p.name}</h2>
            <p className="text-xs text-muted-foreground mt-1">
              {p.type} • {p.status}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
