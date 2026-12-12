import { holdTimeLeft, holdUntil, reserveErrorMessage } from "./reserving";

jest.mock("./supabase", () => ({ supabase: {} }));

describe("reserve errors", () => {
  it("explains a race for the bags and asks for a stock refresh", () => {
    const error = reserveErrorMessage({ code: "HT001", message: "Only 4 bags left" });
    expect(error.message).toBe(
      "Someone has just reserved some of these bags. Only 4 are left now.",
    );
    expect(error.stockChanged).toBe(true);

    expect(reserveErrorMessage({ code: "HT001", message: "Only 1 bags left" }).message).toBe(
      "Someone has just reserved some of these bags. Only 1 is left now.",
    );
    expect(reserveErrorMessage({ code: "HT001", message: "Only 0 bags left" }).message).toBe(
      "Someone has just reserved the last bags of this lot.",
    );
  });

  it("passes on the minimum order and other known problems", () => {
    expect(
      reserveErrorMessage({
        code: "HT009",
        message: "The smallest reservation for this lot is 5 bags",
      }).message,
    ).toBe("The smallest reservation for this lot is 5 bags.");
    expect(reserveErrorMessage({ code: "HT002" }).message).toBe("This lot is no longer on offer.");
  });

  it("falls back to a connection message", () => {
    const error = reserveErrorMessage({ message: "fetch failed" });
    expect(error.message).toMatch(/connection/);
    expect(error.stockChanged).toBe(false);
  });
});

describe("hold times", () => {
  const now = Date.parse("2026-12-12T01:00:00Z");

  it("counts down hours and minutes, then stops", () => {
    expect(holdTimeLeft("2026-12-14T01:00:00Z", now)).toBe("48 h 0 m left");
    expect(holdTimeLeft("2026-12-12T01:12:30Z", now)).toBe("12 m left");
    expect(holdTimeLeft("2026-12-12T00:59:00Z", now)).toBeNull();
  });

  it("shows the end time with day, date and time", () => {
    expect(holdUntil("2026-12-14T04:30:00Z")).toBe("Mon 14 Dec, 3:00 pm");
  });
});
