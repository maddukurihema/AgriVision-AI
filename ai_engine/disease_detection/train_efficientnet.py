"""Reference PyTorch transfer-learning pipeline for PlantVillage EfficientNet-B0."""

from pathlib import Path
from typing import Tuple


def build_efficientnet_classifier(num_classes: int = 38):
    """Build an EfficientNet-B0 transfer-learning classifier when torch/torchvision are installed."""
    import torch.nn as nn
    from torchvision import models

    weights = models.EfficientNet_B0_Weights.IMAGENET1K_V1
    model = models.efficientnet_b0(weights=weights)
    for param in model.features.parameters():
        param.requires_grad = False

    in_features = model.classifier[1].in_features
    model.classifier[1] = nn.Sequential(
        nn.Dropout(p=0.3),
        nn.Linear(in_features, num_classes),
    )
    return model, weights.transforms()


def predict_with_uncertainty(
    model,
    image_tensor,
    class_names: list[str],
    uncertainty_threshold: float = 0.70,
) -> Tuple[str, float, bool]:
    """Run calibrated inference and flag predictions below the confidence threshold."""
    import torch

    model.eval()
    with torch.no_grad():
        logits = model(image_tensor.unsqueeze(0))
        probs = torch.softmax(logits, dim=1).squeeze(0)
        confidence, idx = torch.max(probs, dim=0)

    conf_val = float(confidence.item())
    return class_names[int(idx.item())], round(conf_val * 100.0, 2), conf_val < uncertainty_threshold


if __name__ == "__main__":
    print(f"Reference module ready at {Path(__file__).name}; attach PlantVillage DataLoader to train.")
