import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

/* Frosted Folder Lookbook: a translucent plastic document folder lying on the page. It turns
   toward the pointer, a sheen crosses the plastic and the clips catch the light. Hovering
   lifts the prints inside. Opening it pulls the binder clip off, swings the cover round its
   spine until it lands, and slides the prints out into one long row that scrolls sideways
   (any number of prints); closing scrolls back, puts it all away and clips it shut again.
   The stage is transparent and inherits the page font, so it blends into whatever it sits on. */

export type FolderSheet = {
  /** Photo, any shape (centre-cropped to 3:4). When there is a video this is its poster frame. */
  image?: string
  /** Optional clip. Plays muted and looping, only while the folder is open and the print is on screen. Tap it to pause or play. Use MP4 (H.264). */
  video?: string
  /** Where the crop is centred, as CSS object-position. Default "50% 50%". Try "50% 25%" to keep heads in frame. */
  focus?: string
  alt?: string
  /** Small caps label, e.g. "Look 01". */
  code?: string
  title: string
  detail?: string
}

export type FrostedFolderLookbookProps = {
  /** Cover title, set in spaced capitals. */
  title?: string
  subtitle?: string
  /** Third cover line, e.g. a place and a year. */
  line?: string
  /** Small line at the bottom-left of the cover. */
  footer?: string
  /** Liquid chrome wordmark at the bottom-right of the cover. Keep it short. */
  wordmark?: string
  /** The sheets inside; the first four are used. */
  sheets?: FolderSheet[]
  openLabel?: string
  closeLabel?: string
  /** Plastic colour (lavender by default). */
  tint?: string
  /** Sheet paper colour. */
  paper?: string
  /** Text colour used on the cover and the controls. */
  ink?: string
  /** Stage colour. Transparent by default so the folder sits on the page itself. */
  background?: string
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Share of the stage height (0 to 0.3) kept clear at the top, e.g. for a header laid over it. */
  topInset?: number
  /** CSS height of the stage. Defaults to one screen (100svh). */
  height?: string
  className?: string
}

const SITE = "https://kedhar-components.pages.dev/frosted-folder-lookbook/"

const DEFAULT_SHEETS: FolderSheet[] = [
  { image: SITE + "look-1.webp", alt: "Model in an oversized slate shell jacket", code: "Look 01", title: "Shell Jacket", detail: "Slate ripstop" },
  { image: SITE + "look-2.webp", alt: "Model seated in a pale blue knit and wide trousers", code: "Look 02", title: "Ice Knit", detail: "Brushed merino" },
  { image: SITE + "look-3.webp", alt: "Black cargo trousers with straps, mid stride", code: "Look 03", title: "Strap Cargo", detail: "Matte nylon" },
  { image: SITE + "look-4.webp", alt: "Model in a long translucent teal raincoat", code: "Look 04", title: "Rain Coat", detail: "Frosted teal" },
]

// #region geometry
/* Pure layout and motion maths: no DOM. The scene is a flat lay seen from above, so nothing "falls":
   things slide on the table, swing on the spine and settle on springs. step() advances the springs,
   pose() turns their state into positions. */
const ASPECT = 0.75
const SPINE = 0.07
const HINT_H = 40
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/* Blank pages that stay in the folder: centre offset, size (fractions of the folder) and angle. */
const PAPER = [
  { dx: 0.05, dy: -0.04, w: 0.9, h: 0.955, r: -1.6 },
  { dx: 0.062, dy: 0.004, w: 0.94, h: 0.93, r: 1.1 },
  { dx: 0.055, dy: 0.036, w: 0.86, h: 0.96, r: -0.5 },
]
/* The prints on top of them: sideways offset (of the folder width) and angle of each in the stack. */
const STACK = [
  { dx: -0.02, r: -2.2 },
  { dx: 0.025, r: 1.4 },
  { dx: -0.01, r: -0.8 },
  { dx: 0.015, r: 0.6 },
]
const SPREAD_R = [-3, 1.6, -1.4, 2.8]

/* One print: white border, a 3:4 photo (centre-cropped, whatever the original shape) and room for
   a title line plus three lines of caption. Everything scales from the print width. */
function metrics(pw: number) {
  const m = Math.max(6, Math.round(pw * 0.05))
  const c = Math.max(11, Math.min(15, pw * 0.064))
  const photoH = Math.round(((pw - m * 2) * 4) / 3)
  const capH = Math.round(c * 1.25 * 4.3 + m)
  return { m, c, photoH, capH, ph: m * 2 + photoH + capH }
}

function layoutFor(W: number, H: number, n: number, topInset: number) {
  const compact = W < 700
  const g = compact ? 16 : W < 1100 ? 40 : 56
  const vp = compact ? 18 : 28
  const top = Math.round(H * Math.max(0, Math.min(0.3, topInset)))
  // the folder sits midway between the clear space at the top and the controls under it
  const availH = Math.max(160, H - top - vp - HINT_H)
  const cy = top + availH / 2
  const areaH = availH - vp * 2
  // wide stages fit the open spread and the set-aside clip beside it; on phones the opened cover hangs off the left edge
  const fh = Math.max(120, Math.round(compact ? Math.min(areaH / 1.14, (W - g * 2) / 1.1 / ASPECT) : Math.min(areaH / 1.3, H * 0.66, (W / 2 - g) / 1.23 / ASPECT)))
  const fw = Math.round(fh * ASPECT)
  const closed = { x: W / 2 - fw / 2, y: cy - fh / 2 }
  // prints keep one size, in the folder and on the table, and lie in one row that scrolls sideways
  const pw = Math.floor(fw * 0.62)
  const ph = metrics(pw).ph
  const gap = Math.max(12, Math.round(fw * 0.06))
  const step = pw + gap
  // a turned print is wider than its box: keep the turned corners inside the gutter too
  const extra = Math.ceil((ph * Math.sin(((compact ? 1.5 : 3) * Math.PI) / 180)) / 2)
  const x0 = g + pw / 2 + extra
  const cards = []
  for (let i = 0; i < n; i++) {
    cards.push({ x: x0 + i * step, y: cy, r: compact ? SPREAD_R[i % 4] * 0.5 : SPREAD_R[i % 4] })
  }
  const maxScroll = Math.max(0, Math.ceil(x0 + Math.max(0, n - 1) * step + pw / 2 + extra + g - W))
  // binder clip: where its jaw sits on the folder edge, and where it comes to rest on the table once pulled off
  const bcW = fw * (compact ? 0.24 : 0.27)
  const jaw = { x: closed.x + fw - (bcW * 8) / 120, y: closed.y + fh * 0.415 }
  const hintTop = H - vp - HINT_H
  const rest = compact
    ? { x: W / 2 + fw * 0.3, y: closed.y + fh + (hintTop - closed.y - fh) * 0.52, r: -16 }
    : { x: jaw.x + fw * 0.43 + bcW * 0.92, y: closed.y + fh * 0.97, r: 18 }
  const via = compact ? { x: jaw.x + bcW * 0.55, y: jaw.y + (rest.y - jaw.y) * 0.35 } : { x: jaw.x + (rest.x - jaw.x) * 0.85, y: jaw.y }
  return { W, H, compact, g, vp, cy, fw, fh, closed, pw, ph, gap, step, maxScroll, cards, n, bcW, jaw, rest, via }
}

