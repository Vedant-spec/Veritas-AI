import numpy as np
import pytest

from app import faces

pytestmark = pytest.mark.skipif(not faces.available(), reason="face detection library not installed")


def points(nose_x: float) -> np.ndarray:
    return np.array([[40, 50], [60, 50], [nose_x, 62], [43, 74], [57, 74]], dtype=float)


def test_head_turn_direction_and_amount():
    assert faces.head_turn([points(50)], [points(58)], "left")[0]
    assert faces.head_turn([points(50)], [points(42)], "right")[0]
    assert not faces.head_turn([points(50)], [points(42)], "left")[0]  # wrong way
    assert not faces.head_turn([points(50)], [points(52)], "left")[0]  # too little
    assert not faces.head_turn([points(50)], [], "left")[0]  # no face


def test_real_photograph():
    data = pytest.importorskip("skimage.data")
    found = faces.find(data.astronaut())  # public-domain NASA portrait shipped with scikit-image
    assert len(found) == 1
    # One still photo cannot pass the challenge: it is not turned far enough either way.
    assert not faces.head_turn(found, found, "left")[0]
    assert not faces.head_turn(found, found, "right")[0]
    assert faces.find(np.zeros((200, 200, 3), dtype=np.uint8)) == []
