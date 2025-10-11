# Task 3 & Task 2 AI Audit

- [ ] **Blocking – Fix parse errors in AI validation and Sonar route** (`data-ai/lib/ai/validation.ts:59`, `data-ai/app/api/ai/sonar/[mode]/route.ts:82`): both files contain an orphan `/` before a comment, so the TypeScript compiler sees an unterminated regex literal and fails before any AI code runs. Remove the stray slash and rewrite the comments as proper `//` or `/** … */`.

- [ ] **Blocking – Rehydrate AI context with the authorized project** (`data-ai/app/api/ai/sonar/[mode]/route.ts:44`, `data-ai/app/api/ai/gemini/route.ts:35`): `buildAIContext` re-queries `ProjectRepository.findByIdAndUserId(projectId, 'system')`. The repository enforces user ownership, so this always returns `null`, leaving r1/r2 modes without widgets, data sources, or chat history. Reuse the already-authorized project (or pass `session.user.id`) when building the context.

- [ ] **Blocking – Adopt Vercel AI streaming pattern end-to-end** (`data-ai/app/api/ai/sonar/[mode]/route.ts:55`, `data-ai/app/api/ai/gemini/route.ts:44`, `data-ai/lib/ai/service.ts:8`): the routes call `AIService.generateDashboard` and `Response.json(...)`, so nothing streams despite the Task 3 requirement. Per the Vercel AI SDK `streamText()` guidance (/vercel/ai, “Create AI Message Stream API Route with Next.js”), wire the provider through `streamText`/`toUIMessageStreamResponse`, pass `req.signal`, and surface incremental chunks.

- [ ] **Blocking – Bring Perplexity integration under the AI SDK provider registry** (`data-ai/lib/ai/perplexity.ts:5`, `data-ai/lib/ai/service.ts:19`): we hand-roll `fetch` calls and JSON parsing. To share the same streaming plumbing, configure an OpenAI-compatible provider with `createOpenAICompatible` (/websites/ai-sdk_dev, “Configure AI SDK Provider Registry with Custom Providers...”) and let `streamText` handle transport and parsing.

- [ ] **Blocking – Align Gemini with AI SDK model selection** (`data-ai/lib/ai/gemini.ts:8`, `data-ai/app/api/ai/gemini/route.ts:22`): the route ignores requested models and `GeminiService` hard-codes `gemini-1.5-flash`. Promote the model choice to the request (supporting multiple Gemini variants) and expose it via a provider entry so the streaming pipeline can choose the right model.

- [ ] **Major – Fix repository signature mismatch and limit chat history** (`data-ai/app/api/ai/sonar/[mode]/route.ts:98`, `data-ai/app/api/ai/gemini/route.ts:88`, `data-ai/lib/repositories/message.ts:5`): the routes call `MessageRepository.findByProjectId(projectId, 10)` for recency, but the repository signature lacks the second parameter. TypeScript flags this and we still fetch full history, violating the prompt-size expectations in `.kiro/specs`. Add an optional `limit` argument (Prisma `take`) and honour it.

- [ ] **Major – Replace falsy required-field checks that drop AI messages** (`data-ai/lib/api-response.ts:44`, `data-ai/app/api/projects/[id]/messages/route.ts:55`): `validateRequiredFields` treats `false` as missing, so POSTing an AI response (`fromUser: false`) fails validation. Update the helper to check `field in body` or `body[field] === undefined` and re-run the message route validations.

- [ ] **Major – Sanitize and enrich AI context before caching** (`data-ai/lib/ai/cache.ts:18`, `data-ai/lib/ai/service.ts:26`): cache keys only include counts/flags, so different widget layouts or referenced widget IDs collide. Extend the key to include hashed widget/data-source snapshots (or IDs + updatedAt) so cached dashboards don’t leak across edits.

- [ ] **Major – Stream validation feedback without dropping the connection** (`data-ai/lib/ai/processor.ts:18`): `AIResponseProcessor.processResponse` throws on the first validation failure, which in the streaming world will tear down the connection. Consider returning a structured stream of warnings (or use `result.toAIStreamResponse` with tool events) so the client can display partial widgets per Vercel AI SDK guidance.

- [ ] **Major – Support provider abort & telemetry hooks** (`data-ai/app/api/ai/sonar/[mode]/route.ts:15`, `data-ai/app/api/ai/gemini/route.ts:11`): pass `request.signal` into `streamText` and handle `onFinish`/`consumeStream` (see /vercel/ai, “Handle UI Message Stream Abortion...”) to avoid leaked connections during dashboard cancellations.

- [ ] **Minor – Share prompt templates instead of duplicating system text** (`data-ai/lib/ai/perplexity.ts:14`): `buildSystemPrompt` and `buildUserPrompt` both embed the same template, so the API receives instructions twice. Extract the template once and feed user/context content separately (cleaner prompts, easier to reuse with the provider registry).

- [ ] **Minor – Document AI cache and health endpoints** (`data-ai/app/api/ai/cache/route.ts:7`, `data-ai/app/api/ai/health/route.ts:5`): add README/docs entries so reviewers understand their operational purpose and required auth.
