#!/usr/bin/env node
// Save this file as scripts/check-i18n.js and run with: node scripts/check-i18n.js

const fs = require("fs");
const path = require("path");

// Points to the messages directory at your project root
const MESSAGES_DIR = path.join(__dirname, "../messages");
const SOURCE_LOCALE = "en";

function flatten(obj, prefix = "") {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(out, flatten(v, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

function loadFlat(locale) {
  const filePath = path.join(MESSAGES_DIR, `${locale}.json`);
  const raw = fs.readFileSync(filePath, "utf-8");
  return flatten(JSON.parse(raw));
}

// 1. Ensure messages directory exists
if (!fs.existsSync(MESSAGES_DIR)) {
  console.error(`❌ Messages directory not found at: ${MESSAGES_DIR}`);
  process.exit(1);
}

// 2. Automatically discover target locales by scanning the folder
const allFiles = fs.readdirSync(MESSAGES_DIR);
const LOCALES = allFiles
  .filter((file) => file.endsWith(".json"))
  .map((file) => path.basename(file, ".json"))
  .filter((locale) => locale !== SOURCE_LOCALE); // Exclude en.json

if (LOCALES.length === 0) {
  console.log(`ℹ️ No target locale files found to compare against ${SOURCE_LOCALE}.json.`);
  process.exit(0);
}

console.log(`🔍 Detected locales to check against ${SOURCE_LOCALE}.json: [ ${LOCALES.join(", ")} ]`);

const enFlat = loadFlat(SOURCE_LOCALE);
const enKeys = new Set(Object.keys(enFlat));

let anyIssues = false;

for (const locale of LOCALES) {
  let localeFlat;
  try {
    localeFlat = loadFlat(locale);
  } catch (e) {
    console.log(`\n=== ${locale}.json ===`);
    console.log(`  Could not read file: ${e.message}`);
    anyIssues = true;
    continue;
  }
  const localeKeys = new Set(Object.keys(localeFlat));

  const missing = [...enKeys].filter((k) => !localeKeys.has(k)).sort();
  const orphaned = [...localeKeys].filter((k) => !enKeys.has(k)).sort();
  const identical = [...enKeys]
    .filter((k) => localeKeys.has(k))
    .filter((k) => enFlat[k] === localeFlat[k] && typeof enFlat[k] === "string" && enFlat[k].length > 3)
    .sort();

  console.log(`\n=== ${locale}.json ===`);
  console.log(`  Missing: ${missing.length}, Orphaned: ${orphaned.length}, Identical-to-EN: ${identical.length}`);

  if (missing.length) {
    anyIssues = true;
    console.log(`  --- MISSING (need translation) ---`);
    missing.forEach((k) => console.log(`    ${k}: ${JSON.stringify(enFlat[k]).slice(0, 80)}`));
  }
  if (orphaned.length) {
    anyIssues = true;
    console.log(`  --- ORPHANED (no longer used, safe to delete) ---`);
    orphaned.forEach((k) => console.log(`    ${k}`));
  }
  if (identical.length) {
    console.log(`  --- IDENTICAL TO EN (double-check these were meant to be the same) ---`);
    identical.forEach((k) => console.log(`    ${k}: ${JSON.stringify(enFlat[k]).slice(0, 80)}`));
  }
}

if (anyIssues) {
  console.log("\n⚠️  Found missing or orphaned keys in one or more locale files.");
  process.exitCode = 1;
} else {
  console.log("\n✅ All locale files have matching keys.");
}