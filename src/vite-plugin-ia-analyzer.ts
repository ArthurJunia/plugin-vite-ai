import OpenAI from "openai";
import * as esprima from "esprima";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config();

const AI_FIX_DIR = "./src/ai-fix";

if (!fs.existsSync(AI_FIX_DIR)) {
  fs.mkdirSync(AI_FIX_DIR, { recursive: true });
}

let openai: OpenAI | null = null;

function getOpenAI() {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not set in .env");
    }
    openai = new OpenAI({ apiKey });
  }
  return openai;
}

function saveFix(fileName: string, error: string, solution: string) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const fixFileName = `${path.basename(fileName, path.extname(fileName))}-${timestamp}.txt`;
  const fixPath = path.join(AI_FIX_DIR, fixFileName);

  const content = `# Fix for ${fileName}

## Error
\`\`\`
${error}
\`\`\`

## Solution
${solution}

---
Generated: ${new Date().toLocaleString()}
`;

  fs.writeFileSync(fixPath, content);
  console.log(`Fix saved to: ${fixPath}`);
}

export default function VitePluginIAAnalyzer() {
  return {
    name: "vite-plugin-ia-analyzer",
    async transform(code: string, id: string) {
      if (
        (id.endsWith(".js") || id.endsWith(".ts")) &&
        !id.includes("node_modules")
      ) {
        try {
          esprima.parseScript(code);
          console.log(`${id} ok`);
        } catch (error: any) {
          console.error(`Erreur ${id}: ${error.message}`);
          try {
            const aiClient = getOpenAI();
            const chatCompletion = await aiClient.chat.completions.create({
              model: "gpt-4o-mini",
              messages: [
                { role: "system", content: "You are a helpful assistant." },
                {
                  role: "system",
                  content: "You are an expert developer in javascript.",
                },
                {
                  role: "system",
                  content: "You give a quick and concise response.",
                },
                {
                  role: "user",
                  content: `Erreur: "${error.message}", Code: ${code}`,
                },
              ],
              max_tokens: 1000,
            });

            const solution = chatCompletion.choices[0].message.content || "";
            console.log(`Solution IA: ${solution}`);

            saveFix(id, error.message, solution);
          } catch (aiError) {
            console.error("Error contacting OpenAI API:", aiError);
          }
        }
      }
    },
  };
}
