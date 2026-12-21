const drawings: Record<number, string> = {};
export function art(f: number) {
  if (drawings[f]) return drawings[f];
  let g = "",
    baseColor = [
      "#f5bb49",
      "#683a29",
      "#ba5425",
      "#8a2036",
      "#edefd9",
      "#fff8ea",
      "#f4bb2f",
      "#f8ecd7",
      "#e9bb76",
      "#cf9762",
    ][f];
  let c = ["#ffd272", "#e9962d", "#ffdf8e", "#b76522", "#e57830"];
  if (f === 1) c = ["#a96e49", "#b48051", "#573326", "#daab78", "#4a2a1f"];
  if (f === 3) c = ["#fa7f78", "#c62248", "#9e153a", "#f1535b", "#d83449"];
  if (f === 6) c = ["#facc36", "#ffdc67", "#ffa700", "#ffd144", "#ffed7d"];
  if (f === 7 || f === 5)
    c = ["#efe6d8", "#fffcf0", "#fffefc", "#f5ecdb", "#f7f1e8"];
  if (f === 8 || f === 9)
    c = ["#b76f3b", "#f5d186", "#bd7d45", "#8b431d", "#eebd72"];
  for (let i = 1; i < 186; i++) {
    let a = i * 2.4,
      r = Math.sqrt(i) * 5.95,
      x = 100 + r * Math.cos(a),
      y = 100 + r * Math.sin(a);
    g +=
      '<ellipse transform="translate(' +
      x.toFixed(1) +
      " " +
      y.toFixed(1) +
      ") rotate(" +
      ((i * 37) % 180) +
      ')" rx="' +
      (f === 8 ? 3 : f === 9 ? 10 : 6) +
      '" ry="' +
      ([1, 7, 8].includes(f) ? 2.5 : 4.8) +
      '" fill="' +
      c[i % 5] +
      '"/>';
  }
  if (f === 2)
    for (let i = 0; i < 13; i++) {
      let a = i * 2.4,
        r = Math.sqrt(i) * 18;
      g +=
        '<g transform="translate(' +
        (100 + r * Math.cos(a)) +
        " " +
        (100 + r * Math.sin(a)) +
        ") rotate(" +
        i * 37 +
        ')"><rect x="-16" y="-16" width="32" height="32" rx="6" fill="#d98b34"/><rect x="-14" y="-15" width="28" height="24" rx="4" fill="#ffdc8e"/><path d="M-9 -9H5M-5 -3H8" stroke="#dd842d" stroke-width="3"/></g>';
    }
  if ([0, 2, 5, 7].includes(f))
    g +=
      '<g fill="#2c753b" stroke="#296231" stroke-width="2"><path d="M100 96Q62 101 60 66Q92 65 100 96M102 95Q94 50 136 54Q136 88 102 95M105 98Q142 80 149 110Q115 127 105 98"/></g><path d="M88 117L101 95L127 63M101 95L69 73M101 95L139 106" fill="none" stroke="#b5db83" stroke-width="2"/>';
  if (f === 0)
    g +=
      '<path d="M50 114Q96 151 149 115Q110 178 50 114" fill="#a4271c"/><path d="M148 116l10-10" stroke="#4c531f" stroke-width="4"/>';
  if (f === 1)
    for (let i = 0; i < 5; i++) {
      g +=
        '<g transform="translate(' +
        (53 + i * 21) +
        " " +
        (78 - 28 * Math.sin(0.78 * i)) +
        ')"><circle r="20" fill="#ffe895" stroke="#fff2c4" stroke-width="4"/><path d="M0 -10L2 -2L10 5L0 3L-9 6L-2 -2Z" fill="#c18d4c"/></g><circle cx="' +
        (78 + i * 13) +
        '" cy="' +
        (133 + 11 * Math.cos(3 * i)) +
        '" r="12" fill="#364361" stroke="#75809b" stroke-width="2"/>';
    }
  if (f === 4)
    g =
      '<g transform="rotate(-25 100 100)">' +
      [62, 138]
        .map(
          (x) =>
            '<ellipse cx="' +
            x +
            '" cy="100" rx="38" ry="55" fill="#fffdfa"/><circle cx="' +
            x +
            '" cy="109" r="28" fill="#f6a61c" stroke="#ffda58" stroke-width="4"/>',
        )
        .join("") +
      "</g>";
  return (drawings[f] =
    '<svg class="dish" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="#d2cbb6"/><circle cx="100" cy="98" r="97" fill="#fffaee"/><circle cx="100" cy="100" r="87" fill="' +
    baseColor +
    '" stroke="#d9c6a8" stroke-width="2"/>' +
    g +
    "</svg>");
}
