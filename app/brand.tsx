import Link from "next/link";
export function Brand() {
  return (
    <Link href="/#top" aria-label="OrderX home" className="brand inline-flex items-center">
      <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true">
        <path fill="var(--green)" d="M2 14C2 6 7 2 15 2h10c8 0 13 5 13 13v8c0 8-5 13-13 13H14L4 40l1-10a14 14 0 0 1-3-9z"/>
        <path d="m11 19 6 6 12-13" stroke="white" strokeWidth="4.5" fill="none" strokeLinejoin="round" strokeLinecap="round"/>
      </svg>
      Order<span>X</span>
    </Link>
  );
}
