import { describe, expect, test } from "bun:test";
import {
  berlinClock,
  groupHours,
  rangeOn,
  stateAt,
  weekdayOf,
} from "./mensa-hours";
import { MENSA_INFO } from "./mensa-info";

const at = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
const RANGE = { from: "11:15", to: "14:00" } as const;

describe("stateAt", () => {
  test("vor, während und nach der Öffnungszeit", () => {
    expect(stateAt(RANGE, at("10:00"))).toBe("before");
    expect(stateAt(RANGE, at("11:15"))).toBe("open");
    expect(stateAt(RANGE, at("13:14"))).toBe("open");
    expect(stateAt(RANGE, at("14:00"))).toBe("after");
  });

  test("schließt bald ab 45 Minuten vor Schluss", () => {
    expect(stateAt(RANGE, at("13:15"))).toBe("soon");
    expect(stateAt(RANGE, at("13:59"))).toBe("soon");
  });

  test("ohne Öffnungszeit geschlossen", () => {
    expect(stateAt(undefined, at("12:00"))).toBe("closed");
  });

  test("bleibt in sich geschlossen (wird per toString eingebettet)", () => {
    const copy = new Function(
      `return (${stateAt.toString()})`
    )() as typeof stateAt;
    expect(copy(RANGE, at("13:30"))).toBe("soon");
  });
});

describe("weekdayOf / rangeOn", () => {
  test("ISO-Wochentag", () => {
    expect(weekdayOf("2026-11-30")).toBe(1);
    expect(weekdayOf("2026-12-04")).toBe(5);
    expect(weekdayOf("2026-12-06")).toBe(7);
  });

  test("Freitag hat in der Neuwerk andere Zeiten", () => {
    const hours = MENSA_INFO["mensa-neuwerk"].hours;
    expect(rangeOn(hours, 4)).toEqual({ from: "10:00", to: "14:00" });
    expect(rangeOn(hours, 5)).toEqual({ from: "10:00", to: "13:30" });
    expect(rangeOn(hours, 6)).toBeUndefined();
  });
});

describe("groupHours", () => {
  test("fasst gleiche Tage zusammen", () => {
    const groups = groupHours(MENSA_INFO["mensa-neuwerk"].hours);
    expect(groups.map((g) => [g.first, g.last, g.range?.to])).toEqual([
      [1, 4, "14:00"],
      [5, 5, "13:30"],
      [6, 7, undefined],
    ]);
  });
});

describe("berlinClock", () => {
  test("Winterzeit (UTC+1)", () => {
    expect(berlinClock(new Date("2026-12-01T10:30:00Z"))).toEqual({
      day: "2026-12-01",
      minutes: at("11:30"),
    });
  });

  test("Sommerzeit (UTC+2), kurz vor Mitternacht", () => {
    expect(berlinClock(new Date("2026-07-01T21:59:00Z"))).toEqual({
      day: "2026-07-01",
      minutes: at("23:59"),
    });
  });
});
