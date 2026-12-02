import * as fs from "node:fs";
import * as path from "node:path";
import * as sandcastle from "@ai-hero/sandcastle";

export const outputDir = (): string => process.env.OUTPUT_DIR ?? "/tmp";

export const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing required env var: ${name}`);
    process.exit(1);
  }
  return value;
};

export const writeJson = (filename: string, value: unknown): void => {
  fs.mkdirSync(outputDir(), { recursive: true });
  fs.writeFileSync(
    path.join(outputDir(), filename),
    JSON.stringify(value, null, 2)
  );
};

export const factoryAgent = () => {
  const modelId = "deepseek/deepseek-v4.1-flash";
  const model = `command-code/${modelId}`;

  return sandcastle.opencode(model, {
    env: {
      COMMAND_CODE_API_KEY: required("COMMAND_CODE_API_KEY"),
      OPENCODE_DISABLE_AUTOUPDATE: "true",
      OPENCODE_CONFIG_CONTENT: JSON.stringify({
        enabled_providers: ["command-code"],
        model,
        small_model: model,
        provider: {
          "command-code": {
            npm: "@ai-sdk/openai-compatible",
            options: {
              baseURL: "https://api.commandcode.ai/provider/v1",
              apiKey: "{env:COMMAND_CODE_API_KEY}",
            },
            models: {
              [modelId]: {
                name: "DeepSeek V4.1 Flash",
                tool_call: true,
                limit: { context: 1_000_000, output: 256_000 },
              },
            },
          },
        },
      }),
    },
  });
};
