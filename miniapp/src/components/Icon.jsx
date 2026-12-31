const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4 4',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 20c1-4 4-5 8-5s7 1 8 5',
  leaf: 'M5 19c0-9 5-14 15-14 0 10-5 15-14 15M5 21c1-5 4-8 9-10',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  bowl: 'M3 11h18a9 9 0 0 1-6 8.500H9A9 9 0 0 1 3 11M9 7c0-2 1-2 1-4M14 7c0-2 1-2 1-4',
  tap: 'M7 3h10v18H7zM11 18h2M10 8h4M10 11h4',
  bag: 'M5 8h14l-1 13H6zM9 10V7a3 3 0 0 1 6 0v3',
  arrow: 'M4 12h15M14 7l5 5-5 5',
  plus: 'M12 5v14M5 12h14',
};

export default function Icon({ name }) {
  return (
    <svg className="svg-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
