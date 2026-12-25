import { expect, test } from "bun:test";
import { formAction } from "./admin-form";

test("keeps filter and search, replaces an old action", () => {
  const action = "?_action=admin.setFeedbackDone";
  const at = (search: string) =>
    formAction(new URL(`https://speisly.de/admin/feedback${search}`), action);
  expect(at("")).toBe(action);
  expect(at("?status=all")).toBe("?status=all&_action=admin.setFeedbackDone");
  expect(at("?status=all&_action=admin.x")).toBe(
    "?status=all&_action=admin.setFeedbackDone"
  );
});
