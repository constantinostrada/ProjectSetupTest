export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          ProjectSetupTest
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          Next.js 14 · TypeScript · Tailwind CSS · Prisma
        </p>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">
            Setup status
          </h2>
          <ul className="space-y-1 text-gray-600">
            <li>✅ Next.js 14 with App Router</li>
            <li>✅ TypeScript (strict mode)</li>
            <li>✅ Tailwind CSS</li>
            <li>✅ ESLint &amp; Prettier</li>
            <li>✅ Prisma (SQLite for dev, Postgres-ready)</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
