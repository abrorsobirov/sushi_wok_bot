export default function Heading({ eyebrow, children }) {
  return (
    <div className="heading">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{children}</h2>
      <i aria-hidden="true" />
    </div>
  );
}
