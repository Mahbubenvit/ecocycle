export const metadata = { title: 'Privacy Policy' };

export default function Page() {
  return (
    <section className="section">
      <div className="container-page max-w-3xl">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-secondary">Privacy Policy</h1>
        <p className="mt-2 text-sm text-base-content/50">Last updated: December 2026</p>
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-base-content/75">
          <section><h2 className="font-display text-xl font-semibold text-secondary">1. Information we collect</h2><p className="mt-2">We collect the details you give us when you register (name, email, phone number), your pickup addresses and the waste details you submit. Payment card details are handled directly by our payment provider (Stripe) and are never stored on our servers.</p></section>
          <section><h2 className="font-display text-xl font-semibold text-secondary">2. How we use it</h2><p className="mt-2">We use your information to provide collection services, assign operators, calculate fees, process payments, send in-app notifications and improve the platform.</p></section>
          <section><h2 className="font-display text-xl font-semibold text-secondary">3. Sharing</h2><p className="mt-2">Your name, phone number and pickup address are shared with the operator assigned to your request. We do not sell personal data.</p></section>
          <section><h2 className="font-display text-xl font-semibold text-secondary">4. Your rights</h2><p className="mt-2">You can view and update your profile at any time and contact us to request deletion of your account.</p></section>
          <section><h2 className="font-display text-xl font-semibold text-secondary">5. Contact</h2><p className="mt-2">Questions about privacy? Email hello@ecocycle.example.</p></section>
        </div>
      </div>
    </section>
  );
}
