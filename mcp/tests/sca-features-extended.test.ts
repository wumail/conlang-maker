import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { parseConfig } from "../config";
import { createServer } from "../server";

const REPO_ROOT = path.resolve(import.meta.dir, "../..");
const FIXTURE_WORKSPACE = path.join(REPO_ROOT, "tests/fixtures/workspace-basic");

function parseToolResult(res: Awaited<ReturnType<Client["callTool"]>>): {
  isError: boolean;
  body: Record<string, unknown>;
} {
  const first = Array.isArray(res.content) ? res.content[0] : undefined;
  const text =
    first && typeof first === "object" && "text" in first && typeof first.text === "string"
      ? first.text
      : "{}";
  return { isError: Boolean(res.isError), body: JSON.parse(text) as Record<string, unknown> };
}

describe("Extended IPA feature coverage over MCP", () => {
  let rootDir: string;
  let client: Client;

  beforeAll(async () => {
    rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "conlang-ipa-ext-"));
    const workspaceDir = path.join(rootDir, "workspace-basic");
    fs.cpSync(FIXTURE_WORKSPACE, workspaceDir, { recursive: true });

    // Seed extended IPA phonemes (including compositional ø̃ː and qʼʷ) into root phonology
    const phonoPath = path.join(workspaceDir, "roots/root/phonology.json");
    const phono = JSON.parse(fs.readFileSync(phonoPath, "utf-8")) as {
      phoneme_inventory: { consonants: string[]; vowels: string[] };
    };
    phono.phoneme_inventory.consonants = [
      ...new Set([...phono.phoneme_inventory.consonants, "tˤ", "qʼʷ", "ᵐb", "n̩", "ǃ"]),
    ];
    phono.phoneme_inventory.vowels = [
      ...new Set([...phono.phoneme_inventory.vowels, "ã", "ɛ̃", "ø̃ː"]),
    ];
    fs.writeFileSync(phonoPath, JSON.stringify(phono, null, 2), "utf-8");

    const registryPath = path.join(rootDir, "registry.json");
    fs.writeFileSync(
      registryPath,
      JSON.stringify(
        {
          registry_version: "1.0",
          families: [
            {
              name: "Synthetic-Family",
              conlang_file_path: path.join(workspaceDir, "workspace.conlang"),
              last_opened: 1700000000,
            },
          ],
          active_family_index: 0,
        },
        null,
        2,
      ),
      "utf-8",
    );

    const config = parseConfig(
      ["--mode", "read-only", "--toolsets", "all", "--registry", registryPath, "--allow-root", rootDir],
      {},
    );
    const server = createServer(config);
    client = new Client({ name: "ipa-ext-checker", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  });

  afterAll(async () => {
    await client.close();
    fs.rmSync(rootDir, { recursive: true, force: true });
  });

  test("sca_feature_query resolves nasalized, pharyngealized, ejective-labialized, click, prenasalized, and syllabic phonemes", async () => {
    for (const [phoneme, expectedFeatures] of [
      ["ã", ["vowel", "open", "front", "unrounded", "nasalized"]],
      ["a\u0303", ["vowel", "open", "front", "unrounded", "nasalized"]],
      ["ø̃ː", ["vowel", "close_mid", "front", "rounded", "nasalized", "long"]],
      ["tˤ", ["consonant", "stop", "alveolar", "voiceless", "pharyngealized"]],
      ["qʼʷ", ["consonant", "stop", "uvular", "voiceless", "ejective", "labialized"]],
      ["ᵐb", ["consonant", "stop", "bilabial", "voiced", "prenasalized"]],
      ["n̩", ["consonant", "nasal", "alveolar", "voiced", "syllabic"]],
      ["ǃ", ["consonant", "click", "alveolar", "voiceless"]],
    ] as const) {
      const res = parseToolResult(
        await client.callTool({
          name: "sca_feature_query",
          arguments: { phoneme, family: "Synthetic-Family", language: "lang_root" },
        }),
      );
      expect(res.isError).toBe(false);
      expect(res.body.known).toBe(true);
      expect(res.body.features).toEqual(expect.arrayContaining([...expectedFeatures]));
    }
  });

  test("sca_feature_query feature_match includes compositional inventory phonemes like ø̃ː and qʼʷ", async () => {
    const nasalRes = parseToolResult(
      await client.callTool({
        name: "sca_feature_query",
        arguments: {
          expression: "[+vowel, +nasalized]",
          family: "Synthetic-Family",
          language: "lang_root",
        },
      }),
    );
    expect(nasalRes.isError).toBe(false);
    expect(nasalRes.body.in_language_inventory).toEqual(
      expect.arrayContaining(["ã", "ɛ̃", "ø̃ː"]),
    );

    const ejectRes = parseToolResult(
      await client.callTool({
        name: "sca_feature_query",
        arguments: {
          expression: "[+ejective, +labialized]",
          family: "Synthetic-Family",
          language: "lang_root",
        },
      }),
    );
    expect(ejectRes.isError).toBe(false);
    expect(ejectRes.body.in_language_inventory).toEqual(
      expect.arrayContaining(["qʼʷ"]),
    );
  });

  test("phono_presets_list exposes newly added diverse IPA presets", async () => {
    const res = parseToolResult(
      await client.callTool({ name: "phono_presets_list", arguments: {} }),
    );
    expect(res.isError).toBe(false);
    const ids = (res.body.presets as Array<{ id: string }>).map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["french", "yoruba", "quechua", "xhosa"]));
  });
});
