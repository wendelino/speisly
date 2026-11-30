import { describe, expect, test } from "bun:test";
import {
  formatDay,
  formatDecimal,
  formatEuro,
  formatRelativeDay,
} from "./format";

describe("formatRelativeDay", () => {
  const today = "2026-10-06"; // Dienstag

  test("relative labels around today", () => {
    expect(formatRelativeDay("2026-10-04", today, "de")).toBe("Vorgestern");
    expect(formatRelativeDay("2026-10-05", today, "de")).toBe("Gestern");
    expect(formatRelativeDay("2026-10-06", today, "de")).toBe("Heute");
    expect(formatRelativeDay("2026-10-07", today, "de")).toBe("Morgen");
    expect(formatRelativeDay("2026-10-08", today, "de")).toBe("Übermorgen");
  });

  test("weekday within the last week, weekday and date otherwise", () => {
    expect(formatRelativeDay("2026-10-01", today, "de")).toBe("Donnerstag");
    expect(formatRelativeDay("2026-09-30", today, "de")).toBe("Mittwoch");
    expect(formatRelativeDay("2026-09-29", today, "de")).toBe(
      "Dienstag, 29.09.26"
    );
    expect(formatRelativeDay("2026-10-10", today, "de")).toBe(
      "Samstag, 10.10.26"
    );
  });

  test("other languages", () => {
    expect(formatRelativeDay("2026-10-07", today, "en")).toBe("Tomorrow");
    expect(formatRelativeDay("2026-10-05", today, "en")).toBe("Yesterday");
    // Englisch hat kein Wort für übermorgen: Wochentag
    expect(formatRelativeDay("2026-10-08", today, "en")).toBe("Thursday");
  });
});

describe("formatDay", () => {
  test("named formats", () => {
    expect(formatDay("2026-10-07", "long", "de")).toBe(
      "Mittwoch, 7. Oktober 2026"
    );
    expect(formatDay("2026-10-07", "weekdayShort", "de")).toBe("Mi");
    expect(formatDay("2026-10-07", "long", "en")).toBe(
      "Wednesday, 7 October 2026"
    );
  });
});

describe("number formats", () => {
  test("decimal comma", () => {
    expect(formatDecimal(4.25, "de")).toBe("4,3");
    expect(formatDecimal(3, "de")).toBe("3,0");
    expect(formatDecimal(4.25, "en")).toBe("4.3");
  });

  test("euro from cents", () => {
    expect(formatEuro(526, "de")).toBe("5,26");
    expect(formatEuro(90, "de")).toBe("0,90");
    expect(formatEuro(526, "ar")).toBe("5.26");
  });
});

describe("formatDay German short weekday", () => {
  test("comma after abbreviated weekday (Bun and Node alike)", () => {
    expect(formatDay("2026-10-07", "medium", "de")).toBe("Mi., 7. Okt. 2026");
  });
});

describe("formatDay dayOfMonth", () => {
  test("number only in every language", () => {
    expect(formatDay("2026-10-07", "dayOfMonth", "de")).toBe("07");
    expect(formatDay("2026-10-07", "dayOfMonth", "zh")).toBe("07");
  });
});
