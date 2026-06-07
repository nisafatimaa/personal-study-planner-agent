# HazelJS Personal Study Planner Agent

An easy HazelJS agents blog example that still uses production-minded patterns.

It demonstrates:

- `@Agent`, `@Tool`, and `@Delegate` for focused agent responsibilities
- `AgentModule.forRoot()` with observability, metrics, retries, circuit breaker, and rate limiting
- Supervisor routing across intake, resource, and schedule specialists
- RAG over study methods with `RAGPipeline` and `MemoryVectorStore`
- Guardrails for safer study advice
- Evals with `@hazeljs/eval`
- Built-in HazelJS Inspector at `/__hazel`

## Run

```bash
npm install
npm run build
npm run eval
npm run dev
```

The app listens on `http://localhost:3000` by default.

## Try It

```bash
curl -s -X POST http://localhost:3000/study/supervisor \
  -H 'content-type: application/json' \
  -d '{"message":"I have 14 days before my biology exam. I can study 90 minutes per day. Weak topics are photosynthesis and genetics.","userId":"student-1"}'
```

Open the inspector:

```txt
http://localhost:3000/__hazel
```

The demo uses a deterministic local provider, so no API key is required.
