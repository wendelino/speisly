import type { Messages } from "@/i18n/types";
import calendar from "./calendar";
import common from "./common";
import consent from "./consent";
import errors from "./errors";
import filter from "./filter";
import food from "./food";
import ingredients from "./ingredients";
import install from "./install";
import meal from "./meal";
import mensa from "./mensa";
import pages from "./pages";
import plan from "./plan";
import push from "./push";
import rating from "./rating";
import ui from "./ui";

export default {
  common,
  food,
  ingredients,
  ui,
  plan,
  calendar,
  filter,
  meal,
  mensa,
  rating,
  pages,
  consent,
  install,
  push,
  errors,
} satisfies Messages;
