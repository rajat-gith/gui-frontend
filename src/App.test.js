import { getDestructiveReason, isTokenExpired, quoteIdent, toCsv } from "./utils/sql";
import dbReducer, { healthUpdated, setActiveConnection } from "./store/dbSlice";

describe("getDestructiveReason", () => {
  test.each([
    ["DROP TABLE users", /DROP/],
    ["truncate orders;", /TRUNCATE/],
    ["DELETE FROM users", /without WHERE/],
    ["update users set a = 1", /without WHERE/],
    ["select 1; delete from t", /without WHERE/],
  ])("flags %s", (sql, reason) => {
    expect(getDestructiveReason(sql)).toMatch(reason);
  });

  test.each([
    "SELECT * FROM users",
    "DELETE FROM users WHERE id = 1",
    "UPDATE users SET a = 1 WHERE id = 2",
    "SELECT 'drop table x' AS s",
    "-- drop table x\nSELECT 1",
  ])("allows %s", (sql) => {
    expect(getDestructiveReason(sql)).toBeNull();
  });
});

test("quoteIdent escapes per dialect", () => {
  expect(quoteIdent("mysql", "we`ird")).toBe("`we``ird`");
  expect(quoteIdent("postgresql", 'we"ird')).toBe('"we""ird"');
});

test("toCsv quotes special characters and blanks NULL", () => {
  expect(toCsv(["a", "b"], [[1, 'x,"y"'], [null, "z"]])).toBe('a,b\r\n1,"x,""y"""\r\n,z');
});

test("isTokenExpired", () => {
  const make = (exp) => `h.${btoa(JSON.stringify({ exp }))}.s`;
  expect(isTokenExpired(make(Date.now() / 1000 + 60))).toBe(false);
  expect(isTokenExpired(make(Date.now() / 1000 - 60))).toBe(true);
  expect(isTokenExpired("garbage")).toBe(true);
  expect(isTokenExpired(null)).toBe(true);
});

describe("dbSlice", () => {
  const base = dbReducer(undefined, { type: "@@init" });

  test("switching connection resets the workspace", () => {
    const state = { ...base, activeId: "a", selectedDb: "shop", selectedTable: { database: "shop", table: "t" } };
    const next = dbReducer(state, setActiveConnection("b"));
    expect(next.activeId).toBe("b");
    expect(next.selectedDb).toBeNull();
    expect(next.selectedTable).toBeNull();
  });

  test("health updates are keyed by connection id", () => {
    const next = dbReducer(
      base,
      healthUpdated({ checkedAt: "now", connections: [{ id: "a", status: "connected", latencyMs: 3 }] })
    );
    expect(next.health.a.status).toBe("connected");
    expect(next.healthCheckedAt).toBe("now");
  });
});
