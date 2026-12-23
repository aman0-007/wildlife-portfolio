import { Component, type ReactNode } from 'react';
import { Link } from 'react-router';

export const Loading = ({ label = 'Loading' }: { label?: string }) => (
  <div role="status" className="grid min-h-[60vh] place-items-center text-ash">
    <span className="flex items-center gap-4"><span className="size-2.5 animate-pulse rounded-full bg-lichen" />{label}</span>
  </div>
);

export const Empty = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="py-24 text-center"><p className="prose-field mx-auto max-w-[32ch]">{children}</p>{action}</div>
);

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="gutter grid min-h-screen place-content-center gap-4">
        <h1 className="t-lg">Something broke on this page.</h1>
        <button type="button" className="link justify-self-start" onClick={() => location.reload()}>Load it again</button>
      </main>
    );
  }
}

export const Missing = ({ what }: { what: string }) => (
  <main id="main" tabIndex={-1} data-tone="dark" className="gutter grid min-h-screen place-content-center gap-3 outline-none">
    <h1 className="t-lg">No tracks here</h1>
    <p className="max-w-[44ch] text-ash">{what}</p>
    <Link to="/" className="link justify-self-start">Return to the exhibition</Link>
  </main>
);
