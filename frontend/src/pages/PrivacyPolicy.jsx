const sections = [
  {
    title: "What we collect",
    body: [
      "Account details: your name, email, phone number and password (stored only as a secure hash).",
      "Orders: delivery name, phone, address and what you bought.",
      "Body measurements you choose to save, and what you type to the Size Advisor.",
      
    ],
  },
  {
    title: "How we use it",
    body: [
      "To process and deliver your orders and contact you about them.",
      "To recommend your size and create try-on previews when you ask for them.",
      "To keep the store secure and prevent abuse.",
      "We do not sell your personal information.",
    ],
  },
  {
    title: "Virtual Try-On photos",
    body: [
      "Your photo is sent to a third-party AI service to generate the preview. We delete your original photo from our servers right after processing, and we delete the generated preview after 7 days.",
      "Only you (and our store administrators, if needed to resolve a problem) can view your preview. Try-On is optional, and you must tick a consent box each time.",
    ],
  },
  {
    title: "Size Advisor",
    body: [
      "The text and measurements you type are processed by an AI provider to understand your message. We do not send your name, email or address to it.",
    ],
  },
  {
    title: "Services that help us run the store",
    body: [
      "Website hosting (Vercel), application hosting (Render), database and file storage (Supabase), and AI services for Size Advisor and Try-On. They process data on our behalf to provide their service.",
    ],
  },
  {
    title: "Cookies and local storage",
    body: [
      "We use your browser's local storage to keep you logged in and to remember your cart. We do not use advertising trackers.",
    ],
  },
  {
    title: "How long we keep data",
    body: [
      "Account and order records are kept while your account is active and as needed for our business records. Try-On originals are not kept, and Try-On previews are removed after 7 days.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "You can view and edit your profile and measurements in My Account. To ask for a copy of your data or to have your account and data deleted, email us at the address below.",
    ],
  },
  {
    title: "Contact",
    body: ["Funoon, Lahore, Pakistan. Email: hello@funoon.com"],
  },
];

export default function PrivacyPolicy() {
  return (
    <section className="container-page max-w-3xl py-16">
      <p className="mb-2 text-xs uppercase tracking-luxe text-sand-dark">Legal</p>
      <h1 className="section-title">Privacy Policy</h1>
      <p className="mt-3 text-sm text-charcoal/60">Last updated: {new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>

      <div className="mt-10 space-y-10">
        {sections.map((s) => (
          <div key={s.title}>
            <h2 className="mb-3 font-display text-2xl">{s.title}</h2>
            <ul className="space-y-2 text-sm leading-relaxed text-charcoal/80">
              {s.body.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}