export const HEIGHT_OPTIONS: { cm: number; label: string }[] = (() => {
  const arr: { cm: number; label: string }[] = [];
  // 4'0" (122cm) to 7'0" (213cm)
  for (let totalIn = 48; totalIn <= 84; totalIn++) {
    const ft = Math.floor(totalIn / 12);
    const inch = totalIn % 12;
    const cm = Math.round(totalIn * 2.54);
    arr.push({ cm, label: `${ft}' ${inch}" (${cm} cm)` });
  }
  return arr;
})();
