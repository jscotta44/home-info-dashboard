const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

export function pad2(value) {
  return value < 10 ? "0" + value : String(value);
}

export function formatTime(date, options) {
  const mode = options && options.mode === "24h" ? "24h" : "12h";
  const showSeconds = Boolean(options && options.showSeconds);

  let hours = date.getHours();
  let suffix = "";

  if (mode === "12h") {
    suffix = hours >= 12 ? " PM" : " AM";
    hours = hours % 12;
    if (hours === 0) {
      hours = 12;
    }
  }

  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  const base = String(hours) + ":" + minutes;

  if (showSeconds) {
    return base + ":" + seconds + suffix;
  }

  return base + suffix;
}

export function formatDate(date, style) {
  const dayName = DAY_NAMES[date.getDay()];
  const monthName = MONTH_NAMES[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();

  if (style === "compact") {
    return dayName.slice(0, 3) + ", " + (date.getMonth() + 1) + "/" + day + "/" + year;
  }

  if (style === "numeric") {
    return pad2(date.getMonth() + 1) + "/" + pad2(day) + "/" + year;
  }

  return dayName + ", " + monthName + " " + day + ", " + year;
}

export function formatTemperature(value, units) {
  if (typeof value !== "number" || isNaN(value)) {
    return "--";
  }

  if (units === "metric") {
    return Math.round(value) + " C";
  }

  return Math.round(value) + " F";
}
