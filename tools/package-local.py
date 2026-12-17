"""Build the evaluator's offline workbench from an allowlist of public/demo files."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
output = root / "downloads" / "cida-local.zip"
output.parent.mkdir(exist_ok=True)
files = [root / name for name in (
    "index.html", "echo-game.html", "system.html", "api.mjs", "server.mjs",
    "package.json", "本机启动说明.txt",
)]
for pattern in ("*.css", "*.js", "engine/*.mjs", "engine/*.js", "assets/**/*", "boards/**/*"):
    files.extend(path for path in root.glob(pattern)
                 if path.is_file() and not any(part.startswith(".") for part in path.relative_to(root).parts))

with ZipFile(output.with_suffix(".tmp"), "w", ZIP_DEFLATED) as archive:
    for path in sorted(set(files)):
        if path.name == "site-config.js":
            archive.writestr("site-config.js", 'window.CIDA_API_ORIGIN = "";\n')
        else:
            archive.write(path, path.relative_to(root))
output.with_suffix(".tmp").replace(output)
