"""A small 2D character rig. Joints live in `skeleton`, drawing lives in `skins`."""
from .errors import RigInputError
from .pose import ArmPose, FacePose, FootPose, HandShape, LIMITS, Mouth, Pose, hand, mouth
from .skeleton import Skeleton, solve

__all__ = ["ArmPose", "FacePose", "FootPose", "HandShape", "LIMITS", "Mouth", "Pose",
           "RigInputError", "Skeleton", "hand", "mouth", "solve"]
