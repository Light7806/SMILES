"""Download and verify the pinned MIT Moonshine Tiny ONNX model for desktop."""
import hashlib
from pathlib import Path
import urllib.request

BASE_URL = "https://huggingface.co/onnx-community/moonshine-tiny-ONNX/resolve/main/"
FILES = {
    "config.json": "558e1e02069137c796ace1e50c48d8fe451f04a295929138e6bea885517f0edb",
    "generation_config.json": "f9b3f711b57be7def2e50a8942f64f36ee0a55fad5b84ff93a687b6c5bcc1d44",
    "preprocessor_config.json": "fa43a7017ef85cd1d0fba0d9aae77c8adb16990ae6f11115631f41ec5d8aa679",
    "tokenizer.json": "7b913404bdd039af4756783218af4440bc07fb7d6d8258d677e34f95b3ec416f",
    "tokenizer_config.json": "edaee394565d428ea98a663ae7209cdcfeefc5585c42d7a570ff7c986df2cd15",
    "onnx/encoder_model_quantized.onnx": "c6fc4b7bc5af75c0591fd157a1f3829b533d18e9769a888fd95a62e470dd4f4a",
    "onnx/decoder_model_merged_quantized.onnx": "eed87831c3a6103534aae7d47a5d485025c659a1323901513961c39fe8a1a367",
}

target_root = Path(__file__).resolve().parents[1] / "release" / "speech-model" / "moonshine-tiny-ONNX"

for rel_path, expected_sha in FILES.items():
    dest = target_root / rel_path
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest() == expected_sha:
        continue
    tmp = dest.with_suffix(dest.suffix + ".part")
    urllib.request.urlretrieve(BASE_URL + rel_path, tmp)
    digest = hashlib.sha256(tmp.read_bytes()).hexdigest()
    if digest != expected_sha:
        tmp.unlink(missing_ok=True)
        raise ValueError(f"Unexpected checksum for {rel_path}: {digest}")
    tmp.replace(dest)

print(f"Prepared verified Moonshine Tiny ONNX model at {target_root}")
