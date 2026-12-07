"""Generate QA Lens icons: emerald frame corners + check on deep navy, rounded square."""
from PIL import Image, ImageDraw

NAVY = (2, 6, 23, 255)
EMERALD = (52, 211, 153, 255)


def make(size):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = max(2, size // 8)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=NAVY)
    w = max(2, size // 14)
    m = size * 0.20          # frame inset
    arm = size * 0.16        # corner arm length
    hi = size - 1 - m
    # four frame corners (a viewfinder / capture frame)
    d.line([m, m + arm, m, m, m + arm, m], fill=EMERALD, width=w)                    # top-left
    d.line([hi - arm, m, hi, m, hi, m + arm], fill=EMERALD, width=w)                 # top-right
    d.line([hi, hi - arm, hi, hi, hi - arm, hi], fill=EMERALD, width=w)              # bottom-right
    d.line([m + arm, hi, m, hi, m, hi - arm], fill=EMERALD, width=w)                 # bottom-left
    # check mark in the middle
    cw = max(2, size // 11)
    p1 = (size * 0.34, size * 0.52)
    p2 = (size * 0.46, size * 0.65)
    p3 = (size * 0.68, size * 0.36)
    d.line([p1, p2, p3], fill=EMERALD, width=cw, joint="curve")
    return img


for s in (16, 32, 48, 128):
    make(s).save(f"/home/hatch/workspace/syncops-qa-lens/icons/icon{s}.png")
    print("icon", s)
