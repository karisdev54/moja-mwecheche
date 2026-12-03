// Escapes the characters that mean something inside a database LIKE search
export const likeEscape = (s: string) => s.slice(0, 60).replace(/[\\%_]/g, (c) => `\\${c}`);

// Spreadsheet programs treat a cell that starts with = + - @ as a formula, which can run commands
export const csvSafe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
export const csvCell = (v: string) => `"${csvSafe(v).replace(/"/g, '""')}"`;