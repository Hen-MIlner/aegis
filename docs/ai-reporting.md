# A.E.G.I.S. AI reporting

AI reporting is an explanatory layer over saved passive-provider evidence.

## Behaviour
- The user explicitly requests a report after collection.
- The server checks the signed-in user's ownership of the investigation.
- DeepSeek receives a bounded, normalised evidence summary; submitted targets are never opened.
- Provider evidence is treated as untrusted data, not instructions.
- The model returns a summary, risk explanation, defensive recommendations and uncertainties.
- The deterministic risk score and level are read-only inputs. AI output cannot change them.
- Reports are stored server-side in the existing \`reports\` table using a server-only Supabase service-role client.
- One report is stored per investigation. Repeated requests return the saved report rather than calling the model again.

## Required server environment variables
- \`DEEPSEEK_API_KEY\`: DeepSeek API key.
- \`SUPABASE_SERVICE_ROLE_KEY\`: Supabase service-role key used only by server-side report persistence.
- \`ABUSECH_AUTH_KEY\`: abuse.ch provider key for URLhaus and ThreatFox lookups.

Never add these values to \`NEXT_PUBLIC_*\`, browser code, source control, or chat messages.

## Limitations
AI output is generated commentary, not authoritative threat attribution or a calibrated risk probability. Human review is required. The service is not called automatically; judges can trigger report generation when ready.
