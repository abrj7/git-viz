import Sidebar from "@/components/Sidebar";

export default async function RepoLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ owner: string; name: string }>;
}) {
  const { owner, name } = await params;

  return (
    <div className="flex min-h-screen">
      <Sidebar owner={owner} name={name} />
      <main className="flex-1 ml-[240px] p-8">{children}</main>
    </div>
  );
}
