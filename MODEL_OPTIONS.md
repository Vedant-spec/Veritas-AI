# Model options (researched 23 December 2026)

**Update:** the three recommended models were downloaded and connected on 23 December 2026. Sizes on disk: 1.26 GB, 87 MB and 112 MB. Facts come from the linked pages. "Not stated" means the page read did not say. Sizes marked "estimate" are calculated from the parameter count. This is not legal advice.

## Read this first
[Deepfake-Eval-2024](https://arxiv.org/html/2503.02857v4) tested open-source detectors on deepfakes circulating online. Their AUC fell by about 50% for video and 45% for images compared with academic test sets. The best off-the-shelf scores were 0.63 (video) and 0.56 (image), where 0.5 is guessing. It predates GenD, so GenD was not measured there. Keep human review and report your own measured accuracy.

## Two different problems
A **face-manipulation** detector looks for swapped or reenacted faces. A **generated-image** detector looks for pictures made wholly by a generator. One does not replace the other.

## Face manipulation
| Option | Licence | Published cross-dataset result | Size | Verdict |
|---|---|---|---|---|
| [GenD PE-L](https://huggingface.co/yermandy/GenD_PE_L) | MIT (model page tag); base model licence not checked | Video AUC, mean of 14 datasets: 91.4; Celeb-DF v2 95.0; DFDC 82.2 ([paper](https://arxiv.org/html/2508.06248v4), Table 4) | about 1.2 GB (estimate) | **Recommended** |
| [GenD CLIP-L](https://huggingface.co/yermandy/GenD_CLIP_L_14) | MIT tag; [OpenAI's CLIP card](https://github.com/openai/CLIP/blob/main/model-card.md) puts any deployed use out of scope | Mean 91.2; Celeb-DF v2 94.6; DFDC 86.4 | about 1.2 GB (estimate) | Better on DFDC, weaker licence position |
| [Self-Blended Images](https://github.com/mapooon/SelfBlendedImages) | [Non-commercial research only](https://github.com/mapooon/SelfBlendedImages/blob/master/LICENSE) | Celeb-DF 92.87; DFDC 71.96 (AUC level not stated) | not stated | Lighter (EfficientNet-B4); academic use only |
| [DeepfakeBench](https://github.com/SCLBD/DeepfakeBench) weights | Code CC BY-NC 4.0; weights not stated | per detector | varies | Useful for comparison experiments |

## Fully generated images
| Option | Licence | Accuracy | Size |
|---|---|---|---|
| [Community Forensics ViT-S](https://huggingface.co/OwensLab/commfor-model-384) | MIT | not stated on the pages read | about 90 MB (estimate) |

## Face comparison
| Option | Licence | Reported accuracy | Size | Note |
|---|---|---|---|---|
| [facenet-pytorch](https://github.com/timesler/facenet-pytorch), VGGFace2 weights | Code MIT; dataset terms not stated | LFW 0.9965 | 107 MB | **Recommended**: the library is already installed |
| [OpenCV SFace](https://github.com/opencv/opencv_zoo/tree/main/models/face_recognition_sface) | Apache 2.0 | 0.9940 (dataset not named) | not stated | Alternative with the clearest licence |
| [InsightFace buffalo_l](https://github.com/deepinsight/insightface) | Non-commercial research only | not checked | not checked | Not recommended |

LFW is an easy benchmark. It does not show how well a selfie matches an old ID photo, or whether error rates differ between groups of people.

## Not checked
- Licences of the training data (FaceForensics++, VGGFace2 and others).
- Accuracy on any labelled test set. Speed was measured afterwards; see TESTING_REPORT.md.
- The Effort detector's repository returned "not found".

## Next
Measure accuracy on a labelled test set. Research datasets usually need an access request from you.
