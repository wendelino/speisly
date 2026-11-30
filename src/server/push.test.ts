import { describe, expect, test } from "bun:test";
import { buildNotifications } from "./push";
import { isPushEndpoint } from "./web-push";

const servings = [
  {
    dishKey: "lasagne",
    mealName: "Lasagne",
    mensaId: "wb",
    mensaName: "Weinberg",
  },
  {
    dishKey: "lasagne",
    mealName: "Lasagne",
    mensaId: "hs",
    mensaName: "Harzmensa",
  },
  {
    dishKey: "curry",
    mealName: "Curry",
    mensaId: "hs",
    mensaName: "Harzmensa",
  },
  { dishKey: "suppe", mealName: "Suppe", mensaId: "wb", mensaName: "Weinberg" },
];

describe("buildNotifications", () => {
  test("one notification per subscriber, listing mensen of the first match", () => {
    const [n] = buildNotifications(
      [{ id: "a", favorites: ["lasagne"], mensaIds: [], locale: "de" }],
      servings,
      "2026-11-14",
      { tomorrow: true }
    );
    expect(n).toEqual({
      subscriptionId: "a",
      title: "Morgen gibt’s deinen Favoriten",
      body: "„Lasagne“ (Weinberg, Harzmensa)",
      url: "/day/2026-11-14",
    });
  });

  test("respects the mensa selection and summarizes further matches", () => {
    const result = buildNotifications(
      [
        {
          id: "a",
          favorites: ["lasagne", "curry", "suppe"],
          mensaIds: ["hs"],
          locale: "de",
        },
        {
          id: "b",
          favorites: ["lasagne", "curry", "suppe"],
          mensaIds: [],
          locale: "de",
        },
      ],
      servings,
      "2026-11-14",
      { tomorrow: true }
    );
    expect(result[0].title).toBe("Morgen gibt’s 2 deiner Favoriten");
    expect(result[0].body).toBe("„Lasagne“ (Harzmensa) und „Curry“");
    expect(result[1].body).toBe(
      "„Lasagne“ (Weinberg, Harzmensa) und 2 weitere Favoriten"
    );
  });

  test("matches by dish key: the same soup under two meal IDs counts once", () => {
    const [n] = buildNotifications(
      [{ id: "a", favorites: ["tomatensuppe"], mensaIds: [], locale: "de" }],
      [
        {
          dishKey: "tomatensuppe",
          mealName: "Tagessuppe",
          mensaId: "wb",
          mensaName: "Weinberg",
        },
        {
          dishKey: "tomatensuppe",
          mealName: "Tagessuppe",
          mensaId: "hs",
          mensaName: "Harzmensa",
        },
        {
          dishKey: "kuerbissuppe",
          mealName: "Tagessuppe",
          mensaId: "tg",
          mensaName: "Tulpe",
        },
      ],
      "2026-11-14",
      { tomorrow: true }
    );
    expect(n.title).toBe("Morgen gibt’s deinen Favoriten");
    expect(n.body).toBe("„Tagessuppe“ (Weinberg, Harzmensa)");
  });

  test("other days name the weekday", () => {
    const [n] = buildNotifications(
      [
        {
          id: "a",
          favorites: ["lasagne", "curry"],
          mensaIds: [],
          locale: "de",
        },
      ],
      servings,
      "2026-11-13",
      { tomorrow: false }
    );
    expect(n.title).toBe("Am Freitag gibt’s 2 deiner Favoriten");
  });

  test("writes in the subscriber's language with a localized link", () => {
    const [de, en, unknown] = buildNotifications(
      [
        { id: "a", favorites: ["lasagne"], mensaIds: [], locale: "de" },
        { id: "b", favorites: ["lasagne"], mensaIds: [], locale: "en" },
        { id: "c", favorites: ["lasagne"], mensaIds: [], locale: "xx" },
      ],
      servings,
      "2026-11-14",
      { tomorrow: true }
    );
    expect(de.url).toBe("/day/2026-11-14");
    expect(en.url).toBe("/en/day/2026-11-14");
    expect(unknown.url).toBe("/day/2026-11-14");
    expect(unknown.title).toBe("Morgen gibt’s deinen Favoriten");
  });

  test("uses the translated dish name of the subscriber's language", () => {
    const [en, fr] = buildNotifications(
      [
        { id: "a", favorites: ["curry"], mensaIds: [], locale: "en" },
        { id: "b", favorites: ["curry"], mensaIds: [], locale: "fr" },
      ],
      servings.map((serving) =>
        serving.dishKey === "curry"
          ? { ...serving, names: new Map([["en", "Chicken curry"]]) }
          : serving
      ),
      "2026-11-14",
      { tomorrow: true }
    );
    expect(en.body).toContain("Chicken curry");
    // ohne Übersetzung der deutsche Name
    expect(fr.body).toContain("Curry");
  });

  test("skips subscribers without matches", () => {
    expect(
      buildNotifications(
        [
          { id: "a", favorites: ["schnitzel"], mensaIds: [], locale: "de" },
          { id: "b", favorites: ["suppe"], mensaIds: ["hs"], locale: "de" },
        ],
        servings,
        "2026-11-14",
        { tomorrow: true }
      )
    ).toEqual([]);
  });
});

describe("isPushEndpoint", () => {
  test("accepts the browsers' push services", () => {
    for (const url of [
      "https://fcm.googleapis.com/fcm/send/abc",
      "https://updates.push.services.mozilla.com/wpush/v2/abc",
      "https://web.push.apple.com/QAbc",
      "https://wns2-par02p.notify.windows.com/w/?token=abc",
    ]) {
      expect(isPushEndpoint(url)).toBe(true);
    }
  });

  test("rejects everything else (no SSRF via subscriptions)", () => {
    for (const url of [
      "http://fcm.googleapis.com/fcm/send/abc",
      "https://10.0.0.5/hook",
      "https://localhost/hook",
      "https://fcm.googleapis.com:8443/x",
      "https://evilgoogleapis.com/x",
      "https://googleapis.com.evil.example/x",
      "https://user:pw@fcm.googleapis.com/x",
      "not a url",
    ]) {
      expect(isPushEndpoint(url)).toBe(false);
    }
  });
});
