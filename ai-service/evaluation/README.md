# Accuracy test set

1. Put genuine photos or videos in `real/` and manipulated or generated ones in `fake/` (create the two folders here).
2. Aim for at least 50 of each, from a source you can name, with similar quality on both sides.
3. In `ai-service/`, with the web app's AI service stopped to free memory:

```powershell
.\.venv\Scripts\python -m app.evaluate
```

Results appear in `report.md` and `scores.csv` in this folder. Add `--tune` to choose the threshold on half
of the files and report on the other half. Use only files you are allowed to use.
