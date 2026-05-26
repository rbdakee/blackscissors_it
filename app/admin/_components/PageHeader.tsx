// Topbar di pagina dell'admin (titolo + sottotitolo + azioni a destra).
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="ad-topbar">
      <div>
        <h1>{title}</h1>
        {subtitle && <div className="ad-topbar-sub">{subtitle}</div>}
      </div>
      {actions && <div>{actions}</div>}
    </header>
  );
}
