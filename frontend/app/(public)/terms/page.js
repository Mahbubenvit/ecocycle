export const metadata = { title: 'Terms and Conditions' };

export default function Page() {
  return (
    <section className="section">
      <div className="container-page max-w-3xl">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-secondary">Terms and Conditions</h1>
        <p className="mt-2 text-sm text-base-content/50">Last updated: December 2026</p>
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-base-content/75">
          <section><h2 className="font-display text-xl font-semibold text-secondary">1. Using EcoCycle</h2><p className="mt-2">You must provide accurate information and only request collection of waste from the accepted categories. Hazardous or prohibited items will not be collected.</p></section>
          <section><h2 className="font-display text-xl font-semibold text-secondary">2. Pricing and payment</h2><p className="mt-2">The estimated fee is based on your estimated weight. The final fee is the actual collected weight multiplied by the price per kg saved with your request, and is payable online before recycling is recorded.</p></section>
          <section><h2 className="font-display text-xl font-semibold text-secondary">3. Cancellations</h2><p className="mt-2">You can cancel a request while it is Requested, Approved or Scheduled. After collection has started the request can no longer be cancelled.</p></section>
          <section><h2 className="font-display text-xl font-semibold text-secondary">4. Accounts</h2><p className="mt-2">You are responsible for keeping your login details secure. We may suspend accounts that misuse the platform.</p></section>
          <section><h2 className="font-display text-xl font-semibold text-secondary">5. Changes</h2><p className="mt-2">We may update these terms from time to time. Continued use of the platform means you accept the updated terms.</p></section>
        </div>
      </div>
    </section>
  );
}
