'use client';

import { useEffect, useState } from 'react';

interface ApiResponse {
  message: string;
  timestamp: string;
}

export default function Home() {
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchApiData = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/health');
      if (response.ok) {
        const data = await response.json();
        setApiData(data);
      } else {
        console.error('API request failed');
      }
    } catch (error) {
      console.error('Error fetching API data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            ProjectSetupTest
          </h1>
          <p className="text-lg text-gray-600">
            A full-stack application with Python backend and Next.js frontend
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              Frontend (Next.js)
            </h2>
            <ul className="space-y-2 text-gray-600">
              <li>✅ Next.js 14 with App Router</li>
              <li>✅ TypeScript</li>
              <li>✅ Tailwind CSS</li>
              <li>✅ ESLint & Prettier</li>
            </ul>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              Backend (Python)
            </h2>
            <ul className="space-y-2 text-gray-600">
              <li>✅ FastAPI</li>
              <li>✅ Pydantic</li>
              <li>✅ Uvicorn</li>
              <li>✅ Black & isort</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            API Connection Test
          </h3>
          <button
            onClick={fetchApiData}
            disabled={loading}
            className="bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white px-4 py-2 rounded-md transition-colors"
          >
            {loading ? 'Testing...' : 'Test API Connection'}
          </button>
          
          {apiData && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
              <h4 className="font-medium text-green-800">API Response:</h4>
              <p className="text-green-700">{apiData.message}</p>
              <p className="text-sm text-green-600">
                Timestamp: {apiData.timestamp}
              </p>
            </div>
          )}
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-500">
            Start the backend server on port 8000 to test the API connection
          </p>
        </div>
      </div>
    </main>
  );
}