export const HELP_STEPS = [
  "open your jam on itch.io",
  'click the "submissions" tab',
  "click your game in the list",
  "copy the url from browser. it looks like https://itch.io/jam/<game jam name>/rate/<game id> (ends in /rate/ and a number)",
];
const fail = (code, message) => ({
  ok: false,
  code,
  message,
  steps: HELP_STEPS,
});

export function parseLink(input) {
  let s = String(input ?? "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/^<|>$/g, "");
  if (!s) return fail("empty", "paste your game's rating link first");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
  let u;
  try {
    u = new URL(s);
  } catch {
    return fail("invalid", "that doesn't look like a link.");
  }
  if (!/^https?:$/.test(u.protocol))
    return fail("invalid", "only web link (https://) work here.");

  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (host.endsWith(".itch.io"))
    return fail(
      "gamepage",
      "that is a game's own page not its page inside the jam you should submit submission page",
    );
  if (host !== "itch.io")
    return fail("notitch", "that link is not from itch.io");

  const p = u.pathname.split("/").filter(Boolean);
  if (p[0] !== "jam" || !p[1]) {
    return fail("notjam", "that is an itch.io link, but not a game jam link.");
  }
  const slug = p[1].toLowerCase();
  if (!/^[a-z0-9-]+$/.test(slug))
    return fail("invalid", "the jam name in that link looks wrong.");

  if (p[2] === "rate" && /^\d+$/.test(p[3] || "")) {
    return {
      ok: true,
      slug,
      id: p[3],
      clean: `https://itch.io/jam/${slug}/rate/${p[3]}`,
    };
  }
  if (p[2] === "rate")
    return fail(
      "noid",
      "the link ends in /rate but it is missing your game number",
    );
  return fail(
    "jampage",
    "that is the jam's mainn page we need youor own game inside the jam",
  );
}
