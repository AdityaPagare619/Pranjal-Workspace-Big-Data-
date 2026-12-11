"""Raw landing: download the pinned files and prove they are exactly the bytes we pinned."""
import os

import yaml
from huggingface_hub import hf_hub_download

from . import CONFIG_DIR
from .audit import sha256


def load_yaml(path):
    with open(path, encoding='utf-8') as handle:
        return yaml.safe_load(handle)


def pinned():
    """configs/dataset.yaml: repo, commit, and the expected size and SHA-256 of every file."""
    return load_yaml(CONFIG_DIR / 'dataset.yaml')


def remote(cfg, path):
    """A path read straight from Hugging Face, always at the pinned commit, never at main."""
    d = cfg['dataset']
    return f"hf://datasets/{d['repo_id']}@{d['revision']}/{path}"


def land(cfg, paths, raw_dir, run):
    """Download each path at the pinned commit into raw_dir and HARD-check its size and SHA-256.

    Returns {path: local file}. The raw layer is read only by staging and by source-level checks.
    """
    d = cfg['dataset']
    expected = {**cfg['files'], **cfg['contract_text']}
    local = {}
    for path in paths:
        got = hf_hub_download(d['repo_id'], path, repo_type='dataset', revision=d['revision'], local_dir=raw_dir)
        want = expected[path]
        size, digest = os.path.getsize(got), sha256(got)
        run.check(f'SRC-06/{path.split("/", 1)[1]}', 'HARD', 'landed file equals the pinned size and SHA-256',
                  f"{want['bytes']} {want['sha256']}", f'{size} {digest}',
                  size == want['bytes'] and digest == str(want['sha256']))
        local[path] = got
    return local