type Layout = ReturnType<typeof layoutFor>
type Motion = { cover: number; vc: number; clip: number; vk: number; prints: number[]; vp: number[] }

function restState(n: number, open: boolean): Motion {
  const v = open ? 1 : 0
  return { cover: v, vc: 0, clip: v, vk: 0, prints: Array.from({ length: n }, () => v), vp: Array.from({ length: n }, () => 0) }
}

/* Advance the springs by ms. Order comes from conditions, not from a clock:
   opening: the clip comes off, then the cover swings and lands, then prints leave from the top of the stack;
   closing: prints go home from the bottom of the stack, then the cover swings shut, then the clip goes back on.
   Returns true once everything is at rest. */
function step(S: Motion, open: boolean, ms: number) {
  const n = S.prints.length
  let left = Math.min(ms, 100) / 1000
  while (left > 1e-6) {
    const dt = Math.min(left, 0.008)
    left -= dt
    // clip: critically damped slide
    const clipTo = open || S.cover > 0.02 ? 1 : 0
    S.vk += ((clipTo - S.clip) * 110 - S.vk * 19) * dt
    S.clip += S.vk * dt
    // cover: swings on the spine toward a point just past the table, so it lands with speed and bounces once or twice
    let home = true
    for (let i = 0; i < n; i++) if (S.prints[i] > 0.06) home = false
    const coverTo = open ? (S.clip > 0.4 || S.cover > 0.001 ? 1.07 : -0.07) : home ? -0.07 : 1.07
    S.vc += ((coverTo - S.cover) * 22 - S.vc * 5.4) * dt
    S.cover += S.vc * dt
    if (S.cover > 1) {
      S.cover = 1
      S.vc = S.vc > 0.3 ? -S.vc * 0.3 : 0
    } else if (S.cover < 0) {
      S.cover = 0
      S.vc = S.vc < -0.3 ? -S.vc * 0.24 : 0
    }
    // prints: each waits for its neighbour to get going, then slides out on a slightly springy pull
    for (let i = 0; i < n; i++) {
      const p = S.prints[i]
      const to = open
        ? (S.cover > 0.56 && (i === n - 1 || S.prints[i + 1] > 0.12)) || p > 0.02
          ? 1
          : 0
        : i === 0 || S.prints[i - 1] < 0.8 || p < 0.98
          ? 0
          : 1
      S.vp[i] += ((to - p) * 90 - S.vp[i] * 15.5) * dt
      S.prints[i] = p + S.vp[i] * dt
    }
  }
  const goal = open ? 1 : 0
  let still = Math.abs(S.clip - goal) < 0.002 && Math.abs(S.vk) < 0.02 && S.cover === goal && S.vc === 0
  for (let i = 0; i < n; i++) if (Math.abs(S.prints[i] - goal) > 0.002 || Math.abs(S.vp[i]) > 0.02) still = false
  if (still) {
    S.clip = goal
    S.vk = 0
    for (let i = 0; i < n; i++) {
      S.prints[i] = goal
      S.vp[i] = 0
    }
  }
  return still
}

/* lift: 0..1, how far a hover has raised the prints inside the closed folder. */
function pose(L: Layout, S: Motion, lift: number) {
  const angle = clamp01(S.cover) * 180
  const cos = Math.cos((angle * Math.PI) / 180)
  // the camera keeps the whole folder centred as the cover unfolds to the left; on phones the back cover stays put
  const leftEdge = L.compact ? 0 : Math.min(0, SPINE * L.fw + (1 - SPINE) * L.fw * cos)
  const bx = L.W / 2 - (leftEdge + L.fw) / 2
  const by = L.closed.y
  const prints = []
  for (let i = 0; i < L.n; i++) {
    const k = STACK[i % 4]
    // however many prints there are, the stack inside the folder keeps the same total depth
    const j = L.n > 1 ? (i * 3) / (L.n - 1) : 0
    const p = S.prints[i]
    const pc = clamp01(p)
    const hx = bx + L.fw * (0.535 + k.dx)
    const hy = by + L.fh * (0.04 + j * 0.012) + L.ph / 2 - lift * (1 - clamp01(S.cover * 6)) * (0.06 + 0.012 * j) * L.fh
    const c = L.cards[i]
    // a sliding print swings a little against its direction of travel and straightens as it stops
    const swing = Math.max(-5, Math.min(5, S.vp[i] * 1.5)) * (c.x < hx ? 1 : -1)
    prints.push({
      j,
      x: hx + (c.x - hx) * p,
      y: hy + (c.y - hy) * p,
      r: k.r + (c.r - k.r) * p + swing * Math.sin(pc * Math.PI),
      p,
    })
  }
  // clip: along a curve from the jaw position to its resting place, turning as it goes
  const u = Math.max(0, Math.min(1.02, S.clip))
  const jx = (1 - u) * (1 - u) * L.jaw.x + 2 * (1 - u) * u * L.via.x + u * u * L.rest.x
  const jy = (1 - u) * (1 - u) * L.jaw.y + 2 * (1 - u) * u * L.via.y + u * u * L.rest.y
  return {
    bx,
    by,
    angle,
    // the cover is edge-on at 90deg: its printed face and the print order change there, where neither shows
    front: angle < 90,
    // glare as the plastic swings through the light
    flash: Math.sin((angle * Math.PI) / 180) * 0.2,
    clip: { x: jx, y: jy, r: L.rest.r * u },
    prints,
  }
}
// #endregion

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")"

