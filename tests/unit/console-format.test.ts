import { expect, it } from "vitest";
import { slotMinutes } from "@/lib/console-format";

it("sorts repair slots by time of day", () => {
  const slots = ["2:30pm", "10:00am", "12:15pm", "1:00pm", "11:30am"];
  expect([...slots].sort((a, b) => slotMinutes(a) - slotMinutes(b))).toEqual(["10:00am", "11:30am", "12:15pm", "1:00pm", "2:30pm"]);
});
