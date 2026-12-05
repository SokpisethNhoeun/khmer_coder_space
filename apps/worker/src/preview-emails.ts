/**
 * Prints every email template rendered with EMAIL_SAMPLES. Never sends anything:
 * it only calls renderEmail (pure) and writes to stdout.
 */
import { EMAIL_SAMPLES, EMAIL_TYPES, renderEmail } from "@shop/core";
import { describeError } from "./log";

const RULE = "=".repeat(72);

let failed = 0;
for (const type of EMAIL_TYPES) {
  console.info(RULE);
  console.info(`TYPE    ${type}`);
  const sample = EMAIL_SAMPLES[type];
  if (!sample) {
    failed++;
    console.info("(no sample data in EMAIL_SAMPLES)");
    continue;
  }
  try {
    const email = renderEmail(type, sample);
    console.info(`SUBJECT ${email.subject}`);
    console.info("--- text ---");
    console.info(email.text);
    console.info("--- html ---");
    console.info(email.html);
  } catch (err) {
    failed++;
    console.info(`(render failed: ${describeError(err)})`);
  }
}
console.info(RULE);
console.info(`${EMAIL_TYPES.length - failed}/${EMAIL_TYPES.length} templates rendered. Nothing was sent.`);
process.exitCode = failed > 0 ? 1 : 0;
