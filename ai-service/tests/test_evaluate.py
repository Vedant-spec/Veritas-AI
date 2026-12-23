import pytest

from app import evaluate


def test_metrics_on_a_known_case():
    m = evaluate.metrics([1, 1, 1, 0, 0, 0], [90, 60, 20, 10, 40, 80], 50)
    assert (m["tp"], m["fn"], m["fp"], m["tn"]) == (2, 1, 1, 2)
    assert m["accuracy"] == pytest.approx(4 / 6)
    assert m["auc"] == pytest.approx(6 / 9)


def test_auc_edges():
    assert evaluate.auc([0, 1], [10, 90]) == 1.0
    assert evaluate.auc([0, 1], [50, 50]) == 0.5
    assert evaluate.auc([1, 1], [1, 2]) is None


def test_tuning_uses_different_files_from_reporting():
    names = [f"f{i}" for i in range(20)]
    labels = [0] * 10 + [1] * 10
    mask = evaluate.split(names, labels)
    assert sum(mask[:10]) == 5 and sum(mask[10:]) == 5
    assert mask == evaluate.split(names, labels)
    text = evaluate.report([(n, y, 10 + 30 * y) for n, y in zip(names, labels)], True, "m", [])
    assert "from the other 10 files only" in text and "| Accuracy | 100.0% |" in text


def test_refuses_without_both_classes(tmp_path):
    (tmp_path / "real").mkdir()
    (tmp_path / "real" / "a.jpg").write_bytes(b"x")
    with pytest.raises(SystemExit):
        evaluate.main([str(tmp_path)])
