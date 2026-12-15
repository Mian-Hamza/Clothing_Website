import { Link } from "react-router-dom";

export default function PagePlaceholder({ title, step }) {
  return (
    <section className="container-page py-28 text-center">
      <p className="text-sand-dark uppercase tracking-luxe text-xs mb-4">Coming soon</p>
      <h1 className="section-title mb-4">{title}</h1>
      <p className="text-charcoal/60 mb-8">This page is built in Step {step}.</p>
      <Link to="/" className="btn-outline">Back to home</Link>
    </section>
  );
}