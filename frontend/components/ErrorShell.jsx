import Link from 'next/link';
import Navbar from './Navbar';
import Footer from './Footer';

export default function ErrorShell({ code, title, text, icon: Icon, actions, children }) {
  return (
    <>
      <Navbar />
      <main className="leaf-bg grid flex-1 place-items-center px-4 py-20">
        <div className="mx-auto max-w-lg text-center">
          <div className="relative mx-auto grid h-28 w-28 place-items-center rounded-full bg-primary/10 text-primary">{Icon && <Icon size={52} />}</div>
          <p className="mt-6 font-display text-6xl font-semibold text-primary">{code}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-secondary">{title}</h1>
          <p className="lead mt-3">{text}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {actions || (
              <>
                <Link href="/" className="btn-eco">Back to home</Link>
                <Link href="/waste-categories" className="btn-eco-outline">Browse categories</Link>
              </>
            )}
          </div>
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}
