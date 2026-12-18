import { formatRuntime, formatYear, formatRating, formatNumber, getStatusColor, getStatusLabel, truncate, cn } from "./utils";

describe("formatRuntime", () => {
  test("formats minutes only", () => {
    expect(formatRuntime(90)).toBe("90m");
    expect(formatRuntime(120)).toBe("120m");
  });

  test("formats hours and minutes", () => {
    expect(formatRuntime(150)).toBe("2h 30m");
    expect(formatRuntime(180)).toBe("3h 0m");
  });

  test("handles undefined", () => {
    expect(formatRuntime(undefined)).toBe("—");
    expect(formatRuntime(null as any)).toBe("—");
  });
});

describe("formatYear", () => {
  test("extracts year from date string", () => {
    expect(formatYear("2023-05-15")).toBe("2023");
    expect(formatYear("1999-12-31")).toBe("1999");
  });

  test("handles undefined", () => {
    expect(formatYear(undefined)).toBe("—");
  });
});

describe("formatRating", () => {
  test("formats rating to one decimal", () => {
    expect(formatRating(8.5)).toBe("8.5");
    expect(formatRating(7)).toBe("7.0");
    expect(formatRating(9.999)).toBe("10.0");
  });

  test("handles undefined", () => {
    expect(formatRating(undefined)).toBe("—");
  });
});

describe("formatNumber", () => {
  test("formats large numbers", () => {
    expect(formatNumber(1_500_000)).toBe("1.5M");
    expect(formatNumber(2_500)).toBe("2.5K");
    expect(formatNumber(500)).toBe("500");
  });

  test("handles undefined", () => {
    expect(formatNumber(undefined)).toBe("—");
  });
});

describe("getStatusColor", () => {
  test("returns correct color classes", () => {
    expect(getStatusColor("LIKED")).toContain("emerald-400");
    expect(getStatusColor("WATCHED")).toContain("blue-400");
    expect(getStatusColor("DISLIKED")).toContain("red-400");
    expect(getStatusColor("SKIPPED")).toContain("amber-400");
    expect(getStatusColor("WATCHLIST")).toContain("violet-400");
    expect(getStatusColor("UNKNOWN")).toContain("cinematic-400");
  });
});

describe("getStatusLabel", () => {
  test("returns correct labels", () => {
    expect(getStatusLabel("LIKED")).toBe("Loved");
    expect(getStatusLabel("WATCHED")).toBe("Watched");
    expect(getStatusLabel("DISLIKED")).toBe("Disliked");
    expect(getStatusLabel("SKIPPED")).toBe("Skipped");
    expect(getStatusLabel("WATCHLIST")).toBe("Watchlist");
  });
});

describe("truncate", () => {
  test("truncates long strings", () => {
    expect(truncate("Hello world", 8)).toBe("Hello w…");
    expect(truncate("Short", 10)).toBe("Short");
  });

  test("handles empty string", () => {
    expect(truncate("", 5)).toBe("");
  });
});

describe("cn", () => {
  test("merges class names", () => {
    expect(cn("base", "added")).toBe("base added");
    expect(cn("base", false && "conditional")).toBe("base");
  });

  test("handles tailwind conflicts", () => {
    expect(cn("p-2 p-4")).toBe("p-4");
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });
});