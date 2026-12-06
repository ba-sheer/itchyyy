export const n = (v, d = 0) =>
  Number(v).toLocaleString(undefined, { maximumFractionDigits: d });

export const ord = (v) => {
  const s = ["th", "st", "nd", "rd"],
    x = v % 100;
  return v + (s[(x - 20) % 10] || s[x] || s[0]);
};
