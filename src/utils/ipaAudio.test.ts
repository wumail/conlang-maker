import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "bun:test";
import { IPA_AUDIO_MAP, hasIpaAudio } from "./ipaAudio";

const AUDIO_DIR = path.resolve(import.meta.dir, "../../public/ipa_audio");

describe("IPA_AUDIO_MAP disk integrity & extended Wikimedia coverage", () => {
  test("every mapped audio filename exists on disk and is non-empty, with zero orphan files", () => {
    const diskFiles = fs.readdirSync(AUDIO_DIR);
    const diskSet = new Set(diskFiles.map((f) => f.normalize("NFC")));
    const mappedFiles = new Set(Object.values(IPA_AUDIO_MAP).map((f) => f.normalize("NFC")));

    const missingOnDisk = [...mappedFiles].filter((f) => !diskSet.has(f));
    const unmappedOnDisk = [...diskSet].filter((f) => !mappedFiles.has(f));
    const tinyFiles = diskFiles.filter(
      (f) => fs.statSync(path.join(AUDIO_DIR, f)).size < 500,
    );

    expect(missingOnDisk).toEqual([]);
    expect(unmappedOnDisk).toEqual([]);
    expect(tinyFiles).toEqual([]);
    expect(diskFiles.length).toBeGreaterThanOrEqual(340);
  });

  test("newly collected Wikimedia recordings cover nasalized vowels, diphthongs, rhotic, aspirated, pharyngealized, labialized, palatalized, prenasalized, and clicks", () => {
    for (const p of [
      // Nasalized vowels (NFC + NFD)
      "ã", "a\u0303", "ẽ", "ĩ", "õ", "ũ", "ɛ̃", "ɔ̃", "ɑ̃", "œ̃", "ø̃", "æ̃", "ỹ", "ɪ̃", "ʊ̃",
      // Rhotic & diphthongs
      "ɝ", "ai", "au", "ei", "ei̯", "eu", "oi", "ou", "ou̯", "ui", "iu", "ia", "ie", "io", "ua", "ue",
      // Aspirated & pharyngealized & labialized & palatalized & prenasalized
      "pʰ", "tʰ", "tʃʰ", "tɕʰ",
      "tˤ", "dˤ", "sˤ", "zˤ", "ðˤ",
      "kʷ", "ɡʷ", "qʷ", "kʼʷ", "qʼʷ", "xʷ", "χʷ", "ʔʷ",
      "dʲ", "ɡʲ", "rʲ", "lʲ",
      "ᵐb", "ᵑɡ",
      // Co-articulated & clicks & extra ejectives
      "d͡b", "ŋʘ", "ŋǃ", "çʼ", "cçʼ", "ʡʼ",
    ]) {
      expect(hasIpaAudio(p)).toBe(true);
    }
  });
});