/* All colours come from --ffl-tint (the plastic) and --ffl-ink (the text), so one prop re-themes the lot. */
const CSS =
  ".ffl-root{position:relative;overflow:hidden;width:100%;height:100vh;height:100svh;background:var(--ffl-bg);color:var(--ffl-ink);font-family:inherit;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;isolation:isolate}" +
  ".ffl-root img{max-width:none}" +
  ".ffl-rig{position:absolute;inset:0;perspective:1900px}" +
  ".ffl-shell{position:absolute;left:0;top:0;perspective:2600px;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
  ".ffl-back{position:absolute;inset:0;z-index:1;border-radius:3px 11px 11px 3px;background:linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 74%,#2a1b55),color-mix(in srgb,var(--ffl-tint) 62%,#2a1b55) 40%,color-mix(in srgb,var(--ffl-tint) 56%,#2a1b55) 72%,color-mix(in srgb,var(--ffl-tint) 68%,#2a1b55));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ffl-tint) 60%,#fff),0 34px 60px -30px rgba(52,34,104,.5)}" +
  ".ffl-tab{position:absolute;z-index:1;left:100%;top:52%;width:3.6%;height:25%;margin-left:-1px;border-radius:0 7px 7px 0;background:linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 80%,#2a1b55),color-mix(in srgb,var(--ffl-tint) 60%,#2a1b55));box-shadow:inset -1px 0 0 color-mix(in srgb,var(--ffl-tint) 60%,#fff)}" +
  ".ffl-paper{position:absolute;z-index:1;border-radius:2px;background:linear-gradient(180deg,#fcfaff,#efeaf8);box-shadow:0 0 0 1px rgba(52,34,104,.12),0 6px 16px -8px rgba(52,34,104,.45)}" +
  ".ffl-ruled:after{content:'';position:absolute;inset:9% 11% 12%;background:repeating-linear-gradient(180deg,transparent 0 3.2%,rgba(90,70,160,.12) 3.2% 3.5%)}" +
  ".ffl-sheet{position:absolute;left:0;top:0;z-index:2}" +
  ".ffl-in{position:absolute;inset:0;display:flex;flex-direction:column;padding:var(--ffl-m);background:var(--ffl-paper);border-radius:2px;box-shadow:0 0 0 1px rgba(52,34,104,.14),0 10px 24px -10px rgba(52,34,104,.55);transition:transform .38s cubic-bezier(.2,.8,.2,1),box-shadow .38s}" +
  ".ffl-photo{position:relative;flex:none;height:var(--ffl-photoh);overflow:hidden;background:color-mix(in srgb,var(--ffl-tint) 30%,#fff)}" +
  ".ffl-photo img,.ffl-photo video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;display:block}" +
  ".ffl-cap{flex:1 1 0;min-height:0;overflow:hidden;display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;align-content:start;column-gap:8px;row-gap:3px;align-items:baseline;padding-top:var(--ffl-m);color:var(--ffl-ink);font-size:var(--ffl-c);line-height:1.25}" +
  ".ffl-name{font-weight:700;letter-spacing:.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
  ".ffl-code{font-size:.72em;font-weight:600;letter-spacing:.16em;text-transform:uppercase;opacity:.62;white-space:nowrap}" +
  ".ffl-det{grid-column:1 / -1;font-size:.9em;font-weight:500;line-height:1.2;opacity:.8;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}" +
  ".ffl-sheet.ffl-hov .ffl-in{transform:translateY(-8px);box-shadow:0 0 0 1px rgba(52,34,104,.14),0 26px 44px -14px rgba(52,34,104,.6)}" +
  ".ffl-cover{position:absolute;z-index:3;top:0;bottom:0;right:0;border-radius:2px 11px 11px 2px;" +
  "background:linear-gradient(90deg,color-mix(in srgb,var(--ffl-tint) 44%,transparent),transparent 9%,transparent 93%,color-mix(in srgb,var(--ffl-tint) 40%,transparent))," +
  "linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 96%,rgba(255,255,255,.5)),color-mix(in srgb,var(--ffl-tint) 94%,transparent) 20%,color-mix(in srgb,var(--ffl-tint) 90%,transparent) 54%,color-mix(in srgb,var(--ffl-tint) 94%,transparent) 82%,color-mix(in srgb,var(--ffl-tint) 97%,rgba(255,255,255,.4)));" +
  "-webkit-backdrop-filter:blur(7px) saturate(1.15);backdrop-filter:blur(7px) saturate(1.15);box-shadow:inset 0 0 0 1px rgba(255,255,255,.55),inset 0 0 46px color-mix(in srgb,var(--ffl-tint) 45%,transparent)}" +
  ".ffl-cover:before{content:'';position:absolute;inset:0;border-radius:inherit;background-image:" + "NOISE_URL" + ";opacity:.11;mix-blend-mode:overlay;pointer-events:none}" +
  ".ffl-sheen{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(100deg,transparent 22%,rgba(255,250,255,var(--ffl-fl)) 50%,transparent 78%),radial-gradient(60% 46% at var(--ffl-lx) var(--ffl-ly),rgba(255,250,255,.36),rgba(255,250,255,.08) 46%,transparent 70%)}" +
  ".ffl-face{position:absolute;inset:0}" +
  ".ffl-head{position:absolute;left:13.5%;top:30.5%;display:grid;row-gap:.9em;text-transform:uppercase;font-size:var(--ffl-s);font-weight:600;letter-spacing:.3em;line-height:1;color:var(--ffl-ink)}" +
  ".ffl-title{margin:0 0 .25em;font-size:var(--ffl-t);font-weight:700;letter-spacing:.2em;color:var(--ffl-ink)}" +
  ".ffl-head p{margin:0}" +
  ".ffl-foot{position:absolute;left:13.5%;right:8%;bottom:4.2%;display:flex;align-items:center;justify-content:space-between;gap:6%}" +
  ".ffl-foot p{margin:0;flex:none;text-transform:uppercase;font-size:var(--ffl-s);font-weight:600;letter-spacing:.3em;line-height:1;color:var(--ffl-ink);opacity:.82}" +
  ".ffl-mark{flex:0 1 54%;min-width:0;height:auto;display:block;overflow:visible}" +
  ".ffl-spine{position:absolute;z-index:4;left:0;top:0;bottom:0;border-radius:3px 0 0 3px;pointer-events:none;background:linear-gradient(90deg,rgba(255,252,255,.92),rgba(222,210,248,.62) 30%,rgba(250,246,255,.74) 34%,rgba(188,170,236,.5) 63%,rgba(244,238,255,.6) 67%,rgba(150,130,214,.36));box-shadow:inset 1px 0 0 rgba(255,253,255,.8),-10px 0 26px -12px rgba(200,182,250,.5)}" +
  ".ffl-pclip{position:absolute;left:5.6%;overflow:visible;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(30,16,70,.4))}" +
  ".ffl-bclip{position:absolute;z-index:9;left:0;top:0;overflow:visible;pointer-events:none;filter:drop-shadow(0 6px 8px rgba(30,16,70,.4))}" +
  /* the sideways scroller lies over the open table; only its scroll position is used */
  ".ffl-scroll{position:absolute;left:0;right:0;top:0;z-index:5;overflow-x:hidden;overflow-y:hidden;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none;touch-action:pan-x pan-y;pointer-events:none;outline:none}" +
  ".ffl-scroll::-webkit-scrollbar{display:none}" +
  ".ffl-open .ffl-scroll{overflow-x:auto;pointer-events:auto;cursor:grab}" +
  ".ffl-scroll.ffl-drag{cursor:grabbing;scroll-snap-type:none!important}" +
  ".ffl-snap{position:absolute;top:0;width:1px;height:1px;scroll-snap-align:start}" +
  ".ffl-ctl{position:absolute;left:0;right:0;z-index:6;display:flex;align-items:center;justify-content:center;gap:12px}" +
  ".ffl-hint,.ffl-nav{box-sizing:border-box;display:flex;align-items:center;justify-content:center;height:100%;border:1px solid color-mix(in srgb,var(--ffl-tint) 85%,#3b2a7a);background:color-mix(in srgb,var(--ffl-tint) 38%,transparent);color:var(--ffl-ink);font:inherit;cursor:pointer;border-radius:999px;-webkit-tap-highlight-color:transparent;transition:background .25s,opacity .25s,transform .25s}" +
  ".ffl-hint{gap:.9em;padding:0 20px;font-size:12px;font-weight:700;line-height:1;letter-spacing:.28em;text-transform:uppercase;white-space:nowrap}" +
  ".ffl-nav{width:var(--ffl-nh);padding:0}" +
  ".ffl-hint:hover,.ffl-nav:hover:not(:disabled){background:color-mix(in srgb,var(--ffl-tint) 68%,transparent)}" +
  ".ffl-hint:focus-visible,.ffl-nav:focus-visible,.ffl-scroll:focus-visible{outline:2px solid color-mix(in srgb,var(--ffl-tint) 60%,#3b2a7a);outline-offset:3px}" +
  ".ffl-nav:disabled{opacity:.35;cursor:default}" +
  ".ffl-nav.ffl-off{opacity:0;pointer-events:none}" +
  ".ffl-hint i{display:block;width:6px;height:6px;border-radius:50%;background:color-mix(in srgb,var(--ffl-tint) 40%,#3b2a7a);box-shadow:0 0 10px var(--ffl-tint)}" +
  "@media (prefers-reduced-motion:reduce){.ffl-in,.ffl-hint,.ffl-nav{transition:none}.ffl-sheet.ffl-hov .ffl-in{transform:none}}"

