---
title: PerplexiGrid Product Overview
inclusion: always
description: Strategic guidance for the PerplexiGrid AI analytics experience and its Next.js 15 rebuild.
tags:
  - product
  - strategy
  - perplexigrid
---

# Product Overview

## Mission

PerplexiGrid empowers business teams to create insight-rich dashboards in minutes by translating natural language into curated visualizations. The platform pairs user-provided data with live intelligence from Perplexity Sonar so that decision makers can iterate on analytics without developer support.

## Target Personas

- **Operations analysts** – need rapid exploration of KPIs, trends, and anomalies without SQL.
- **Product and growth teams** – compare experiments, funnels, and user cohorts across internal and external data.
- **Executives and clients** – consume concise dashboards that stay up-to-date via AI-driven refresh cycles.

## Value Pillars

- **Language-first authoring** – conversational prompts orchestrate widget creation, refinement, and deletion.
- **Hybrid data context** – seamlessly blends uploaded files, connected sources, and live web research.
- **Comprehensive visualization suite** – 21+ widget types spanning charts, metrics, media, and timelines.
- **Collaboration and distribution** – export journeys, shared links, and upcoming multi-user access.
- **Trust and guardrails** – validated AI output, structured error handling, and Google-authenticated access.

## Core Experience Scenarios

- **New dashboard kick-off** – user authenticates with Google, selects a project, and submits an f1 prompt that seeds widgets alongside AI-authored narrative context.
- **Iterative refinement** – follow-up prompts (r1) update layouts, add comparisons, and cite data sources; r2 edits target widgets with precision.
- **Lightweight embeds** – l1 mode generates minimal surfaces for mobile/embedded environments without live web fetches.
- **Insights distribution** – users export PNG/PDF summaries or share read-only access once collaboration phases land.

## Migration Objectives (Next.js 15 “data-ai/”)

- **Parity-first rebuild** – replicate every behavior from `perplexigrid/` while migrating to App Router, server actions, and shadcn/ui primitives.
- **Modern cloud alignment** – standardize on Google Cloud SQL, Cloud Storage, and Vertex AI for Gemini fallback.
- **Performance guarantees** – meet steering performance targets (≤2s desktop load, responsive mobile layouts) and maintain AI caching strategies.
- **Developer ergonomics** – Prisma-based repositories, Context-7 MCP research gate, Zod validation, and consistent lint/test tooling.
- **Observability uplift** – structured logging, rate limiting, and standardized error envelopes designed for GCP monitoring.

## Success Metrics

- **Dashboard creation** – 90% of first-time users complete an AI-seeded dashboard within five minutes.
- **Widget accuracy** – validated AI responses deliver schema-compliant widgets ≥98% of the time.
- **Performance** – median dashboard load ≤2s on desktop / ≤3s on mobile with 95th percentile streaming latencies <5s.
- **Adoption** – weekly active projects (unique Google accounts) increases by 25% within the first quarter of migration readiness.
- **Reliability** – error-rate of AI routes <1% after Gemini fallback and validation guardrails.

## Reference Materials

- `perplexigrid/.kiro/steering/product.md` – legacy product narrative for comparison.
- `.kiro/steering/tech.md` – authoritative stack and tooling decisions.
- `.kiro/steering/structure.md` – repository layout, naming standards, and import patterns.
- `.kiro/specs/perplexigrid-migration/requirements.md` – contract-level requirements that back this overview.
- `.kiro/steering/api-standards.md` & `.kiro/steering/ai-integration-playbook.md` – response, validation, and AI orchestration guardrails.
