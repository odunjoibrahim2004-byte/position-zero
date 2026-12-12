export const MARK_WIDTH = 4.26;

const GAP = 0.1;
const BAR = 0.21;
const RING = 0.28;

function poly(points, x, y, h) {
  const p = new Path2D();
  points.forEach(([px, py], i) => {
    const X = x + px * h;
    const Y = y + py * h;
    if (i === 0) p.moveTo(X, Y);
    else p.lineTo(X, Y);
  });
  p.closePath();
  return p;
}

function rect(p, x, y, h, rx, ry, rw, rh) {
  p.rect(x + rx * h, y + ry * h, rw * h, rh * h);
}

export function xeroLetters(x, y, h) {
  const letters = [];
  let cx = x;

  {
    const w = 1.12;
    letters.push(
      poly(
        [[0, 0], [0.34, 0], [0.56, 0.3], [0.78, 0], [1.12, 0], [0.82, 0.5], [1.12, 1],
         [0.78, 1], [0.56, 0.7], [0.34, 1], [0, 1], [0.3, 0.5]],
        cx, y, h
      )
    );
    cx += (w + GAP) * h;
  }

  {
    const w = 0.94;
    const p = new Path2D();
    rect(p, cx, y, h, 0, 0, BAR, 1);
    rect(p, cx, y, h, 0, 0, w, BAR);
    rect(p, cx, y, h, 0, (1 - BAR) / 2, w * 0.88, BAR);
    rect(p, cx, y, h, 0, 1 - BAR, w, BAR);
    letters.push(p);
    cx += (w + GAP) * h;
  }

  {
    const w = 0.95;
    const p = new Path2D();
    const bowl = 0.56;
    rect(p, cx, y, h, 0, 0, BAR, 1);
    rect(p, cx, y, h, 0, 0, w, BAR);
    rect(p, cx, y, h, w - BAR, 0, BAR, bowl);
    rect(p, cx, y, h, 0, bowl - BAR, w, BAR);
    p.addPath(poly([[0.42, bowl], [0.42 + BAR * 1.2, bowl], [w, 1], [w - BAR * 1.3, 1]], cx, y, h));
    letters.push(p);
    cx += (w + GAP) * h;
  }

  {
    const w = 0.95;
    const p = new Path2D();
    rect(p, cx, y, h, 0, 0, w, 1);
    p.addPath(poly([[RING, RING], [RING, 1 - RING], [w - RING, 1 - RING], [w - RING, RING]], cx, y, h));
    letters.push(p);
  }

  return letters;
}

export function fillXero(ctx, x, y, h) {
  xeroLetters(x, y, h).forEach((p) => ctx.fill(p, 'nonzero'));
}
