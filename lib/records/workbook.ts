import "server-only";
import { PassThrough, Readable } from "node:stream";
import ExcelJS from "exceljs";

export type Column = [title: string, width: number, money?: boolean];
export type Sheet = { name: string; columns: Column[]; rows: AsyncIterable<(string | number)[]> };

function worksheet(book: ExcelJS.stream.xlsx.WorkbookWriter, data: Sheet, part: number) {
  const sheet = book.addWorksheet(data.name + (part === 1 ? "" : " " + part), {
    views: [{ state: "frozen", ySplit: 1, xSplit: 1 }],
  });
  sheet.columns = data.columns.map(([header,width,amount]) => ({
    header, width, style: amount ? { numFmt: "#,##0.00" } : {},
  }));
  const heading = sheet.getRow(1);
  heading.height = 26;
  heading.eachCell(cell => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF006546" } };
    cell.alignment = { vertical: "middle", indent: 1 };
  });
  heading.commit();
  return sheet;
}

async function write(data: Sheet, output: PassThrough) {
  const book = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: output, useStyles: true, useSharedStrings: false });
  let part = 1;
  let sheet = worksheet(book,data,part);
  let count = 1;
  function finish() {
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: count, column: data.columns.length } };
    sheet.commit();
  }
  for await (const values of data.rows) {
    if (output.destroyed) return;
    if (count === 1048576) {
      finish();
      sheet = worksheet(book,data,++part);
      count = 1;
    }
    // Plain strings keep phone numbers and formula-like names literal in Excel.
    const row = sheet.addRow(values);
    if (count % 2 === 0) row.eachCell(cell => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0F8F4" } };
    });
    row.commit();
    count++;
  }
  finish();
  await book.commit();
}

export function download(data: Sheet, date: string) {
  const output = new PassThrough();
  const stream = Readable.toWeb(output) as ReadableStream<Uint8Array>;
  void write(data,output).catch(() => output.destroy(new Error("Excel export failed.")));
  return new Response(stream, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="OrderX-' + data.name + '-' + date + '.xlsx"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
