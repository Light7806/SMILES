"""Package the pinned Apache-2.0 Vosk English model for the desktop installer."""
import hashlib
from pathlib import Path
import tarfile
import urllib.request
import zipfile

release = Path(__file__).resolve().parents[1] / "release"
release.mkdir(exist_ok=True)
model = "vosk-model-small-en-us-0.15"
source = release / (model + ".zip")
if not source.exists():
    urllib.request.urlretrieve("https://alphacephei.com/vosk/models/" + source.name, source)
if hashlib.sha256(source.read_bytes()).hexdigest() != "30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498":
    raise ValueError("Unexpected speech model checksum")
target = release / "model-en-us-0.15.tar.gz"
with zipfile.ZipFile(source) as archive, tarfile.open(target, "w:gz", compresslevel=2) as output:
    for entry in archive.infolist():
        member = tarfile.TarInfo("model/" + entry.filename.removeprefix(model + "/"))
        if entry.is_dir():
            member.type = tarfile.DIRTYPE
            member.mode = 0o755
            output.addfile(member)
            continue
        member.size = entry.file_size
        with archive.open(entry) as data:
            output.addfile(member, data)
