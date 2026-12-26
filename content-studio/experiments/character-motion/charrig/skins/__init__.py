from .base import Skin
from .bones import Bones
from .placeholder import Placeholder

SKINS = {"placeholder": Placeholder, "bones": Bones}
__all__ = ["SKINS", "Bones", "Placeholder", "Skin"]
