"""A neutral stand-in: a clay-coloured figure in plain clothes, made of simple shapes."""
import math

from ..curves import clamp
from .base import Skin, blob, capsule, ellipse, fill, hexa, joint, shade

CLAY, TOP, LEGS, SHOE, SOLE = map(hexa, ("#D9B79C", "#5F7F8C", "#4A4A57", "#E9E4DA", "#8B8478"))
INK, WHITE, PUPIL, TUFT, TONGUE = map(hexa, ("#3A3138", "#FFFFFF", "#2B2830", "#6B5348", "#C9736B"))
SKIN_LINE = shade(CLAY, .78)
FAR = 0.80


class Placeholder(Skin):
    parts = ("far_arm", "far_leg", "near_leg", "torso", "neck", "head", "near_arm")

    # The character's own right side is nearest the viewer when facing right, the left when facing left.
    @staticmethod
    def _near(skel):
        return ("r", "l") if skel.pose.facing == 1 else ("l", "r")

    def near_arm(self, ctx, s): self._arm(ctx, s, self._near(s)[0], 1)
    def far_arm(self, ctx, s): self._arm(ctx, s, self._near(s)[1], FAR)
    def near_leg(self, ctx, s): self._leg(ctx, s, self._near(s)[0], 1)
    def far_leg(self, ctx, s): self._leg(ctx, s, self._near(s)[1], FAR)

    def _leg(self, ctx, s, side, k):
        p = s.prop
        with joint(ctx, s, side + "_shin"):
            capsule(ctx, p.shin - 3, 9, 7)                        # ankle
            fill(ctx, shade(CLAY, k))
        with joint(ctx, s, side + "_toe"):                        # toe origin is on the ground
            ctx.move_to(-5, 0)
            ctx.line_to(-6, -15)
            ctx.curve_to(4, -16, 17, -13, 18, -4)
            ctx.line_to(18, 0)
            ctx.close_path()
            fill(ctx, shade(SHOE, k))
            ctx.rectangle(-5, -3.6, 23, 3.6)
            fill(ctx, shade(SOLE, k))
        with joint(ctx, s, side + "_foot"):
            hx, hy = p.heel
            bx, by = p.ball
            ctx.move_to(hx - 1, hy)
            ctx.curve_to(hx - 5, 6, hx - 1, -2, hx + 2, -5)
            ctx.line_to(9, -5)
            ctx.curve_to(12, 2, 18, 3, bx, 3)
            ctx.curve_to(bx + 3, 6, bx + 3, 14, bx, by)
            ctx.close_path()
            fill(ctx, shade(SHOE, k))
            ctx.rectangle(hx - 1.5, hy - 3.6, bx - hx + 1.5, 3.6)
            fill(ctx, shade(SOLE, k))
        with joint(ctx, s, side + "_shin"):
            capsule(ctx, p.shin - 15, 13.5, 10.5)
            fill(ctx, shade(LEGS, k))
        with joint(ctx, s, side + "_thigh"):
            capsule(ctx, p.thigh, 18, 13.5)
            fill(ctx, shade(LEGS, k))

    def torso(self, ctx, s):
        k = 1 / math.sqrt(s.pose.stretch)
        b = 1.2 * s.pose.breath
        top = -s.prop.ribs * s.pose.stretch
        pts = [s.at("pelvis", x * k, y) for x, y in ((-23, 11), (0, 14), (24, 11))]
        pts += [s.at("pelvis", 24 * k, -12), s.at("chest", (27 + b) * k, -12), s.at("chest", (25 + b) * k, top + 24)]
        near, far = self._near(s)
        pts += [s.at(far + "_upper_arm", -7, 6), s.at(near + "_upper_arm", -7, -6)]
        pts += [s.at("chest", (-25 - b) * k, top + 26), s.at("chest", (-24 - b * .5) * k, -10), s.at("pelvis", -22 * k, -12)]
        blob(ctx, pts)
        fill(ctx, TOP)

    def neck(self, ctx, s):
        with joint(ctx, s, "neck"):
            ctx.set_line_cap(1)
            ctx.set_line_width(20)
            ctx.set_source_rgb(*shade(CLAY, .86))
            ctx.move_to(0, -7)
            ctx.line_to(1, -s.prop.neck - 8)
            ctx.stroke()
            ellipse(ctx, 0, 3, 15, 6)
            fill(ctx, shade(TOP, .86))

    # --- hands -------------------------------------------------------------------------------------
    def _arm(self, ctx, s, side, k):
        p = s.prop
        skin, line, cloth = shade(CLAY, k), shade(SKIN_LINE, k), shade(TOP, .93 * k)
        with joint(ctx, s, side + "_upper_arm"):
            capsule(ctx, p.upper_arm, 13, 10.5)
            fill(ctx, cloth, shade(cloth, .88), 1.6)
        self._hand(ctx, s, side, skin, line)
        with joint(ctx, s, side + "_forearm"):                    # the cuff covers the wrist joint
            capsule(ctx, p.forearm - 2, 10.5, 8.6)
            fill(ctx, cloth, shade(cloth, .88), 1.6)
            ellipse(ctx, 0, 0, 9.7, 9.7)
            fill(ctx, cloth)

    def _hand(self, ctx, s, side, skin, line):
        turn = s.pose.arm_r.hand.turn if side == "r" else s.pose.arm_l.hand.turn
        # Thumb up and seen from the character's right: a right hand shows its back, a left its palm.
        palm = (side == "l") == (turn >= 0)
        if s.pose.facing == -1:
            palm = not palm
        fingers = ("ring", "middle", "index")
        if not palm:
            self._digit(ctx, s, side, "thumb", 8.2, skin, line)
        with joint(ctx, s, side + "_hand"):
            capsule(ctx, s.prop.palm * .72, 7.5, 9.6)
            fill(ctx, skin, line, 1.8)
        for f in fingers:
            self._digit(ctx, s, side, f, 7.4, skin, line)
        with joint(ctx, s, side + "_hand"):                       # hide finger roots
            ellipse(ctx, s.prop.palm * .62, 0, 8.6, 8.2)
            fill(ctx, skin)
        if palm:
            self._digit(ctx, s, side, "thumb", 8.2, skin, line)

    @staticmethod
    def _digit(ctx, s, side, name, width, skin, line):
        a, b = f"{side}_{name}1", f"{side}_{name}2"
        shape = s.pose.arm_r.hand if side == "r" else s.pose.arm_l.hand
        i = ("index", "middle", "ring", "thumb").index(name)
        pts = s.at(a), s.at(b), s.at(b, shape.fingers[i][3] * s.prop.finger)
        ctx.set_line_cap(1)
        ctx.set_line_join(1)
        for rgb, w in ((line, width + 1.8), (skin, width - .9)):
            ctx.move_to(*pts[0])
            ctx.line_to(*pts[1])
            ctx.line_to(*pts[2])
            ctx.set_source_rgb(*rgb)
            ctx.set_line_width(w)
            ctx.stroke()

    # --- face --------------------------------------------------------------------------------------
    def head(self, ctx, s):
        f, turn, nod = s.pose.face, s.pose.head_turn, s.pose.head_nod
        near, far = (f.blink_r, f.blink_l) if s.pose.facing == 1 else (f.blink_l, f.blink_r)
        with joint(ctx, s, "tuft"):                               # hair that lags behind the head
            for tip, h, w in ((-13, 20, 7), (9, 17, 6), (-1, 27, 7)):
                ctx.move_to(-w, 8)
                ctx.curve_to(-w, -h * .4, tip - 3, -h * .7, tip, -h)
                ctx.curve_to(tip + 4, -h * .5, w, -h * .3, w, 8)
                ctx.close_path()
                fill(ctx, TUFT)
        with joint(ctx, s, "head"):
            blob(ctx, [(-28, -13), (4, 0), (31, -11), (45, -40), (39, -78), (3, -100), (-34, -82), (-43, -45)])
            fill(ctx, CLAY)
            ear = -44 + 22 * turn
            ellipse(ctx, ear, -45 + nod * 4, 8.5, 11.5)
            fill(ctx, CLAY, SKIN_LINE)
            ellipse(ctx, ear + 1, -44 + nod * 4, 3.6, 6)
            fill(ctx, SKIN_LINE)
            cx, cy = 17 * turn, -51 + nod * 8
            self._eye(ctx, cx - 14 - 2 * turn, cy, 12.4, 15.6, s.gaze, f.lids * (1 - near), f, -1)
            self._eye(ctx, cx + 17 - 4 * turn, cy, 12.4 - 3 * turn, 14.8, s.gaze, f.lids * (1 - far), f, 1)
            ellipse(ctx, cx + 4 + 6 * turn, cy + 15, 5.4, 4.4)
            fill(ctx, shade(CLAY, .87))
            self._mouth(ctx, cx + 1 + 3 * turn, cy + 30, f.mouth)

    @staticmethod
    def _eye(ctx, x, y, rx, ry, gaze, openness, f, z):
        base = y + ry * .45                                       # lids meet below the middle
        up, down = (ry * 1.45) * openness, (ry * .55) * min(openness, 1.0)
        k = .5523
        if openness > .06:
            ctx.save()
            ctx.move_to(x - rx, base - up * .38)
            ctx.curve_to(x - rx, base - up * (.38 + .62 * k), x - rx * k, base - up, x, base - up)
            ctx.curve_to(x + rx * k, base - up, x + rx, base - up * (.38 + .62 * k), x + rx, base - up * .38)
            ctx.curve_to(x + rx, base + down * .4, x + rx * k, base + down, x, base + down)
            ctx.curve_to(x - rx * k, base + down, x - rx, base + down * .4, x - rx, base - up * .38)
            ctx.close_path()
            ctx.set_source_rgb(*WHITE)
            ctx.fill_preserve()
            ctx.clip()
            px, py = x + gaze[0] * (rx - 4.6), y + gaze[1] * (ry - 5.2)
            ellipse(ctx, px, py, 5.6, 6.8)
            fill(ctx, PUPIL)
            ellipse(ctx, px + 1.9, py - 2.6, 1.7, 1.9)
            fill(ctx, WHITE)
            ctx.restore()
        ctx.set_line_cap(1)
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(2.6)
        side_y = base - up * .38
        ctx.move_to(x - rx, side_y)
        if openness > .06:
            ctx.curve_to(x - rx, base - up * (.38 + .62 * k), x - rx * k, base - up, x, base - up)
            ctx.curve_to(x + rx * k, base - up, x + rx, base - up * (.38 + .62 * k), x + rx, side_y)
        else:
            ctx.curve_to(x - rx * .5, base + 4, x + rx * .5, base + 4, x + rx, side_y)
        ctx.stroke()
        by = y - ry - 7 - 6.5 * f.brow_raise - max(0.0, f.lids - 1) * 10
        inner = 5.0 * f.brow_tilt                                 # positive lifts the inner ends
        ctx.set_line_width(4.2)
        ctx.set_source_rgb(*TUFT)
        ctx.move_to(x - rx * .85, by + (inner if z < 0 else -inner))
        ctx.curve_to(x - rx * .3, by - 3, x + rx * .3, by - 3, x + rx * .85, by + (-inner if z < 0 else inner))
        ctx.stroke()

    @staticmethod
    def _mouth(ctx, x, y, m):
        w, lift = m.width / 2, 5.5 * m.curve
        top, low = lift * .8 - m.open * .35, lift * .8 + m.open * .65
        flat = clamp(m.open / 5, 0, 1)
        side = lift * -.8 * (1 - .4 * flat)

        c1, c2 = w * (.74 + .26 * flat), w * (.42 + .14 * flat)   # a line's corners are soft, an O is round

        def path():
            ctx.move_to(x - w, y + side)
            ctx.curve_to(x - c1, y + side + (top - side) * .6, x - c2, y + top, x, y + top)
            ctx.curve_to(x + c2, y + top, x + c1, y + side + (top - side) * .6, x + w, y + side)
            ctx.curve_to(x + c1, y + side + (low - side) * .6, x + c2, y + low, x, y + low)
            ctx.curve_to(x - c2, y + low, x - c1, y + side + (low - side) * .6, x - w, y + side)
            ctx.close_path()

        if m.open > .3:
            ctx.save()
            path()
            ctx.clip()
            ctx.set_source_rgb(*INK)
            ctx.paint()
            ellipse(ctx, x, y + low + 2, w * .75, m.open * .38)
            fill(ctx, TONGUE)
            if m.teeth > .02:
                ctx.rectangle(x - w, y + top - 3, 2 * w, 3 + min(5.0, m.open * .55) * m.teeth)
                fill(ctx, WHITE)
            ctx.restore()
        path()
        ctx.set_line_join(1)
        ctx.set_line_width(2.6)
        ctx.set_source_rgb(*INK)
        ctx.stroke()
