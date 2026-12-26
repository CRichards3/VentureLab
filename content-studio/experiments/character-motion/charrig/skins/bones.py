"""Shows the joints themselves. Useful for debugging, and proof that a skin can be swapped."""
import math

from .base import Skin

FAR, NEAR, MID = (.45, .62, .80), (.82, .33, .25), (.25, .25, .28)


class Bones(Skin):
    parts = ("bones", "contacts", "gaze")

    def bones(self, ctx, skel):
        p = skel.prop
        tips = {"head": (0, -100), "l_hand": (p.palm, 0), "r_hand": (p.palm, 0), "l_toe": (16, 0), "r_toe": (16, 0)}
        ctx.set_line_cap(1)
        for name, parent in skel.parent.items():
            ctx.set_source_rgb(*(FAR if name.startswith("l_") else NEAR if name.startswith("r_") else MID))
            ctx.set_line_width(1.6 if name[-1] in "12" else 3)
            if parent:
                ctx.move_to(*skel.at(parent))
                ctx.line_to(*skel.at(name))
                ctx.stroke()
            tip = (p.finger * .9, 0) if name[-1] == "2" else tips.get(name)
            if tip:
                ctx.move_to(*skel.at(name))
                ctx.line_to(*skel.at(name, *tip))
                ctx.stroke()
            ctx.arc(*skel.at(name), 1.5 if name[-1] in "12" else 4, 0, 2 * math.pi)
            ctx.fill()

    def contacts(self, ctx, skel):
        ctx.set_source_rgb(.1, .55, .3)
        for side in "lr":
            for x, y in skel.contacts(side).values():
                ctx.arc(x, y, 3, 0, 2 * math.pi)
                ctx.fill()

    def gaze(self, ctx, skel):
        x, y = skel.prop.eyes
        ctx.set_source_rgb(.9, .6, .1)
        ctx.set_line_width(2.5)
        ctx.move_to(*skel.at("head", x, y))
        ctx.line_to(*skel.at("head", x + 34 * skel.gaze[0], y + 34 * skel.gaze[1]))
        ctx.stroke()
