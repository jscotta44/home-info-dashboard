export function msUntilNextSecond() {
  const now = new Date();
  return 1000 - now.getMilliseconds();
}

export function msUntilNextMinute() {
  const now = new Date();
  return (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
}

export function parseTimeStringToMinutes(value) {
  if (typeof value !== "string") {
    return null;
  }

  const parts = value.split(":");
  if (parts.length !== 2) {
    return null;
  }

  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);

  if (isNaN(hours) || isNaN(minutes)) {
    return null;
  }

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  return hours * 60 + minutes;
}

export function isInTimeWindow(now, startMinutes, endMinutes) {
  if (startMinutes === null || endMinutes === null) {
    return false;
  }

  const current = now.getHours() * 60 + now.getMinutes();

  if (startMinutes === endMinutes) {
    return true;
  }

  if (startMinutes < endMinutes) {
    return current >= startMinutes && current < endMinutes;
  }

  return current >= startMinutes || current < endMinutes;
}
