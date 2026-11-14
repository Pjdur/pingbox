import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans flex flex-col">
      {/* Top Navigation */}
      <header className="border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="font-bold text-lg tracking-tight text-blue-600">
            PingBox
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-medium text-gray-600 hover:text-gray-900 transition"
            >
              Log in
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition shadow-sm"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Main Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20 max-w-3xl mx-auto">
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full mb-4">
          Built for Static Sites
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-gray-900 mb-6 leading-tight">
          Lightweight contact chat without the bloat.
        </h1>
        <p className="text-base sm:text-lg text-gray-500 mb-8 max-w-xl leading-relaxed">
          Drop a single embed code onto your portfolio, blog, or static HTML page. 
          Receive inquiries in real time and reply from one clean inbox.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <Link
            href="/login"
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition shadow-md"
          >
            Create Your Free Widget
          </Link>
          <Link
            href="/dashboard"
            className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium rounded-xl text-sm transition"
          >
            Open Dashboard
          </Link>
        </div>

        {/* Feature Highlights */}
        <div className="grid sm:grid-cols-3 gap-6 mt-20 text-left border-t border-gray-100 pt-12 w-full">
          <div>
            <h3 className="font-bold text-gray-900 text-sm mb-1">1. Create an Account</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Sign up in seconds to generate your unique site ID and private dashboard inbox.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm mb-1">2. Embed Anywhere</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Copy and paste one lightweight iframe snippet into any static site or portfolio.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm mb-1">3. Real-Time Replies</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Visitors get a private tracking link to chat back and forth with you live.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}