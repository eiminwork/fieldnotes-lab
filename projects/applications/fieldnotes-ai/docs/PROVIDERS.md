# Providers

## Official ChatGPT Plan Integration

The implementation uses the official [Sign in with ChatGPT cookbook](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt), [quickstart](https://developers.openai.com/siwc/quickstart), [plan usage guide](https://developers.openai.com/siwc/token-sharing-open-source), and [DevKit](https://github.com/openai/sign-in-with-chatgpt-devkit). These were reviewed on 2026-12-14. Current documentation lists local personal projects alongside open-source projects and selected private applications. Availability and plan/model limits remain controlled by OpenAI and can change. Plus is not unlimited usage and ordinary identity authentication is insufficient.

The unmodified DevKit local package is vendored at `0a36fefeb913055c8c7a1a29b63d82b96b2e841a`. Its Noncommercial License v1.0 permits this personal learning tool; it does not grant commercial rights or service access. Independently authored calling code does not become a Modified Work merely by linking through its interface. Preserve `vendor/siwc/LICENSE`, its upstream third-party notices and generated runtime notices. No DevKit modifications are distributed.

The SDK generates an installation host ID, uses official browser authorization with loopback `127.0.0.1` callback, state, nonce, PKCE and dynamic client registration. `sendHostId` is enabled. It requests identity/offline scopes plus `resource.invoke` and **`chatgpt.tokens.use.direct`** for the public OpenAI API resource. The adapter checks `session.sharing`, not just connection status. The SDK verifies identity, refreshes rotated credentials, discovers authorized models and streams through the documented public Responses API. No private endpoints or borrowed credentials are used.

## Connect And Verify

1. Open a trusted recognized lab and choose a project outside Exam practice.
2. Run **Fieldnotes: Provider Connection**, then **Connect ChatGPT plan**. Approve opening the official authorization flow.
3. In your own browser sign in to your Plus/Pro account, choose the correct account/workspace and grant ChatGPT plan usage. Never paste account tokens into the extension or a chat.
4. Check connection status. `sharing: true` means plan permission was returned, not that inference has succeeded.
5. Choose **Select model**. Models come from the authorized connection; no fixed model names are assumed.
6. Choose **Verify authorized model request** and approve the tiny request. A nonempty completed response records a verification timestamp. Model discovery alone does not count.
7. Use **Manage ChatGPT usage** to open `https://chatgpt.com/settings/usage`. No separately billed API fallback exists.

**Development status:** adapter builds and loads in the actual extension host; no-plan rejection is tested deterministically. No interactive account authorization or live model request was performed during implementation. Do not treat bundled mock output, connection status or this document as live-service verification. If your account/deployment is ineligible, the extension remains useful locally and can explicitly use the mock for workflow testing.

## Recovery

0.2.0 keeps the same supported adapter and credential store. Proactive learning
uses the chosen model with the same plan limits, not a new account/token path.
Project opt-in shares bounded exercise/source/test/profile context without a
modal for each routine review. Defaults: 25-second quiet period, 60-second minimum
interval and 12 requests per rolling hour per project, retained across reload. Existing larger
interval preferences are retained. In-flight changes cancel stale analysis;
provider failures conservatively pause automatic reviews until explicitly resumed.
Window/status-bar progress indicates transmission, with visible pause/cancel
controls. Manual requests keep exact-context approval. Exam Practice overrides
all of these pathways. Model output for proactive learning must be validated JSON;
malformed output is not presented as a concern. Live adherence to Mentor rules
and the structured format remains unverified until authorized live testing.

Authentication expiry/reauthentication and usage-limit errors are surfaced through sanitized SDK errors. Automatic reviews pause after provider failures. Reconnect for authentication problems; review usage controls for exhausted allowances. You can cancel sign-in or inference. Disconnect removes local selected credentials and attempts remote revocation; registrations may remain reusable as the official SDK specifies. Revoke in ChatGPT settings if remote revocation cannot be confirmed. Existing unreadable encrypted records are preserved.

The encryption key belongs to VS Code SecretStorage; encrypted SDK files belong to this extension's own global storage only. No account tokens go to webviews, model context or logs. Chat history here is local to Fieldnotes and does not include your existing ChatGPT conversations.

## Mock And Other Providers

The deterministic mock must be explicitly selected. It returns a fixed conceptual practice question, or a structured synthetic intervention echoing the exercise and snapshot identifiers for proactive workflow tests. All displayed mock guidance is labeled; no source reasoning occurs. It is not a code analyzer or live-provider verification. The small provider interface supports future adapters. Codex/OpenCode bridges, VS Code language-model providers and separately billed API keys remain deferred; none are silently substituted.
