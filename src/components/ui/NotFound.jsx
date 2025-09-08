import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-gray-900 px-6">
      <h1 className="text-9xl font-bold text-primary">404</h1>
      <h2 className="text-2xl font-semibold mt-4">Page Not Found</h2>
      <p className="mt-2 text-muted text-center max-w-md">
        The page you’re looking for doesn’t exist or has been moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-2xl bg-primary-foreground px-6 py-3 text-primary font-medium shadow hover:bg-primary hover:text-primary-foreground transition"
      >
        Go Home
      </Link>
    </div>
  );
}
