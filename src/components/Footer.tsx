export function Footer(): JSX.Element {
  return (
    <footer className="mt-24 border-t border-mist bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-10 text-sm text-pine/60 md:flex-row md:items-center md:justify-between">
        <p className="font-display text-lg text-pine">Verdura<span className="text-mandarin">.</span></p>
        <p>Fresh groceries, delivered the same day. Built for the Khizex full-stack internship.</p>
        <p className="font-tag">test payments only — no real cards</p>
      </div>
    </footer>
  );
}
