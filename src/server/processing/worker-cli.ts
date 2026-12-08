import { processNextDocumentJob } from "./pipeline";

async function main() {
  let processed = 0;
  while (await processNextDocumentJob()) processed += 1;
  console.log(`myExamPrep worker finished: ${processed} job(s) processed.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Worker failed.");
  process.exitCode = 1;
});
