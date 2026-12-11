# Colab bootstrap (6 cells, top of every notebook)

Executed by Pranjal on Colab, 2026-12-11. He reported all six cells ran clean. The probe and smoke-test output has not been pasted into the log yet (open item in `STATUS.html`).

What it does: pins the engine (ADR-0002, proposed), clones this repo and records its commit, mounts Drive, loads `HF_TOKEN` from Colab Secrets, probes the runtime, and checks the pinned path by reading one parquet footer. It downloads no data.

```python
# Cell 1: pinned engine (ADR-0002)
%pip install -q duckdb==1.3.2 huggingface_hub==1.33.0 pyarrow pandas
```

```python
# Cell 2: clone the repo at its current commit, expose paths
import os, sys, subprocess
REPO_URL = "https://github.com/AdityaPagare619/Pranjal-Workspace-Big-Data-.git"
REPO_DIR = "/content/Pranjal-Workspace-Big-Data-"
if not os.path.isdir(os.path.join(REPO_DIR, ".git")):
    subprocess.run(["git", "clone", "--depth", "1", REPO_URL, REPO_DIR], check=True)
else:
    subprocess.run(["git", "-C", REPO_DIR, "pull", "--ff-only"], check=True)
EP = os.path.join(REPO_DIR, "E-P")
sys.path.insert(0, os.path.join(EP, "src"))   # step notebooks will `import ep` from here
CODE_COMMIT = subprocess.check_output(["git", "-C", REPO_DIR, "rev-parse", "HEAD"]).decode().strip()
print("E-P code at commit:", CODE_COMMIT)
```

```python
# Cell 3: persistent store on Drive
from google.colab import drive
drive.mount("/content/drive")
BASE = "/content/drive/MyDrive/zfrdl-ep"
for sub in ("staging", "features", "models"):
    os.makedirs(os.path.join(BASE, sub), exist_ok=True)
print("Drive store ready:", os.listdir(BASE))
```

```python
# Cell 4: token from Colab Secrets (never in code)
from google.colab import userdata
import huggingface_hub
HF_TOKEN = userdata.get("HF_TOKEN")
huggingface_hub.login(token=HF_TOKEN, add_to_git_credential=False)
print("HF authenticated:", bool(HF_TOKEN))
```

```python
# Cell 5: environment probe (our record of this runtime)
import duckdb, platform, shutil, json
def _mem(k):
    for line in open("/proc/meminfo"):
        if line.startswith(k + ":"): return round(int(line.split()[1]) / 1024**2, 1)
con = duckdb.connect()
con.execute("SET TimeZone='UTC'")
PROBE = {
    "python": sys.version.split()[0],
    "platform": platform.platform(),
    "duckdb": duckdb.__version__,
    "huggingface_hub": huggingface_hub.__version__,
    "cpu_count": os.cpu_count(),
    "ram_total_gb": _mem("MemTotal"),
    "ram_available_gb": _mem("MemAvailable"),
    "disk_free_gb": round(shutil.disk_usage("/content").free / 1024**3, 1),
    "sum_of_integer_type": con.execute("SELECT typeof(sum(1::INTEGER))").fetchone()[0],
    "duckdb_timezone": con.execute("SELECT current_setting('TimeZone')").fetchone()[0],
}
print(json.dumps(PROBE, indent=2))
```

```python
# Cell 6: connectivity smoke test, footer only, nothing downloaded
con.execute("INSTALL httpfs"); con.execute("LOAD httpfs")
con.execute("CREATE SECRET hf (TYPE huggingface, PROVIDER credential_chain)")
REV = "21d7284df2a9621c71f21bc4a1a30b7e8effb8dd"
p = f"hf://datasets/stanford-star/relbench-v1@{REV}/rel-stack/db/users.parquet"
n = con.execute(f"SELECT num_rows FROM parquet_file_metadata('{p}')").fetchone()[0]
print("users.parquet footer rows:", n, "| expected 333784 | match:", n == 333784)
```

Fallback for cell 6 if `parquet_file_metadata` errors: `con.execute(f"DESCRIBE SELECT * FROM read_parquet('{p}')").fetchdf()` should list 7 columns. Send the error back; don't patch it in Colab.
