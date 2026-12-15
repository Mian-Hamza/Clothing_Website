import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="container-page py-28 text-center">
      <p className="font-display text-8xl text-sand">404</p>
      <h1 className="section-title mt-4 mb-3">Page not found</h1>
      <p className="mb-8 text-charcoal/60">The page you're looking for doesn't exist or has moved.</p>
      <Link to="/" className="btn-primary">Back to home</Link>
    </section>
  );
}