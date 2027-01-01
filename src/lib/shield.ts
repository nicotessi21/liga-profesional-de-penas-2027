export type ShieldShape = "classic" | "round" | "diamond" | "square" | "oval" | "hexagon" | "triangle" | "pennant";
export type ShieldStyle = "split" | "diagonal" | "solid" | "vertical-stripes" | "horizontal-band" | "horizontal-stripes" | "chevron" | "cross" | "quarters" | "center-band";
export type ShieldSymbol = "flame" | "star" | "grill" | "ball" | "crown" | "trophy" | "laurel" | "lightning" | "skull" | "fist" | "eagle" | "monogram";

export const shieldShapes: ShieldShape[] = ["classic", "round", "diamond", "square", "oval", "hexagon", "triangle", "pennant"];
export const shieldStyles: ShieldStyle[] = ["split", "diagonal", "solid", "vertical-stripes", "horizontal-band", "horizontal-stripes", "chevron", "cross", "quarters", "center-band"];
export const shieldSymbols: ShieldSymbol[] = ["flame", "star", "grill", "ball", "crown", "trophy", "laurel", "lightning", "skull", "fist", "eagle", "monogram"];

export function isShieldShape(value: unknown): value is ShieldShape {
  return typeof value === "string" && shieldShapes.includes(value as ShieldShape);
}
export function isShieldStyle(value: unknown): value is ShieldStyle {
  return typeof value === "string" && shieldStyles.includes(value as ShieldStyle);
}
export function isShieldSymbol(value: unknown): value is ShieldSymbol {
  return typeof value === "string" && shieldSymbols.includes(value as ShieldSymbol);
}

export function makeShieldDataUrl(
  shape: ShieldShape,
  style: ShieldStyle,
  symbol: ShieldSymbol,
  primary: string,
  secondary: string,
  initials: string,
) {
  const safePrimary = /^#[0-9a-fA-F]{6}$/.test(primary) ? primary : "#E63946";
  const safeSecondary = /^#[0-9a-fA-F]{6}$/.test(secondary) ? secondary : "#14213D";
  const shapePaths: Record<ShieldShape, string> = {
    classic: '<path d="M28 16 H228 V166 L128 244 L28 166 Z"/>',
    round: '<circle cx="128" cy="128" r="116"/>',
    diamond: '<polygon points="128,8 248,128 128,248 8,128"/>',
    square: '<rect x="12" y="12" width="232" height="232" rx="10"/>',
    oval: '<ellipse cx="128" cy="128" rx="116" ry="116"/>',
    hexagon: '<polygon points="64,8 192,8 248,128 192,248 64,248 8,128"/>',
    triangle: '<polygon points="128,8 248,244 8,244"/>',
    pennant: '<path d="M20 12 H236 V166 L128 244 L20 166 Z"/>',
  };
  const background: Record<ShieldStyle, string> = {
    solid: `<rect width="256" height="256" fill="${safePrimary}"/>`,
    split: `<rect width="128" height="256" fill="${safePrimary}"/><rect x="128" width="128" height="256" fill="${safeSecondary}"/>`,
    diagonal: `<path d="M0 0 H256 V256 H0 Z" fill="${safePrimary}"/><path d="M256 0 V256 H0 Z" fill="${safeSecondary}"/>`,
    "vertical-stripes": `<rect width="256" height="256" fill="${safePrimary}"/><path d="M64 0 V256 M128 0 V256 M192 0 V256" stroke="${safeSecondary}" stroke-width="32"/>`,
    "horizontal-band": `<rect width="256" height="256" fill="${safePrimary}"/><rect y="91" width="256" height="74" fill="${safeSecondary}"/>`,
    "horizontal-stripes": `<rect width="256" height="256" fill="${safePrimary}"/><path d="M0 64 H256 M0 128 H256 M0 192 H256" stroke="${safeSecondary}" stroke-width="32"/>`,
    "center-band": `<rect width="256" height="256" fill="${safePrimary}"/><rect x="91" width="74" height="256" fill="${safeSecondary}"/>`,
    chevron: `<rect width="256" height="256" fill="${safePrimary}"/><path d="M0 45 L128 160 L256 45 V125 L128 240 L0 125 Z" fill="${safeSecondary}"/>`,
    cross: `<rect width="256" height="256" fill="${safePrimary}"/><rect x="94" width="68" height="256" fill="${safeSecondary}"/><rect y="94" width="256" height="68" fill="${safeSecondary}"/>`,
    quarters: `<rect width="128" height="128" fill="${safePrimary}"/><rect x="128" width="128" height="128" fill="${safeSecondary}"/><rect y="128" width="128" height="128" fill="${safeSecondary}"/><rect x="128" y="128" width="128" height="128" fill="${safePrimary}"/>`,
  };
  const glyphs: Record<Exclude<ShieldSymbol, "monogram">, string> = {
    flame: "♨", star: "★", grill: "♨", ball: "⚽", crown: "♛",
    trophy: "🏆", laurel: "❧", lightning: "⚡", skull: "☠",
    fist: "✊", eagle: "🦅",
  };
  const safeInitials = initials.replace(/[^A-Z0-9]/g, "").slice(0, 3) || "LP";
  const emblem = symbol === "monogram"
    ? `<text x="128" y="150" text-anchor="middle" font-size="70" font-family="Arial,sans-serif" font-weight="900" letter-spacing="2" fill="#FFFFFF" stroke="#111827" stroke-width="2" paint-order="stroke">${safeInitials}</text>`
    : `<text x="128" y="145" text-anchor="middle" font-size="82" font-family="Arial,sans-serif" font-weight="700" fill="#FFFFFF" stroke="#111827" stroke-width="2" paint-order="stroke">${glyphs[symbol]}</text><text x="128" y="198" text-anchor="middle" font-size="26" font-family="Arial,sans-serif" font-weight="900" letter-spacing="2" fill="#FFFFFF" stroke="#111827" stroke-width="1.5" paint-order="stroke">${safeInitials}</text>`;
  const path = shapePaths[shape];
  const outline = ' fill="none" stroke="#FFFFFF" stroke-width="9" stroke-linejoin="round"/> ';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><clipPath id="crest">' + path + '</clipPath></defs><g clip-path="url(#crest)">' + background[style] + '</g><g>' + path.replaceAll("/>", outline.trimStart()) + emblem + '</g></svg>';
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
