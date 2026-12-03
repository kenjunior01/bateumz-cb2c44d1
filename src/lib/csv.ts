/** Serialize one CSV cell without allowing spreadsheet formulas to execute. */
export const csvCell = (value: unknown): string => {
  let text = String(value ?? "");
  if (
    typeof value === "string" &&
    /^(?:[=+\-@\t\r\n]|[\s\uFEFF]+[=+\-@])/.test(text)
  ) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
};
