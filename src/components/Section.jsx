export default function Section({
  title,
  subtitle,
  afterTitle,
  side,
  open,
  onToggle,
  sectionRef,
  children,
}) {
  return (
    <details ref={sectionRef} className="panel collapsible" open={open}>
      <summary
        className="section-summary"
        onClick={(e) => {
          // Keep <details> controlled by React state so keyboard and mouse toggles stay in sync.
          e.preventDefault();
          onToggle();
        }}
      >
        <div className="summary-main">
          <div className="summary-title">{title}</div>
          {subtitle && <div className="summary-sub">{subtitle}</div>}
          {afterTitle}
        </div>
        <div className="summary-side">
          {side}
          <span className="chevron" aria-hidden="true" />
        </div>
      </summary>
      <div className="section-body">{children}</div>
    </details>
  );
}
