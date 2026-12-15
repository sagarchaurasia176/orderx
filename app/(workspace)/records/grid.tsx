import type { ReactNode } from "react";

export function Grid({ label, columns, children, reset }: {
  label: string; columns: string[]; children: ReactNode; reset?: string;
}) {
  return <>
    <p className="record-hint">Scroll sideways for more columns →</p>
    <div key={reset} className="record-scroll" role="region" tabIndex={0} aria-label={label + " scroll area"}>
    <table aria-label={label} className="records-table">
      <thead><tr>{columns.map(column =>
        <th scope="col" key={column} className={["Unit price","Collected","Outstanding","Sales","Total","Orders","Cancelled receipts"].includes(column) ? "numeric" : undefined}>
          {column}
        </th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
    </div>
  </>;
}
