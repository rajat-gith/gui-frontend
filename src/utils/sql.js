/** Remove comments and string literals so keyword checks don't see their contents. */
export const stripSqlNoise = (sql) =>
  sql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(--|#)[^\n]*/g, " ")
    .replace(/'(?:[^'\\]|\\.|'')*'/g, "''")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/`[^`]*`/g, "``");

/**
 * Returns a short reason if the SQL looks destructive, otherwise null.
 * Used to ask for confirmation before running it.
 */
export const getDestructiveReason = (sql) => {
  const statements = stripSqlNoise(sql)
    .split(";")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  for (const stmt of statements) {
    if (/^(drop|truncate)\b/.test(stmt)) return `${stmt.split(/\s+/)[0].toUpperCase()} permanently removes data`;
    if (/^alter\b/.test(stmt)) return "ALTER changes the table structure";
    if (/^delete\b/.test(stmt) && !/\bwhere\b/.test(stmt)) return "DELETE without WHERE removes every row";
    if (/^update\b/.test(stmt) && !/\bwhere\b/.test(stmt)) return "UPDATE without WHERE changes every row";
  }
  return null;
};

export const quoteIdent = (dbType, name) =>
  dbType === "postgresql"
    ? `"${String(name).replace(/"/g, '""')}"`
    : `\`${String(name).replace(/`/g, "``")}\``;

const csvCell = (value) => {
  if (value === null || value === undefined) return "";
  const text = typeof value === "object" ? JSON.stringify(value) : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (columns, rows) =>
  [columns, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");

export const downloadFile = (filename, content, type = "text/csv;charset=utf-8") => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

/** True if a JWT is missing, malformed or past its `exp`. */
export const isTokenExpired = (token) => {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};
