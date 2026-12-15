/** Date input value in the selected place, even when the device is in another zone. */
export function localDate(timeZone: string, instant: number | string = Date.now()): string {
  if (instant === '') return '';
  const date = new Date(instant);
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en', {
      year: 'numeric', month: '2-digit', day: '2-digit', timeZone,
    });
  } catch {
    // The optional location form may still contain a partially typed zone.
    return date.toISOString().slice(0, 10);
  }
  const parts = formatter.formatToParts(date);
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? '';
  return [part('year').padStart(4, '0'), part('month'), part('day')].join('-');
}

export function weekFrom(date: string): string {
  const day = new Date(date + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() + 7);
  return day.toISOString().slice(0, 10);
}
