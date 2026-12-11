/* E-P Engineering Console: the single data file behind docs/pipeline.html.
   Maintain this file, not the HTML. Every number must come from a run (see WORKFLOW.md) or a cited source.
   Status values: done · now · next · todo · open · block                                      */
(function () {
  var P1 = '../phases/phase_1_source_and_task_lock/';
  var S11 = P1 + 'layer_1_contract_and_source_lock/step_1_1_source_lock_and_inventory/';
  var S12 = P1 + 'layer_2_staging_and_first_profile/step_1_2_task_facts/';

  window.EP_DATA = {
    meta: {
      title: "E-P Engineering Console",
      project: "ZFRDL · conventional SQL + tabular-ML route",
      db: "RelBench v1 · rel-stack (Cross Validated)",
      task: "user-engagement · 91-day horizon",
      commit: "21d7284d",
      owner: "Pranjal (E-P)",
      updated: "2026-12-11",
      now: "Phase 1 · layer 2 · pieces 1–2 verified · evidence run 1.3a written, waiting for you to run it"
    },

    positioning: "users has no behavioural columns, so every signal about returning in 91 days lives in the event tables and their timing. That is why this task shows RelBench's largest gap (raw LightGBM 63.39 vs GNN 90.59 test AUROC). E-P measures how much of that gap disciplined, time-safe SQL recovers, which signals do it, what it costs, and keeps the comparison leakage-safe.",

    headline: {
      name: "Gap closed",
      formula: "(AUROC EP-OWN − AUROC EP-RAW) ÷ (AUROC GNN − AUROC EP-RAW)",
      note: "GNN = E-A's measured result on the same examples. The published 90.59 is context, not the denominator."
    },

    objectives: [
      { id: "O1", title: "Conventional frontier", q: "How far do EP-RAW → EP-REF → EP-OWN get on the pinned snapshot?", evidence: "Aligned predictions · ≥ 3 seeds · frozen test · gap-closed ratio", layers: "6–7", status: "todo" },
      { id: "O2", title: "Mechanism", q: "Which relational signals close the gap?", evidence: "Ablation ladder: user-only → recency → frequency → cadence → 2-hop → neighbours", layers: "4–7", status: "todo" },
      { id: "O3", title: "Full cost", q: "What does it cost to build, extend and refresh?", evidence: "Effort on the paper's 5 steps · user-badge as task 2 · cold/warm · snapshot refresh", layers: "all", status: "now" },
      { id: "O4", title: "Leakage & provenance", q: "Is every number trustworthy?", evidence: "Pinned bytes · reproduced labels · strict < audits · test-label guard", layers: "1–5", status: "now" }
    ],

    established: [
      { claim: "GNN ≫ raw-table LightGBM on this task", value: "test 90.59 ± 0.09 vs 63.39 ± 0.26", use: "EP-RAW is a calibration anchor (~63–65)", cls: "published" },
      { claim: "RDL matches or beats an expert on 11 of 15 node tasks", value: "per-task values only in a figure", use: "Our EP-REF / EP-OWN numbers are new evidence", cls: "published" },
      { claim: "Marginal effort 12.3 h → ~0.5 h; 878 → 56 lines", value: "excludes reusable code on both sides", use: "We log platform vs marginal effort", cls: "published" },
      { claim: "Class balance", value: "train 5.0% · val 2.81% positive", use: "AUPRC mandatory; accuracy banned (our run 1.2a reproduces both)", cls: "published" },
      { claim: "Upstream removed every current-state column as leakage", value: "Score, Reputation, ViewCount, AcceptedAnswerId…", use: "Explains why EP-RAW is weak by construction", cls: "upstream" },
      { claim: "Graph gains depend on structure", value: "adaptive sampling −8.3% on post-post-related", use: "We test mechanism, not 'graphs win'", cls: "vendor" }
    ],

    lanes: {
      ep: ["Lock & stage", "Profile & quality", "EDA for the ablation", "Time-safe SQL features", "Model ladder", "Cost & effort"],
      shared: ["Pinned snapshot 21d7284d", "Task rows (user, seed)", "91-day labels", "Official splits", "roc_auc evaluator", "Strict < cutoff"],
      ea: ["Schema registry", "Integrity", "Nodes & edges", "Temporal view", "Sampling + GraphSAGE", "Audit packet"]
    },

    layers: [
      { n: 1, name: "Contract & source lock", status: "open", note: "1.1 done · ADR-0001 still needs E-A" },
      { n: 2, name: "Staging & first profile", status: "now", note: "1.2 run valid · PR-002 pending · 1.3 proposed: stage + integrity + labels" },
      { n: 3, name: "Schema & quality", status: "todo", note: "gate G1" },
      { n: 4, name: "EDA & analytics", status: "todo", note: "designed around O2" },
      { n: 5, name: "Time-safe SQL features", status: "todo", note: "gate G2" },
      { n: 6, name: "Model ladder", status: "todo", note: "EP-RAW · EP-REF · EP-OWN" },
      { n: 7, name: "Error analysis", status: "todo", note: "gate G3" },
      { n: 8, name: "Benchmarks & effort", status: "todo", note: "gate G4" }
    ],

    steps: [
      { id: "1.1", layer: 1, title: "Source lock + inventory", status: "done",
        q: "Are the remote files exactly our pinned commit, and what exactly is in the database?",
        why: ["If the bytes differ, every later number describes another dataset, so hashes run first as HARD checks.", "Row counts, columns and types are the base facts everything reconciles to.", "Our documents disagreed; the data settled it."],
        reads: ["HF file listing at the commit (sizes + LFS SHA-256)", "2 manifests + 2 STATS tables, hashed", "Parquet footers of 7 tables + 3 task files (a few MB)"],
        never: ["Row values", "Test labels", "Anything on the laptop"],
        checks: ["44 HARD pass: SRC-01..04, SCH-00..03, TSK-01", "23 CLAIM: 16 pass, 7 mismatch (HYPOTHESIS.MD)"],
        outputs: ["checks · inventories · STATS rows · _SUCCESS.json", "Facts byte-identical across runs 1.1a and 1.1b"],
        feeds: ["ERD + data dictionary v0", "ADR-0001 horizon", "D4 staging evidence"],
        links: [{ t: "PR-001", h: S11 + "PR-001_step-1.1_source-lock-and-inventory.md" }, { t: "Run log", h: S11 + "runs/RUN_LOG.md" }, { t: "Run 1.1b", h: S11 + "runs/run_1_1b/_SUCCESS.json" }, { t: "Figures", h: S11 + "figures/README.md" }, { t: "Notebook", h: S11 + "step_1_1_source_lock_and_inventory.ipynb" }] },
      { id: "1.2", layer: 2, title: "Task file facts", status: "now",
        q: "What is one task row, and what does the population look like over time?",
        why: ["(OwnerUserId, timestamp) is the grain of every feature table and the alignment key with E-A.", "Seed spacing, population growth and the prevalence drift decide validation, metrics and calibration."],
        reads: ["train + val: all 3 columns, downloaded and hash-checked (≈ 4 MB)", "test: OwnerUserId + timestamp only (remote projection)", "users: Id + CreationDate (remote projection)"],
        never: ["test contribution: D3-01 proves it was not loaded"],
        checks: ["23 HARD pass: key unique · no nulls · no orphans · labels 0/1 · split dates", "10 CLAIM: 9 pass · CLM-17 mismatch = our wrong definition (STATS counts train ∪ val)"],
        outputs: ["46 train seeds 91 d apart · population cumulative · prevalence 34.4% → 3.0% (denominator effect)", "Positives = paper (68,020 · 2,411) · #402 rows 1,613 / 13 / 0", "6 output-format defects logged (OD-1…OD-6), fixed by the output contract"],
        feeds: ["Feature grain (layer 5)", "Validation, metric and calibration policy (layer 6)", "Label reproduction (step 1.3)"],
        links: [{ t: "PR-002 (waiting for you)", h: S12 + "PR-002_step-1.2_task-facts.md" }, { t: "Run log", h: S12 + "runs/RUN_LOG.md" }, { t: "Run 1.2a", h: S12 + "runs/run_1_2a/_SUCCESS.json" }, { t: "Notebook", h: S12 + "step_1_2_task_facts.ipynb" }] },
      { id: "1.3", layer: 2, title: "Stage, integrity and label reproduction", status: "next",
        q: "Can we trust the joins, the clocks and our reading of the label?",
        why: ["Proposal (PR-002 §10): stage the key, time and code columns once to Drive, then answer 1.3 and 1.4 in one run that closes Phase 1.", "A duplicate PK or an orphan FK silently multiplies or drops rows in every later join.", "Reproducing the shipped labels with the manifest SQL proves we understand the label and settles ADR-0001 with data."],
        reads: ["Key, time and code columns of all 7 tables (≈ 75 MB), once", "Task keys; test without its label column"],
        never: ["Text columns", "Test labels: membership is checked from keys only; the test label window is never computed"],
        checks: ["PK nulls/duplicates · 11 FKs: matched / orphan / null · fan-out p50/p95/p99/max", "Ids in creation order (A18) · code values · votes.UserId by VoteTypeId · ParentId vs PostTypeId", "Time min/max per column · data reach 2021-04-02 · date-only votes · events before the account (A19)", "Manifest SQL at 91 days = shipped train/val labels, row for row"],
        outputs: ["Staged snapshot + hash manifest on Drive", "Integrity and label-reproduction report"],
        feeds: ["Gate G0 · ADR-0001 accepted", "Quality report (layer 3)"],
        links: [] },
      { id: "1.4", layer: 2, title: "Reproduce train/val labels (folds into 1.3 if the merge is approved)", status: "todo",
        q: "Does the manifest SQL with 91 days reproduce the shipped labels?",
        why: ["Confirms ADR-0001 with data.", "Proves we understand the label exactly.", "Explains the #402 rows instead of guessing."],
        reads: ["Key and time columns of posts, votes, comments, users"],
        never: ["Test labels: test membership is checked without them"],
        checks: ["Row and label equality on train/val at 91 days"],
        outputs: ["Label reproduction report"],
        feeds: ["Gate G0 · ADR-0001 accepted"],
        links: [] },
      { id: "G0", layer: 2, title: "Phase 1 gate review", status: "todo",
        q: "Is the dataset and task lock complete?",
        why: ["The seven exit items in the phase contract, checked together."],
        reads: [], never: [], checks: ["Every register row VERIFIED, FINDING or DEFERRED with a reason"], outputs: ["GATE_G0.md closing Phase 1"], feeds: ["Layer 3"], links: [{ t: "Phase 1 contract", h: P1 + "PHASE_CONTRACT.md" }] },
      { id: "L3", layer: 3, title: "Quality report & cleaning ledger", status: "todo",
        q: "Which defects are real, what do they mean, and how is each treated?",
        why: ["Nulls carry six different meanings here; none is 'zero' by default.", "Population, label or time decisions are JOINT with E-A; representation decisions stay route-local."],
        reads: [], never: ["DROP DUPLICATES to hide a join bug"], checks: ["Ledger row per rule: evidence, before/after counts, test"], outputs: ["quality_report.md · cleaning_ledger.csv"], feeds: ["Gate G1"], links: [] },
      { id: "L4", layer: 4, title: "EDA for the ablation families", status: "todo",
        q: "What does activity look like, with the right denominators?",
        why: ["The EDA is designed to inform the O2 ablation families, not to decorate.", "Retention by cohort, inter-event gaps, active → dormant → returning transitions, who-answers-whom in SQL."], reads: [], never: ["Charts without a denominator"], checks: ["Unit, window, denominator and censoring stated on every chart"], outputs: ["analytics_report.md"], feeds: ["Feature ideas for layer 5"], links: [] },
      { id: "L5", layer: 5, title: "Time-safe SQL features", status: "todo",
        q: "One row per (user, seed), built only from what was knowable before the seed.",
        why: ["Filter before aggregating; aggregate each child separately; join only tables unique at the grain.", "An entity attribute is usable at seed t only if the entity existed at t (PR-002 §7)."], reads: [], never: ["Labels or future events inside features"], checks: ["Key set equals the task split · boundary fixtures (< seed) · deterministic hashes"], outputs: ["sql/03_features · feature register"], feeds: ["Gate G2"], links: [] },
      { id: "L6", layer: 6, title: "Model ladder", status: "todo",
        q: "How strong can a fair conventional model get?",
        why: ["Dummy → Logistic → RF → EP-RAW → EP-REF → EP-OWN; train-only fitting, validation-only tuning, one test run.", "Calibrate on val: train prevalence 5.00% vs val 2.81%."], reads: [], never: ["Tuning on test"], checks: ["Seeds recorded · AUROC + AUPRC + calibration · paired bootstrap by user"], outputs: ["Experiment register · model cards · predictions in the shared schema"], feeds: ["Gap-closed ratio"], links: [] },
      { id: "L7", layer: 7, title: "Error analysis", status: "todo",
        q: "Where does the model fail, and why?", why: ["False positives/negatives by tenure, activity and cohort; ablation by family."], reads: [], never: ["Causal language for importances"], checks: ["Group sizes shown"], outputs: ["Error report"], feeds: ["Gate G3"], links: [] },
      { id: "L8", layer: 8, title: "Benchmarks & effort", status: "todo",
        q: "What does the conventional route cost, end to end?", why: ["Stage timings, cold vs warm, EXPLAIN ANALYZE, peak RAM, effort log, user-badge reuse, snapshot refresh."], reads: [], never: ["Vendor numbers as our evidence"], checks: ["Growth curves measured, not extrapolated"], outputs: ["Benchmark report"], feeds: ["Gate G4"], links: [] }
    ],

    decisions: [
      { id: "D1", text: "Pin commit 21d7284d", status: "done", note: "Verified by run 1.1b" },
      { id: "D2", text: "Horizon = 91 days", status: "open", note: "ADR-0001 proposed · JOINT with E-A · seed spacing confirmed by run 1.2a; labels reproduced in 1.3" },
      { id: "D3", text: "Never read test labels", status: "done", note: "HARD check D3-01 since step 1.2" },
      { id: "D4", text: "How Colab reads the data", status: "open", note: "Proposal: stage key/time/code columns to Drive once (≈ 75 MB), then read locally (PR-002 §10)" },
      { id: "D5", text: "Repo home + how outputs come back", status: "open", note: "Proposal: GitHub for code (public?), Drive for artefacts, small zips for reports" },
      { id: "OBJ", text: "Objectives & positioning v1", status: "done", note: "Accepted 2026-12-10" },
      { id: "ADR-0001", text: "Task horizon 91 days", status: "open", note: "Needs Aditya's review" },
      { id: "P2", text: "Pin duckdb 1.3.2 + huggingface_hub 1.33.0", status: "open", note: "Used since run 1.2a; ADR-0002 when approved" },
      { id: "WF", text: "WORKFLOW.md v1: phase → layer → step pattern + output contract", status: "open", note: "Proposed 2026-12-11; steps 1.1–1.2 already re-filed" },
      { id: "FAST", text: "Fast approach: stage once · merge 1.3 + 1.4 · SQL in files · thin slice · leaner papers", status: "open", note: "PR-002 §10" }
    ],

    findings: [
      { id: "F1", text: "Horizon is 91 days; '2 years' in our docs and the upstream README is stale", status: "open", tag: "ADR-0001" },
      { id: "F2", text: "HYPOTHESIS.MD is wrong on all 7 row counts", status: "done", tag: "1.1" },
      { id: "F3", text: "relbench#402: population SQL does not check the account creation date (size: F19)", status: "open", tag: "1.3 cause" },
      { id: "F4", text: "No Score, ViewCount, Reputation or AcceptedAnswerId in this snapshot (cause: F23)", status: "done", tag: "1.1" },
      { id: "F5", text: "votes.UserId is 99.6% null: engagement ≈ posts + comments", status: "open", tag: "1.3" },
      { id: "F6", text: "test.parquet physically contains the labels", status: "done", tag: "guard" },
      { id: "F7", text: "All timestamps are naive (no timezone)", status: "open", tag: "UTC ADR" },
      { id: "F8", text: "Null FKs probably mean 'parent absent', not orphan", status: "open", tag: "1.3" },
      { id: "F9", text: "votes.CreationDate looks date-only (0.034 bytes/row)", status: "open", tag: "1.3" },
      { id: "F10", text: "Text is 92.4% of bytes; Phase 1 needs 75 MB", status: "done", tag: "D4" },
      { id: "F11", text: "No behavioural numeric columns: EP-RAW is capped by construction", status: "done", tag: "O1" },
      { id: "F12", text: "~74% of accounts never enter the task population", status: "open", tag: "1.3" },
      { id: "F13", text: "Site is Cross Validated (paper: 'stats-exchange')", status: "done", tag: "paper" },
      { id: "F14", text: "Upstream dropped all-NaN users.ProfileImageUrl (4ad3eaf); labels only reordered since", status: "done", tag: "git" },
      { id: "F15", text: "Task split sizes and positives equal the paper's exactly", status: "done", tag: "paper" },
      { id: "F16", text: "Population is cumulative: train ⊆ val ⊆ test users", status: "done", tag: "1.2" },
      { id: "F17", text: "Prevalence 34.4% → 3.0% is a denominator effect: positives flat at 2,353–2,742 per seed since 2017", status: "done", tag: "layer 4" },
      { id: "F18", text: "Seeds = val − k·91 d, k = 1…46, exactly as upstream code generates them", status: "done", tag: "1.2" },
      { id: "F19", text: "#402 rows: train 1,613 (0.119%), val 13, test 0 by construction", status: "done", tag: "1.3 cause" },
      { id: "F20", text: "STATS overlap 97.39% = train ∪ val; train only = 94.774%", status: "done", tag: "1.2" },
      { id: "F21", text: "Repeated measures: 16.3 rows per train user; resample users, split by time", status: "done", tag: "layer 6" },
      { id: "F22", text: "Prevalence shift (train 5.00% vs val 2.81%): calibrate and pick thresholds on val", status: "done", tag: "layer 6" },
      { id: "F23", text: "Upstream removed every current-state column as 'time leakage' (provenance/stack.py)", status: "done", tag: "upstream" },
      { id: "F24", text: "The Hugging Face files hold data into 2023: 19.7–25.6% of every table is dated after the 2021-01-01 cutoff (prediction was 2–4%). A loader that skips the cutoff leaks ~2 years of future. Tell E-A.", status: "done", tag: "1.3 piece 2" },
      { id: "F25", text: "Accounts start 2010-07-19; posts, comments, votes start 2009-02-02: ~17 months of content predate the first account (likely cause of #402 and the 6–10-user early seeds)", status: "open", tag: "run 1.3a FK check" },
      { id: "F26", text: "Vote times are first and last exactly midnight: dates only", status: "open", tag: "run 1.3a VOT-02" },
      { id: "F27", text: "Staged structure is 34.3 MB (+1.5 MB task files); raw landing takes 21 s: compute is not the constraint here", status: "done", tag: "1.3 pieces 1–2" },
      { id: "F28", text: "Staged total 4,247,264 rows = the row count the RelBench paper reports: our cutoff reproduces RelBench's database", status: "done", tag: "1.3 piece 2" }
    ],

    anomalies: [
      { id: "A1", obs: "users.AccountId stored as DOUBLE, 16 nulls", hyp: "integer id became float because of nulls", step: "1.3" },
      { id: "A3", obs: "votes.UserId 99.6% null", hyp: "voters hidden except favourites and bounties", step: "1.3" },
      { id: "A4", obs: "votes.PostId 8.6% null", hyp: "votes on posts absent from the dump", step: "1.3" },
      { id: "A6", obs: "Title nulls = Tags nulls = 206,192", hyp: "both exist only on questions", step: "1.3" },
      { id: "A9", obs: "12,782 commenter names vs 12,775 null UserId", hyp: "name is the fallback for deleted users", step: "1.3" },
      { id: "A10", obs: "≥ 62,916 postHistory rows with no user and no name", hyp: "system or Community events", step: "1.3" },
      { id: "A12", obs: "votes.CreationDate 0.034 bytes/row", hyp: "dates only (midnight)", step: "1.3" },
      { id: "A13", obs: "repeated exact timestamps in postHistory and badges", hyp: "multi-row revisions; batch awards", step: "1.3" },
      { id: "A14", obs: "users file lacks pandas metadata", hyp: "rewritten in commit 4ad3eaf (resolved)", step: "done" },
      { id: "A17", obs: "data starts 2009-02-02; seeds before 2010-10 hold 6–10 users", hyp: "content migrated into Cross Validated, which opened in mid-2010", step: "1.3" },
      { id: "A18", obs: "users.Id: 333,784 distinct, non-null", hyp: "Ids assigned 0…n−1 in CreationDate order by upstream re-indexing; no user −1", step: "1.3" },
      { id: "A19", obs: "1,626 task rows from accounts created after their seed", hyp: "events dated before the account (migration, merged accounts)", step: "1.3" }
    ],

    register: [
      ["V01", "Pinned commit resolves", "done"], ["V02", "10 parquet hashes", "done"], ["V03", "Manifest hashes", "done"], ["V04", "Licence, site, metric", "done"],
      ["V05", "7 manifest tables", "done"], ["V06", "Declared keys exist", "done"], ["V07", "50 columns", "done"], ["V08", "Exact row counts", "done"],
      ["V09", "Types & timezone", "done"], ["V10", "Null counts (scan)", "open"], ["V11", "PK unique and non-null (all 7 tables, piece 2)", "done"], ["V12", "FK orphans & fan-out", "todo"],
      ["V13", "User −1, Id origin", "todo"], ["V14", "votes.UserId by type", "todo"], ["V15", "Code values", "todo"], ["V16", "ParentId on answers", "todo"],
      ["V17", "Time ranges (upstream implies ≥ 2021-04-02)", "open"], ["V18", "Events before account", "todo"], ["V19", "Task columns", "done"], ["V20", "Seeds & spacing", "done"],
      ["V21", "Key uniqueness", "done"], ["V22", "Task users exist", "done"], ["V23", "Split dates", "done"], ["V24", "Label rate train/val", "done"],
      ["V25", "Label reproduction", "todo"], ["V26", "#402 size", "done"], ["V27", "Date-only votes", "todo"], ["V28", "Null FK meaning", "todo"]
    ],

    runs: [
      { id: "1.2a", when: "2026-12-10 18:23 UTC", status: "done", summary: "VALID · 23/23 HARD · 1 min 29 s · DuckDB 1.3.2 pinned · CLM-17 was our definition · 6 format defects logged", path: S12 + "runs/RUN_LOG.md" },
      { id: "1.1b", when: "2026-12-10 16:18 UTC", status: "done", summary: "VALID · 44/44 HARD · 4 min 20 s · DuckDB 1.3.2 · facts identical to 1.1a", path: S11 + "runs/RUN_LOG.md" },
      { id: "1.1a", when: "2026-12-10 15:50 UTC", status: "block", summary: "INVALID: SRC-03 relabelled after our CRLF hashing error; kept as evidence", path: S11 + "runs/run_1_1a__audit_invalid/" }
    ],

    docs: [
      { t: "Workflow standard v1 (proposed)", h: "../WORKFLOW.md", g: "Direction" },
      { t: "Objectives & positioning v1", h: "ep_objectives_positioning_v1.md", g: "Direction" },
      { t: "Phase 1 contract", h: P1 + "PHASE_CONTRACT.md", g: "Direction" },
      { t: "PR-001 · step 1.1", h: S11 + "PR-001_step-1.1_source-lock-and-inventory.md", g: "Evidence" },
      { t: "PR-002 · step 1.2 (proposed)", h: S12 + "PR-002_step-1.2_task-facts.md", g: "Evidence" },
      { t: "Run log · step 1.1", h: S11 + "runs/RUN_LOG.md", g: "Evidence" },
      { t: "Run log · step 1.2", h: S12 + "runs/RUN_LOG.md", g: "Evidence" },
      { t: "Step 1.1 figures", h: S11 + "figures/README.md", g: "Evidence" },
      { t: "Database understanding", h: "database_understanding.md", g: "Knowledge" },
      { t: "Data dictionary v0", h: "data_dictionary_v0.csv", g: "Knowledge" },
      { t: "Verification register", h: "verification_register.md", g: "Knowledge" },
      { t: "ADR-0001 · horizon (JOINT)", h: "adr/0001-task-horizon-91-days.md", g: "Decisions" },
      { t: "Companion log", h: "companion_log.md", g: "Decisions" },
      { t: "Migration 2026-12-11", h: "migration_2026-12-11.md", g: "Decisions" },
      { t: "Dataset pin", h: "../configs/dataset.yaml", g: "Config" },
      { t: "Shared CONTRACT.md", h: "../../Docs/CONTRACT/CONTRACT.md", g: "Config" }
    ],

    figures: [
      { t: "1.1 · ER diagram", src: S11 + "figures/fig_01_erd_verified.svg", w: 1280, h: 990, cap: "Hand-drawn from run 1.1b values. Hover for counts." },
      { t: "1.1 · Null profile", src: S11 + "figures/fig_02_null_profile.svg", w: 960, h: 720, cap: "Hand-drawn from run 1.1b values. Hover for counts." },
      { t: "1.1 · Storage map", src: S11 + "figures/fig_03_storage_map.svg", w: 960, h: 560, cap: "Hand-drawn from run 1.1b values. Hover for counts." },
      { t: "1.1 · Task timeline", src: S11 + "figures/fig_04_task_timeline.svg", w: 960, h: 430, cap: "Hand-drawn from run 1.1b values and the manifests." },
      { t: "1.2 · Population per seed", src: S12 + "runs/run_1_2a/figures/fig_01_population_per_seed.svg", w: 792, h: 302, cap: "Drawn by the run 1.2a notebook from seeds.csv: users carried from the previous seed vs new." },
      { t: "1.2 · Prevalence per seed", src: S12 + "runs/run_1_2a/figures/fig_02_prevalence_per_seed.svg", w: 792, h: 274, cap: "Drawn by the run 1.2a notebook. Test is withheld by rule D3." }
    ],

    step11: {
      kpis: [
        { k: "Tables", v: "7" }, { k: "Columns", v: "50" }, { k: "Rows", v: "5,399,818" },
        { k: "Storage", v: "995.3 MB" }, { k: "HARD checks", v: "44 / 44" }, { k: "Task rows", v: "1,360,850 · 85,838 · 88,137" }
      ],
      tables: [
        { name: "users", grain: "one account", rows: 333784, cols: 7, mb: 19.5, fks: "—", time: "CreationDate" },
        { name: "posts", grain: "one question, answer or other post", rows: 415913, cols: 10, mb: 296.7, fks: "OwnerUserId→users · ParentId→posts", time: "CreationDate" },
        { name: "comments", grain: "one comment on a post", rows: 794597, cols: 7, mb: 121.3, fks: "PostId→posts · UserId→users", time: "CreationDate" },
        { name: "votes", grain: "one vote on a post", rows: 1673836, cols: 5, mb: 13.0, fks: "PostId→posts · UserId→users", time: "CreationDate" },
        { name: "badges", grain: "one badge award", rows: 590833, cols: 6, mb: 9.1, fks: "UserId→users", time: "Date" },
        { name: "postLinks", grain: "one post-to-post link", rows: 103969, cols: 5, mb: 2.2, fks: "PostId→posts · RelatedPostId→posts", time: "CreationDate" },
        { name: "postHistory", grain: "one revision row or post event", rows: 1486886, cols: 10, mb: 533.6, fks: "PostId→posts · UserId→users", time: "CreationDate" }
      ],
      fks: [
        { rel: "comments.PostId → posts", nulls: 0, pct: 0 }, { rel: "badges.UserId → users", nulls: 0, pct: 0 }, { rel: "postHistory.PostId → posts", nulls: 0, pct: 0 },
        { rel: "posts.OwnerUserId → users", nulls: 6014, pct: 1.446 }, { rel: "comments.UserId → users", nulls: 12775, pct: 1.608 }, { rel: "postLinks.RelatedPostId → posts", nulls: 2314, pct: 2.226 },
        { rel: "postHistory.UserId → users", nulls: 92119, pct: 6.195 }, { rel: "votes.PostId → posts", nulls: 144022, pct: 8.604 }, { rel: "postLinks.PostId → posts", nulls: 20524, pct: 19.740 },
        { rel: "posts.ParentId → posts", nulls: 212669, pct: 51.133 }, { rel: "votes.UserId → users", nulls: 1667079, pct: 99.596 }
      ],
      nullable: [
        ["votes.UserId", 1667079, 99.596, "anonymised"], ["comments.UserDisplayName", 781815, 98.391, "fallback copy"], ["postHistory.UserDisplayName", 1457683, 98.036, "fallback copy"],
        ["posts.OwnerDisplayName", 405711, 97.547, "fallback copy"], ["users.WebsiteUrl", 300714, 90.092, "not provided"], ["users.AboutMe", 273176, 81.842, "not provided"],
        ["users.Location", 247326, 74.098, "not provided"], ["postHistory.Comment", 915262, 61.556, "optional payload"], ["posts.ParentId", 212669, 51.133, "structural"],
        ["posts.Title", 206192, 49.576, "structural"], ["posts.Tags", 206192, 49.576, "structural"], ["postLinks.PostId", 20524, 19.740, "parent absent?"],
        ["postHistory.Text", 154966, 10.422, "optional payload"], ["postHistory.ContentLicense", 154467, 10.389, "optional payload"], ["votes.PostId", 144022, 8.604, "parent absent?"],
        ["postHistory.UserId", 92119, 6.195, "parent absent?"], ["postLinks.RelatedPostId", 2314, 2.226, "parent absent?"], ["comments.UserId", 12775, 1.608, "parent absent?"],
        ["posts.OwnerUserId", 6014, 1.446, "parent absent?"], ["posts.Body", 536, 0.129, "unexplained"], ["users.DisplayName", 23, 0.007, "unexplained"], ["users.AccountId", 16, 0.005, "unexplained"]
      ]
    },

    /* run 1.2a · seeds.csv. Row: [seed, split, users, new at this seed, positives (null = withheld by D3)].
       The first seed's new-user count is blank in the CSV (defect OD-3); every user is new there, so it is 6. */
    step12: {
      kpis: [
        { k: "HARD checks", v: "23 / 23" }, { k: "Train rows", v: "1,360,850" }, { k: "Train users", v: "83,531" },
        { k: "Seeds", v: "46 + val + test · 91 d" }, { k: "Positives", v: "68,020 · 2,411" }, { k: "#402 rows", v: "1,613 · 13 · 0" }
      ],
      seeds: [
        ["2009-04-16", "train", 6, 6, 0], ["2009-07-16", "train", 6, 0, 0], ["2009-10-15", "train", 6, 0, 0], ["2010-01-14", "train", 7, 1, 0],
        ["2010-04-15", "train", 7, 0, 0], ["2010-07-15", "train", 10, 3, 4], ["2010-10-14", "train", 517, 507, 178], ["2011-01-13", "train", 839, 322, 249],
        ["2011-04-14", "train", 1329, 490, 356], ["2011-07-14", "train", 1908, 579, 414], ["2011-10-13", "train", 2575, 667, 442], ["2012-01-12", "train", 3364, 789, 578],
        ["2012-04-12", "train", 4388, 1024, 645], ["2012-07-12", "train", 5367, 979, 700], ["2012-10-11", "train", 6518, 1151, 764], ["2013-01-10", "train", 7808, 1290, 887],
        ["2013-04-11", "train", 9415, 1607, 919], ["2013-07-11", "train", 11050, 1635, 1037], ["2013-10-10", "train", 12654, 1604, 1046], ["2014-01-09", "train", 14256, 1602, 1357],
        ["2014-04-10", "train", 16408, 2152, 1464], ["2014-07-10", "train", 18543, 2135, 1479], ["2014-10-09", "train", 20657, 2114, 1548], ["2015-01-08", "train", 22805, 2148, 1807],
        ["2015-04-09", "train", 25233, 2428, 1856], ["2015-07-09", "train", 27883, 2650, 1845], ["2015-10-08", "train", 30543, 2660, 1921], ["2016-01-07", "train", 33071, 2528, 2081],
        ["2016-04-07", "train", 35800, 2729, 2114], ["2016-07-07", "train", 38564, 2764, 2190], ["2016-10-06", "train", 41417, 2853, 2338], ["2017-01-05", "train", 44629, 3212, 2597],
        ["2017-04-06", "train", 47849, 3220, 2531], ["2017-07-06", "train", 50989, 3140, 2516], ["2017-10-05", "train", 53785, 2796, 2397], ["2018-01-04", "train", 56461, 2676, 2541],
        ["2018-04-05", "train", 59250, 2789, 2698], ["2018-07-05", "train", 62236, 2986, 2466], ["2018-10-04", "train", 64782, 2546, 2438], ["2019-01-03", "train", 67270, 2488, 2663],
        ["2019-04-04", "train", 70351, 3081, 2390], ["2019-07-04", "train", 73077, 2726, 2390], ["2019-10-03", "train", 75412, 2335, 2353], ["2020-01-02", "train", 77850, 2438, 2544],
        ["2020-04-02", "train", 80424, 2574, 2742], ["2020-07-02", "train", 83531, 3107, 2535], ["2020-10-01", "val", 85838, 2307, 2411], ["2021-01-01", "test", 88137, 2299, null]
      ]
    }
  };
})();
