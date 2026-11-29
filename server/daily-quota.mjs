import {existsSync, readFileSync, mkdirSync, writeFileSync, renameSync} from 'node:fs';
import path from 'node:path';

// One server process owns this file. Hosted deployments require a persistent disk.
export function createQuotaFetch({file, fetchImpl = fetch, now = () => new Date(), limit = Number(process.env.SMILES_DAILY_QUOTA || 30)} = {}) {
  return async (url, options) => {
    const host = new URL(url).hostname;
    const provider = host === 'api.sarvam.ai' ? 'Sarvam' : host === 'generativelanguage.googleapis.com' ? 'Gemini' : null;
    if (!provider) return fetchImpl(url, options);
    const fail = (message, status) => {
      const error = new Error(message);
      error.quotaStatus = status;
      throw error;
    };
    if (!file) fail('Daily usage protection needs persistent storage before AI processing can start.', 503);
    const day = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'}).format(now());
    let usage;
    try {
      usage = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {day, Gemini: 0, Sarvam: 0};
      if (!usage.day || !Number.isInteger(usage.Gemini) || !Number.isInteger(usage.Sarvam) || usage.Gemini < 0 || usage.Sarvam < 0) throw Error('Invalid usage data');
      if (usage.day !== day) usage = {day, Gemini: 0, Sarvam: 0};
    } catch {
      fail('Daily usage protection is unavailable. Please try again later.', 503);
    }
    if (usage[provider] >= limit) fail(`${provider}'s shared daily allowance of ${limit} requests is used up. It resets at midnight India time.`, 429);
    // Reserve before sending, including calls that fail or time out, to avoid overspending.
    usage[provider]++;
    try {
      mkdirSync(path.dirname(file), {recursive: true});
      writeFileSync(`${file}.tmp`, JSON.stringify(usage));
      renameSync(`${file}.tmp`, file);
    } catch {
      fail('Daily usage protection could not save the counter. Please try again later.', 503);
    }
    return fetchImpl(url, options);
  };
}
