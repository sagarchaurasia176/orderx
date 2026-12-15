import type { Sample } from "./samples";

export function Avatar({ shop }: Pick<Sample, "shop">) {
  const rahul = shop === "Bakery";
  return (
    <svg aria-hidden="true" width="38" height="38" viewBox="0 0 40 40" className="rounded-full shrink-0">
      <path fill={rahul ? "#ffdaa5" : "#e5dcff"} d="M0 0h40v40H0z"/>
      <path fill="#31251f" d={rahul ? "M11 18Q6 6 16 7Q21 2 28 8Q35 9 29 20Z" : "M6 33Q8 24 9 15Q9 4 20 4Q30 4 31 17L35 36Z"}/>
      <path fill={rahul ? "#297b66" : "#92568d"} d="M4 42Q5 29 20 29T36 42Z"/>
      <path fill="#bd7444" d="M16 24h8v7q-4 5-8 0z"/>
      <path fill="#da8d57" d="M12 16Q7 13 10 21L12 22Q14 29 20 29T28 22Q34 15 28 16L27 12Q21 14 16 10L12 15Z"/>
      <path fill="#302622" d="M15 18a1 1.4 0 1 0 2 0 1 1.4 0 1 0-2 0m8 0a1 1.4 0 1 0 2 0 1 1.4 0 1 0-2 0"/>
      {rahul && <path fill="#452d1f" d="M11.5 18Q14 25 17 22Q20 20 23 22Q26 25 28.5 18Q29 29 20 29T11.5 18"/>}
      <path d="M17.5 23q2.5 2.7 5 0" stroke="#fff8e4" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

export function ProductIcon({ image }: Pick<Sample["items"][number], "image">) {
  const chocolate = image === "chocolate";
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" aria-hidden="true" className="product">
      <rect width="48" height="48" rx="11" fill={({chocolate:"#faebe1",vanilla:"#fff2d7",tee:"#e4f3eb",cap:"#e6eff9"})[image]}/>
      <ellipse cx="24" cy="38" rx="17" ry="3" fill="#492709" opacity=".1"/>
      {image === "tee" ? (
        <g>
          <path fill="#59977b" d="M17 8l-8 4-6 10 8 4 3-5v18h21V21l3 5 7-4-6-10-9-4q-6 7-13 0"/>
          <path fill="#8dc0a4" d="M17 8l-8 4-6 10 7 3 5-7v18h17V18l6 6 5-3-5-9-8-4q-6 11-13 0"/>
          <path fill="#59977b" d="M24 18h6v6l-3 2-3-2z"/>
        </g>
      ) : image === "cap" ? (
        <g>
          <path fill="#202f50" d="M8 26Q10 9 24 10Q39 9 40 28Q42 39 20 34Q-1 37 8 26Z"/>
          <path fill="#3d537d" d="M8 26Q11 7 26 11Q19 15 19 29L6 32Q1 30 8 26Z"/>
          <path fill="#60779b" d="M8 26Q21 27 27 31L11 34Q-5 33 8 26Z"/>
          <path fill="white" d="M14 21l3-5 1 6Z"/>
        </g>
      ) : (
        <g>
          <path fill={chocolate ? "#652f23" : "#e8ac50"} d="M7 19h34v13c0 9-34 9-34 0Z"/>
          <path fill={chocolate ? "#c17b54" : "#fff5d9"} d="M7 25c2 7 32 7 34 0v4c-2 7-32 7-34 0Z"/>
          <path fill={chocolate ? "#442018" : "#ffdfab"} d="M7 18h34v6q-3 6-5 0-3-2-4 3-2 4-4-1-1-3-4 0-3 7-5 0-1-4-4 0-2 3-3-1-1-4-3-1-3 1-2-6"/>
          <ellipse cx="24" cy="18" rx="17" ry="7" fill={chocolate ? "#915036" : "#fffaf1"}/>
          <path fill={chocolate ? "#592715" : "#ffdf9b"} d="M12 18q1-4 4-6l4 6q6-1 8-6 6 0 7 6-11 6-23 0"/>
          <path d="M22 14q-2-5 3-8" fill="none" stroke="#396446" strokeWidth="1.5"/>
          <circle cx="22" cy="14" r="4.2" fill="#cc3531"/>
          <circle cx="21" cy="13" r="1" fill="#ffb8a5"/>
        </g>
      )}
    </svg>
  );
}
