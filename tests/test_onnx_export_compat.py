"""The exported CNN must stay loadable by cv2.dnn (host and CM5) and the export must not spam deprecation warnings."""

from __future__ import annotations

import json
from pathlib import Path
import warnings

import cv2
import numpy as np
import pytest

pytest.importorskip("torch")


@pytest.mark.parametrize("arch", ["tiny", "resnet_tiny"])
def test_export_loads_in_cv2_dnn_without_deprecation_warnings(tmp_path: Path, arch: str) -> None:
    from rcj_sim.dataset import cnn_trainer as ct

    model = ct.build_model(arch, 5, 32)
    out = tmp_path / "m.onnx"
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        ct.export_tiny_cnn_onnx(model, out, ["a", "b", "c", "d", "e"], 32, arch=arch)
    dep = [w for w in caught if issubclass(w.category, DeprecationWarning)]
    assert not dep, [str(w.message) for w in dep]

    net = cv2.dnn.readNetFromONNX(str(out))
    net.setInput(np.zeros((3, 1, 32, 32), dtype=np.float32))  # dynamic batch
    assert net.forward().shape == (3, 5)
    assert json.loads(out.with_suffix(".labels.json").read_text())["arch"] == arch
