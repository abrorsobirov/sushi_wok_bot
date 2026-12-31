const PATHS = {
  leaf: 'M5 19c0-9 5-14 15-14 0 10-5 15-14 15M5 21c1-5 4-8 9-10',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  bowl: 'M3 11h18a9 9 0 0 1-6 8.500H9A9 9 0 0 1 3 11M9 7c0-2 1-2 1-4M14 7c0-2 1-2 1-4',
  tap: 'M7 3h10v18H7zM11 18h2M10 8h4M10 11h4',
  bag: 'M5 8h14l-1 13H6zM9 10V7a3 3 0 0 1 6 0v3',
  arrow: 'M4 12h15M14 7l5 5-5 5',
};

export default function Icon({ name }) {
  return (
    <svg className="svg-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
