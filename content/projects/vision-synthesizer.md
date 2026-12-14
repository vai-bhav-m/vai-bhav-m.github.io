---
title: "Synthesizer: Sim-to-Real Training Data for Robot Picking"
summary: An open-source simulation pipeline and MCP server that generates labeled bin-picking training data, beating real-data baselines by 14 to 33 AP in a sim-to-real study on T-LESS.
domain: Robotics
tags: [sim2real, synthetic-data, domain-randomization, mujoco, blender, mcp, ai-agents, pose-estimation]
period: Dec 2026
stamp: "Solved · +14 to 33 AP"
order: 0
featured: true
links:
  - label: Project page
    url: https://vai-bhav-m.github.io/vision-synthesizer/
  - label: Code
    url: https://github.com/vai-bhav-m/vision-synthesizer/tree/release/v0.1
---

Personal open-source project.

- Simulated physics-settled bin clutter in **MuJoCo** with **CoACD** convex decomposition, so hollow and concave parts nest and tangle as in a real tote.
- Measured the **sim-to-real gap** on T-LESS with KID and per-error-type analysis, then narrowed it through domain-randomization ablations to beat real-data baselines by **14 to 33 AP**.
- Exposed the pipeline as an **MCP server** with server-enforced approval gates, and prototyped a provider-neutral **LLM agent** on the same tools.

<!-- search-only -->

- Designed a deterministic, backend-agnostic scene contract that seeds every pose, light and camera per frame, making runs resumable and shardable across machines and paving the way for planned Isaac Sim and Unreal backends.
- Modeled a wrist camera sampled inside an approach cone aimed at a target part, and a fixed overhead camera with pose jitter, both matched to the real sensor's intrinsics.
- Rendered fixed and wrist camera views in Blender Cycles, with pixel-exact instance masks, depth and 6D poses from a one-sample ID pass through shader AOVs, and validated the BOP output with bop_toolkit.
- Measured the synthetic-to-real domain gap with KID, clutter density, sensor noise and contrast statistics, and broke detection errors down by type to find what to fix.
- Showed that textured surfaces and HDRI lighting cut background false positives and added up to 21 AP, and that denser piles helped every model family while dimmer lighting and per-view re-texturing did not.
- Found that a randomization spec tuned on YOLO alone did not transfer to Mask R-CNN, and moved to screening generator changes on more than one model family, with results over 3 seeds.
- Enforced safety in the MCP server rather than the prompt: a sandboxed workspace, a preview gate keyed by a content hash of the scene spec, explicit user approval, and one background job at a time.
- Built the agent loop as an in-process MCP client supporting Anthropic, OpenAI and local models via Ollama and vLLM, with prompt caching, an approval step the model cannot bypass, a terminal and local web UI, and a scripted model for deterministic tests.
- Added photo-to-3D asset creation through SAM 3D behind a small HTTP API contract, so the reconstruction model runs on the user's own GPU server.
- Planned next: a vision self-check where the agent reviews its own preview overlays and fixes the scene spec, a remote MCP transport, a cross-simulator domain-gap study, and grasp and occlusion-order labels for picking.
