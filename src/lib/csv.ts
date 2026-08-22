export function csvCell(value: unknown): string {
  let text = value == null ? '' : String(value);
  // جلوگیری از Formula Injection هنگام باز شدن خروجی در Excel/Sheets.
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
