"""Reference Grad-CAM explainability module for CNN leaf pathology models."""


def compute_gradcam_heatmap(model, target_layer, input_tensor, target_class: int | None = None):
    """Compute normalized Grad-CAM activation map for the target convolutional layer."""
    import numpy as np
    import torch
    import torch.nn.functional as F

    activations = []
    gradients = []

    def forward_hook(_module, _inp, out):
        activations.append(out.detach())

    def backward_hook(_module, _grad_in, grad_out):
        gradients.append(grad_out[0].detach())

    h_fwd = target_layer.register_forward_hook(forward_hook)
    h_bwd = target_layer.register_full_backward_hook(backward_hook)

    try:
        model.zero_grad()
        logits = model(input_tensor.unsqueeze(0))
        if target_class is None:
            target_class = int(torch.argmax(logits, dim=1).item())

        score = logits[0, target_class]
        score.backward()

        act = activations[0][0]
        grad = gradients[0][0]
        weights = grad.mean(dim=(1, 2), keepdim=True)
        cam = torch.relu((weights * act).sum(dim=0))
        cam = F.interpolate(
            cam.unsqueeze(0).unsqueeze(0),
            size=input_tensor.shape[-2:],
            mode="bilinear",
            align_corners=False,
        ).squeeze()
        cam_np = cam.cpu().numpy()
        denom = float(cam_np.max() - cam_np.min()) + 1e-8
        return ((cam_np - cam_np.min()) / denom).astype(np.float32)
    finally:
        h_fwd.remove()
        h_bwd.remove()
