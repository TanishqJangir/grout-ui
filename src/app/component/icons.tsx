const icons = {
  plus: "M5 12h14M12 5v14",
  menu: "M4 8h16M4 16h16",
  chevronDown: "m6 9 6 6 6-6",
  arrowLeft: "M19 12H5m7 7-7-7 7-7",
  check: "M20 6 9 17l-5-5",
  arrowRight: "M5 12h14m-7-7 7 7-7 7",
  copy: "M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2ZM4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2",
};

export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="size-3.5 shrink-0"
    >
      <path d={icons[name]} />
    </svg>
  );
}
