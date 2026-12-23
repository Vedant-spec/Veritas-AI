// Re-mounts on navigation, giving each screen a short entrance transition.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="rise">{children}</div>;
}
