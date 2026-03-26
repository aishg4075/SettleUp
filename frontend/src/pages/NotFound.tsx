import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <h1 className="text-6xl font-bold text-gray-300">404</h1>
      <p className="mt-4 text-gray-600">Page not found</p>
      <Link to="/dashboard" className="mt-4 text-emerald-600 hover:underline">
        Go to Dashboard
      </Link>
    </div>
  );
}
