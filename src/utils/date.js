export const toJakartaTime = (date = new Date()) => {
  return new Date(date.toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
};

export const startOfDay = (date = new Date()) => {
  const d = toJakartaTime(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const endOfDay = (date = new Date()) => {
  const d = toJakartaTime(date);
  d.setHours(23, 59, 59, 999);
  return d;
};