const STYLE = CSS.replace("NOISE_URL", NOISE)

export function FrostedFolderLookbook({
  title = "File 01",
  subtitle = "Capsule wardrobe lookbook",
  line = "Studio archive · 2027",
  footer = "Handle with care",
  wordmark = "Folio",
  sheets = DEFAULT_SHEETS,
  openLabel = "Open file",
  closeLabel = "Close file",
  tint = "#b9a4ef",
  paper = "#fffdfb",
  ink = "#2a1d52",
  background = "transparent",
  defaultOpen = false,
  onOpenChange,
  topInset = 0,
  height,
  className,
}: FrostedFolderLookbookProps) {
  const list = React.useMemo(() => sheets, [sheets])
  const n = list.length
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const [open, setOpen] = React.useState(defaultOpen)
  const [L, setL] = React.useState(null as Layout | null)
  const [edge, setEdge] = React.useState({ start: true, end: false })

  const rootRef = React.useRef(null as HTMLDivElement | null)
  const shellRef = React.useRef(null as HTMLDivElement | null)
  const coverRef = React.useRef(null as HTMLDivElement | null)
  const faceRef = React.useRef(null as HTMLDivElement | null)
  const bclipRef = React.useRef(null as SVGSVGElement | null)
  const scrollRef = React.useRef(null as HTMLDivElement | null)
  const sheetRefs = React.useRef([] as (HTMLDivElement | null)[])
  const videoRefs = React.useRef([] as (HTMLVideoElement | null)[])
  const onScreen = React.useRef(new Set<number>())
  const heldPaused = React.useRef(new Set<number>())
  const gradRef = React.useRef(null as SVGLinearGradientElement | null)
  const lightRef = React.useRef(null as SVGFEDistantLightElement | null)
  const glossRef = React.useRef(null as SVGRectElement | null)
  const m = React.useRef({
    L: null as Layout | null, S: restState(n, defaultOpen), open: defaultOpen, raf: 0, last: 0, reduced: false,
    mx: 0, my: 0, tx: 0, ty: 0, vx: 0, vy: 0, hover: 0, lift: 0, vl: 0,
    // where the prints are on screen (for hover), what the last attribute writes were, and the mouse drag
    sx: 0, pp: [] as { x: number; y: number }[], hov: -1, attrs: {} as Record<string, string>,
    drag: { on: false, x: 0, left: 0, moved: 0 },
  })

  const paint = React.useCallback(() => {
    const s = m.current
    const lay = s.L
    const shell = shellRef.current
    const cover = coverRef.current
    if (!lay || !shell || !cover) return
    // the whole table (folder, prints, clip) slides sideways with the scroller
    const sx = scrollRef.current ? scrollRef.current.scrollLeft : 0
    s.sx = sx
    const P = pose(lay, s.S, s.lift)
    s.pp = P.prints
    const amp = 10 - 7.5 * (P.angle / 180)
    shell.style.transformOrigin = (lay.W / 2 - P.bx + sx).toFixed(1) + "px " + (lay.cy - P.by).toFixed(1) + "px"
    shell.style.transform =
      "translate3d(" + (P.bx - sx).toFixed(2) + "px," + P.by.toFixed(2) + "px,0) rotateX(" + (-s.ty * amp).toFixed(3) + "deg) rotateY(" + (s.tx * amp).toFixed(3) + "deg)"
    shell.style.setProperty("--ffl-lx", (50 + s.tx * 40).toFixed(1) + "%")
    shell.style.setProperty("--ffl-ly", (38 + s.ty * 34).toFixed(1) + "%")
    shell.style.setProperty("--ffl-fl", P.flash.toFixed(3))
    cover.style.transform = "rotateY(" + (-P.angle).toFixed(2) + "deg)"
    if (faceRef.current) faceRef.current.style.opacity = P.front ? "1" : "0"
    for (let i = 0; i < P.prints.length; i++) {
      const el = sheetRefs.current[i]
      if (!el) continue
      const q = P.prints[i]
      // inside the folder the prints sit deeper than the cover, so they slide a little against it as it tilts
      const deep = (1 - Math.max(0, Math.min(1, q.p))) * lay.fw * 0.007 * (1 + q.j * 0.2)
      el.style.transform =
        "translate3d(" + (q.x - lay.pw / 2 - P.bx - s.tx * deep).toFixed(2) + "px," + (q.y - lay.ph / 2 - P.by - s.ty * deep).toFixed(2) + "px,0) rotate(" + q.r.toFixed(3) + "deg)"
      el.style.zIndex = P.front ? "2" : "6"
    }
    // the clip lies on the table, not on the folder: take the folder's own travel back out
    const bc = bclipRef.current
    if (bc) bc.style.transform = "translate3d(" + (P.clip.x - lay.jaw.x - (P.bx - lay.closed.x)).toFixed(2) + "px," + (P.clip.y - lay.jaw.y).toFixed(2) + "px,0) rotate(" + P.clip.r.toFixed(2) + "deg)"
    // the metal follows the light (only touch the SVG when a value really changed, which keeps scrolling cheap in Safari)
    const put = (el: Element | null, name: string, v: string) => {
      if (!el || s.attrs[name] === v) return
      s.attrs[name] = v
      el.setAttribute(name, v)
    }
    put(gradRef.current, "gradientTransform", "rotate(" + (18 + s.tx * 50 + s.ty * 24).toFixed(1) + " .5 .5)")
    put(lightRef.current, "azimuth", (235 + s.tx * 70).toFixed(1))
    put(glossRef.current, "x", (86 + s.tx * 9).toFixed(1))
  }, [])

  const kick = React.useCallback(() => {
    const s = m.current
    if (s.raf) return
    s.last = 0
    const tick = () => {
      const now = performance.now()
      const dt = s.last ? Math.min(100, now - s.last) : 16
      s.last = now
      let still = true
      if (s.reduced) {
        s.S = restState(s.S.prints.length, s.open)
        s.tx = s.ty = s.vx = s.vy = s.lift = s.vl = 0
      } else {
        still = step(s.S, s.open, dt)
        // tilt and lift ride on springs too, so the folder has some weight when the pointer moves
        let left = dt / 1000
        while (left > 1e-6) {
          const h = Math.min(left, 0.008)
          left -= h
          s.vx += ((s.mx - s.tx) * 70 - s.vx * 11.5) * h
          s.tx += s.vx * h
          s.vy += ((s.my - s.ty) * 70 - s.vy * 11.5) * h
          s.ty += s.vy * h
          s.vl += ((s.hover - s.lift) * 150 - s.vl * 14) * h
          s.lift += s.vl * h
        }
        if (Math.abs(s.mx - s.tx) > 0.002 || Math.abs(s.my - s.ty) > 0.002 || Math.abs(s.vx) > 0.01 || Math.abs(s.vy) > 0.01) still = false
        if (Math.abs(s.hover - s.lift) > 0.003 || Math.abs(s.vl) > 0.01) still = false
      }
      paint()
      s.raf = still ? 0 : requestAnimationFrame(tick)
    }
    s.raf = requestAnimationFrame(tick)
  }, [paint])

  const readEdge = React.useCallback(() => {
    const sc = scrollRef.current
    const lay = m.current.L
    if (!sc || !lay) return
    const start = sc.scrollLeft <= 2
    const end = sc.scrollLeft >= lay.maxScroll - 2
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }))
  }, [])

  // Clips only play while the folder is open and their print is on screen (battery and data on phones)
  const syncVideos = React.useCallback(() => {
    const s = m.current
    videoRefs.current.forEach((v, i) => {
      if (!v) return
      const want = s.open && !s.reduced && onScreen.current.has(i) && !heldPaused.current.has(i)
      if (want) {
        if (v.paused) {
          const r = v.play()
          if (r) r.catch(() => {})
        }
      } else if (!v.paused) v.pause()
    })
  }, [])

  React.useEffect(() => {
    const root = rootRef.current
    if (!root || typeof IntersectionObserver === "undefined") return
    const seen = onScreen.current
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const i = Number((e.target as HTMLElement).dataset.i)
          if (e.isIntersecting) seen.add(i)
          else seen.delete(i)
        })
        syncVideos()
      },
      { root, threshold: 0.35 },
    )
    sheetRefs.current.forEach((el) => {
      if (el) io.observe(el)
    })
    return () => {
      io.disconnect()
      seen.clear()
    }
  }, [n, syncVideos])

  React.useEffect(() => {
    syncVideos()
  }, [open, syncVideos])

  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    m.current.reduced = mq.matches
    const onMq = () => {
      m.current.reduced = mq.matches
      kick()
    }
    mq.addEventListener("change", onMq)
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect
      if (r.width < 10 || r.height < 10) return
      const lay = layoutFor(r.width, r.height, n, topInset)
      m.current.L = lay
      if (m.current.S.prints.length !== n) m.current.S = restState(n, m.current.open)
      setL(lay)
    })
    ro.observe(el)
    const s = m.current
    return () => {
      ro.disconnect()
      mq.removeEventListener("change", onMq)
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [n, kick, topInset])

  React.useLayoutEffect(() => {
    paint()
    readEdge()
  }, [L, paint, readEdge])

  const toggle = React.useCallback(
    (next?: boolean) => {
      const s = m.current
      const to = next === undefined ? !s.open : next
      if (to === s.open) return
      s.open = to
      if (to) s.hover = 0
      if (!to) {
        // pan the table back to the folder before it closes
        const sc = scrollRef.current
        if (sc && sc.scrollLeft > 0) sc.scrollTo({ left: 0, behavior: s.reduced ? "auto" : "smooth" })
        if (s.hov >= 0 && sheetRefs.current[s.hov]) sheetRefs.current[s.hov]!.classList.remove("ffl-hov")
        s.hov = -1
      }
      setOpen(to)
      if (onOpenChange) onOpenChange(to)
      kick()
    },
    [kick, onOpenChange],
  )

  // Escape closes it wherever the focus is
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, toggle])

  const nudge = (dir: 1 | -1) => {
    const sc = scrollRef.current
    const lay = m.current.L
    if (!sc || !lay) return
    // one page of prints at a time, keeping one in view for context
    const visible = Math.max(1, Math.floor((lay.W - lay.g * 2) / lay.step))
    sc.scrollBy({ left: dir * Math.max(1, visible - 1) * lay.step, behavior: m.current.reduced ? "auto" : "smooth" })
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = m.current
    if (e.pointerType !== "mouse" || s.reduced) return
    const r = e.currentTarget.getBoundingClientRect()
    s.mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
    s.my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
    kick()
  }
  const onPointerLeave = () => {
    const s = m.current
    s.mx = s.my = 0
    s.hover = 0
    kick()
  }
  const onHover = (v: number) => (e: React.PointerEvent) => {
    const s = m.current
    if (e.pointerType !== "mouse" || s.reduced) return
    s.hover = s.open ? 0 : v
    kick()
  }

  // The scroller sits over the open table, so it also does the hovering and the mouse dragging
  const setHover = (idx: number) => {
    const s = m.current
    if (idx === s.hov) return
    if (s.hov >= 0 && sheetRefs.current[s.hov]) sheetRefs.current[s.hov]!.classList.remove("ffl-hov")
    if (idx >= 0 && sheetRefs.current[idx]) sheetRefs.current[idx]!.classList.add("ffl-hov")
    s.hov = idx
  }
  const hitIndex = (clientX: number, clientY: number) => {
    const s = m.current
    const lay = s.L
    const sc = scrollRef.current
    if (!lay || !sc) return -1
    const r = sc.getBoundingClientRect()
    const px = clientX - r.left
    const py = clientY - r.top
    for (let i = s.pp.length - 1; i >= 0; i--) {
      const q = s.pp[i]
      if (s.S.prints[i] > 0.9 && Math.abs(px - (q.x - s.sx)) < lay.pw / 2 && Math.abs(py - q.y) < lay.ph / 2) return i
    }
    return -1
  }
  const onScrollerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = m.current
    const lay = s.L
    const sc = scrollRef.current
    if (e.pointerType !== "mouse" || !lay || !sc) return
    if (s.drag.on) {
      s.drag.moved = Math.max(s.drag.moved, Math.abs(e.clientX - s.drag.x))
      sc.scrollLeft = s.drag.left - (e.clientX - s.drag.x)
      return
    }
    const hit = hitIndex(e.clientX, e.clientY)
    setHover(hit)
  }
  const onScrollerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const sc = scrollRef.current
    m.current.drag.moved = 0
    if (e.pointerType !== "mouse" || e.button !== 0 || !sc) return
    m.current.drag = { on: true, x: e.clientX, left: sc.scrollLeft, moved: 0 }
    sc.classList.add("ffl-drag")
    sc.setPointerCapture(e.pointerId)
  }
  const onScrollerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const sc = scrollRef.current
    if (!m.current.drag.on || !sc) return
    m.current.drag.on = false
    sc.classList.remove("ffl-drag")
    if (sc.hasPointerCapture(e.pointerId)) sc.releasePointerCapture(e.pointerId)
  }
  // a tap or click on a print pauses or plays its clip (also the way round iOS Low Power Mode, which blocks autoplay)
  const onScrollerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (m.current.drag.moved > 6) return
    const i = hitIndex(e.clientX, e.clientY)
    const v = i >= 0 ? videoRefs.current[i] : null
    if (!v) return
    if (v.paused) {
      heldPaused.current.delete(i)
      const r = v.play()
      if (r) r.catch(() => {})
    } else {
      heldPaused.current.add(i)
      v.pause()
    }
  }
  const onScrollerKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault()
      nudge(e.key === "ArrowRight" ? 1 : -1)
    }
  }
  const onScroll = () => {
    kick()
    readEdge()
  }

  const fw = L ? L.fw : 0
  const fh = L ? L.fh : 0
  const pw = L ? L.pw : 0
  const ph = L ? L.ph : 0
  const pm = metrics(pw)
  const compact = L ? L.compact : false
  const vars = {
    "--ffl-bg": background,
    "--ffl-tint": tint,
    "--ffl-paper": paper,
    "--ffl-ink": ink,
    "--ffl-t": (L ? Math.max(15, Math.min(28, fw * 0.06)) : 16).toFixed(2) + "px",
    "--ffl-s": (L ? Math.max(8.5, Math.min(13, fw * 0.0215)) : 9).toFixed(2) + "px",
    "--ffl-c": pm.c.toFixed(2) + "px",
    "--ffl-m": pm.m + "px",
    "--ffl-photoh": pm.photoH + "px",
    "--ffl-nh": HINT_H + "px",
    "--ffl-lx": "50%",
    "--ffl-ly": "38%",
    "--ffl-fl": "0",
  } as React.CSSProperties
  const pcH = fh * 0.17
  const bcW = L ? L.bcW : 0
  const ctlBottom = L ? L.vp : 18
  // on phones the prints snap to the left edge one by one (the arrows are only for mouse users)
  const snaps: number[] = []
  if (L && L.compact && L.maxScroll > 0) {
    for (let k = 0; k * L.step < L.maxScroll; k++) snaps.push(k * L.step)
    snaps.push(L.maxScroll)
  }

  return (
    <div
      ref={rootRef}
      className={"ffl-root" + (open ? " ffl-open" : "") + (className ? " " + className : "")}
      style={{ ...vars, ...(height ? { height, minHeight: height } : null) }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <style dangerouslySetInnerHTML={{ __html: STYLE }} />
      <div className="ffl-rig" style={{ visibility: L ? "visible" : "hidden" }}>
        <div
          ref={shellRef}
          className="ffl-shell"
          style={{ width: fw, height: fh }}
          onClick={() => toggle()}
          onPointerEnter={onHover(1)}
          onPointerLeave={onHover(0)}
        >
          <div className="ffl-back" aria-hidden="true" />
          {L && !L.compact ? <div className="ffl-tab" aria-hidden="true" /> : null}
          {PAPER.map((k, i) => (
            <div
              key={i}
              className={"ffl-paper" + (i === PAPER.length - 1 ? " ffl-ruled" : "")}
              aria-hidden="true"
              style={{
                left: ((0.5 + k.dx - k.w / 2) * 100).toFixed(2) + "%",
                top: ((0.5 + k.dy - k.h / 2) * 100).toFixed(2) + "%",
                width: (k.w * 100).toFixed(2) + "%",
                height: (k.h * 100).toFixed(2) + "%",
                transform: "rotate(" + k.r + "deg)",
              }}
            />
          ))}
          {list.map((sh, i) => (
            <div
              key={i}
              ref={(el) => {
                sheetRefs.current[i] = el
              }}
              className="ffl-sheet"
              data-i={i}
              style={{ width: pw, height: ph }}
              role="group"
              aria-label={(sh.code ? sh.code + ": " : "") + sh.title}
              aria-hidden={!open}
              onClick={(e) => {
                if (m.current.open) e.stopPropagation()
              }}
            >
              <div className="ffl-in">
                <div className="ffl-photo">
                  {sh.video ? (
                    <video
                      ref={(el) => {
                        videoRefs.current[i] = el
                        if (el) el.muted = true
                      }}
                      src={sh.video}
                      poster={sh.image}
                      aria-label={sh.alt || sh.title}
                      style={sh.focus ? { objectPosition: sh.focus } : undefined}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      disablePictureInPicture
                      onError={(e) => {
                        e.currentTarget.style.visibility = "hidden"
                      }}
                    />
                  ) : sh.image ? (
                    <img
                      src={sh.image}
                      alt={sh.alt || sh.title}
                      decoding="async"
                      draggable={false}
                      style={sh.focus ? { objectPosition: sh.focus } : undefined}
                      onError={(e) => {
                        e.currentTarget.style.visibility = "hidden"
                      }}
                    />
                  ) : null}
                </div>
                <div className="ffl-cap">
                  <span className="ffl-name">{sh.title}</span>
                  {sh.code && pw >= 130 ? <span className="ffl-code">{sh.code}</span> : <span />}
                  {sh.detail ? <span className="ffl-det">{sh.detail}</span> : null}
                </div>
              </div>
            </div>
          ))}
          <div ref={coverRef} className="ffl-cover" style={{ left: SPINE * 100 + "%", transformOrigin: "0 50%" }}>
            <div className="ffl-sheen" aria-hidden="true" />
            <div ref={faceRef} className="ffl-face">
              <div className="ffl-head">
                <h2 className="ffl-title">{title}</h2>
                {subtitle ? <p>{subtitle}</p> : null}
                {line ? <p>{line}</p> : null}
              </div>
              <div className="ffl-foot">
                {footer ? <p>{footer}</p> : <span />}
                {wordmark ? (
                  <svg className="ffl-mark" viewBox={(wordmark.length <= 3 ? "0 0 150" : "0 0 300") + " 84"} role="img" aria-label={wordmark}>
                    <defs>
                      <linearGradient id={uid + "c"} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#ffffff" />
                        <stop offset=".42" stopColor="#7d6bb8" />
                        <stop offset=".56" stopColor="#f6f1ff" />
                        <stop offset="1" stopColor="#4d3d86" />
                      </linearGradient>
                      <filter id={uid + "f"} x="-8%" y="-30%" width="116%" height="160%" colorInterpolationFilters="sRGB">
                        <feTurbulence type="fractalNoise" baseFrequency="0.016 0.03" numOctaves="2" seed="4" result="n" />
                        <feDisplacementMap in="SourceGraphic" in2="n" scale="24" xChannelSelector="R" yChannelSelector="G" result="d" />
                        <feGaussianBlur in="d" stdDeviation="1.5" result="b" />
                        <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6" result="goo" />
                        <feGaussianBlur in="goo" stdDeviation="1.6" result="h" />
                        <feSpecularLighting in="h" surfaceScale="4" specularConstant="1.25" specularExponent="18" lightingColor="#ffffff" result="s">
                          <feDistantLight ref={lightRef} azimuth="235" elevation="44" />
                        </feSpecularLighting>
                        <feComposite in="s" in2="goo" operator="in" result="sp" />
                        <feComposite in="goo" in2="sp" operator="arithmetic" k1="0" k2="0.78" k3="0.7" k4="0" />
                      </filter>
                    </defs>
                    <text
                      x={wordmark.length <= 3 ? 146 : 292} y={wordmark.length <= 3 ? 64 : 60} textAnchor="end" textLength={wordmark.length <= 3 ? 56 * wordmark.length + 8 : Math.min(270, 66 * wordmark.length)} lengthAdjust="spacingAndGlyphs"
                      fontFamily="inherit" fontWeight="700" fontStyle="italic" fontSize={wordmark.length <= 3 ? 70 : 60}
                      fill="none" stroke={"url(#" + uid + "c)"} strokeWidth="4.6" strokeLinejoin="round" filter={"url(#" + uid + "f)"}
                    >
                      {wordmark}
                    </text>
                  </svg>
                ) : null}
              </div>
              <svg className="ffl-pclip" viewBox="0 0 24 94" width={pcH * (24 / 94)} height={pcH} style={{ top: -pcH * 0.13 }} aria-hidden="true">
                <defs>
                  <linearGradient ref={gradRef} id={uid + "p"} x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(18 .5 .5)">
                    <stop offset="0" stopColor="#8fa1a6" />
                    <stop offset=".3" stopColor="#f6fbfc" />
                    <stop offset=".5" stopColor="#7c8d92" />
                    <stop offset=".72" stopColor="#eef6f7" />
                    <stop offset="1" stopColor="#6d7d82" />
                  </linearGradient>
                </defs>
                <path d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30" fill="none" stroke={"url(#" + uid + "p)"} strokeWidth="2.1" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <div className="ffl-spine" style={{ width: SPINE * 100 + "%" }} aria-hidden="true" />
          <svg
            ref={bclipRef}
            className="ffl-bclip"
            viewBox="0 0 120 64"
            width={bcW}
            height={bcW * (64 / 120)}
            style={{ marginLeft: fw - bcW * (104 / 120), marginTop: fh * 0.415 - bcW * (32 / 120), transformOrigin: "80% 50%" }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={uid + "w"} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f3f8f9" />
                <stop offset=".5" stopColor="#8b9a9f" />
                <stop offset="1" stopColor="#dfe9eb" />
              </linearGradient>
              <linearGradient id={uid + "b"} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#2c3134" />
                <stop offset=".35" stopColor="#0c0e0f" />
                <stop offset="1" stopColor="#1b1f21" />
              </linearGradient>
              <linearGradient id={uid + "g"} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                <stop offset=".5" stopColor="#ffffff" stopOpacity=".5" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <clipPath id={uid + "k"}>
                <path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" />
              </clipPath>
            </defs>
            <path d="M80 15C60 19 46 27 31 23.5a9 9 0 1 0 0 17C46 37 60 45 80 49" fill="none" stroke={"url(#" + uid + "w)"} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" fill={"url(#" + uid + "b)"} />
            <g clipPath={"url(#" + uid + "k)"}>
              <rect ref={glossRef} x="86" y="5" width="9" height="54" fill={"url(#" + uid + "g)"} />
            </g>
            <path d="M76 5v54" stroke="#3b4246" strokeWidth="1.4" />
          </svg>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="ffl-scroll"
        style={{ bottom: ctlBottom + HINT_H, scrollSnapType: snaps.length ? "x proximity" : undefined }}
        role="group"
        aria-label="Lookbook prints. Scroll sideways to see them all."
        aria-hidden={!open}
        tabIndex={open ? 0 : -1}
        onScroll={onScroll}
        onPointerMove={onScrollerMove}
        onPointerLeave={() => setHover(-1)}
        onPointerDown={onScrollerDown}
        onPointerUp={onScrollerUp}
        onPointerCancel={onScrollerUp}
        onKeyDown={onScrollerKey}
        onClick={onScrollerClick}
      >
        <div style={{ position: "relative", width: L ? L.W + L.maxScroll : 0, height: 1 }}>
          {snaps.map((x, i) => (
            <span key={i} className="ffl-snap" style={{ left: x }} />
          ))}
        </div>
      </div>
      <div className="ffl-ctl" style={{ bottom: ctlBottom, height: HINT_H }}>
        {compact ? null : (
          <button type="button" className={"ffl-nav" + (open ? "" : " ffl-off")} aria-label="Previous prints" disabled={!open || edge.start} tabIndex={open ? 0 : -1} onClick={() => nudge(-1)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="ffl-hint" aria-expanded={open} onClick={() => toggle()}>
          <i aria-hidden="true" />
          {open ? closeLabel : openLabel}
        </button>
        {compact ? null : (
          <button type="button" className={"ffl-nav" + (open ? "" : " ffl-off")} aria-label="Next prints" disabled={!open || edge.end} tabIndex={open ? 0 : -1} onClick={() => nudge(1)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}

export default FrostedFolderLookbook
