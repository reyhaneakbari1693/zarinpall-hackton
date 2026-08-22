import fs from 'fs';
import readline from 'readline';
import path from 'path';
import { RawTransactionRecord } from '@shared/types';
import { insertAttemptsBatch, rebuildAggregations, getCheckpoint, updateCheckpoint } from '@database/db';

const CHUNK_SIZE = 10000;

export async function processCSVFile(filePath: string, jobId: string = 'default_ingest') {
  if (!fs.existsSync(filePath)) {
    throw new Error(`فایل داده یافت نشد: ${filePath}`);
  }

  const fileName = path.basename(filePath);
  const existingJob = getCheckpoint(jobId);
  const startLineToSkip = existingJob ? existingJob.last_processed_line : 0;
  let totalLinesCount = existingJob ? existingJob.total_lines : 0;

  // First pass: count lines if total_lines is unknown
  if (totalLinesCount === 0) {
    console.log(`[ETL Worker] شمارش سطرهای فایل ${fileName}...`);
    const fileStream = fs.createReadStream(filePath);
    const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });
    for await (const _line of rl) {
      totalLinesCount++;
    }
    totalLinesCount = Math.max(0, totalLinesCount - 1); // Exclude header
  }

  const startTime = Date.now();
  updateCheckpoint({
    job_id: jobId,
    file_name: fileName,
    status: 'RUNNING',
    total_lines: totalLinesCount,
    last_processed_line: startLineToSkip,
    processed_count: startLineToSkip,
    started_at: existingJob ? existingJob.started_at : new Date().toISOString(),
  });

  console.log(`[ETL Worker] شروع پردازش ${fileName} | کل سطرها: ${totalLinesCount} | سطر شروع: ${startLineToSkip}`);

  const inputStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input: inputStream, crlfDelay: Infinity });

  let lineIndex = 0;
  let headerColumns: string[] = [];
  let chunkBuffer: RawTransactionRecord[] = [];
  let totalProcessed = startLineToSkip;

  for await (const line of rl) {
    lineIndex++;

    // First line is header
    if (lineIndex === 1) {
      headerColumns = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      continue;
    }

    const dataLineNumber = lineIndex - 1; // 1-based data line index

    // Skip already processed lines if resuming
    if (dataLineNumber <= startLineToSkip) {
      continue;
    }

    if (!line.trim()) continue;

    const values = parseCSVLine(line);
    const rowObj: Record<string, string> = {};
    headerColumns.forEach((col, idx) => {
      rowObj[col] = values[idx] !== undefined ? values[idx] : '';
    });

    if (!rowObj.session_key || !rowObj.merchant_key || !rowObj.amount || !rowObj.session_status || !rowObj.try_status || !rowObj.created_at) {
      continue;
    }

    const record: RawTransactionRecord = {
      session_key: parseInt(rowObj.session_key, 10) || 0,
      try_seq: parseInt(rowObj.try_seq, 10) || 0,
      terminal_key: rowObj.terminal_key || '',
      merchant_key: rowObj.merchant_key,
      category_id: rowObj.category_id || '',
      category_title: rowObj.category_title || '',
      amount: parseInt(rowObj.amount, 10) || 0,
      adjusted_fee: parseInt(rowObj.adjusted_fee, 10) || 0,
      session_status: rowObj.session_status as any,
      try_status: rowObj.try_status as any,
      switch_response_code: rowObj.switch_response_code || undefined,
      psp_code: rowObj.psp_code || undefined,
      issuer_bank_code: rowObj.issuer_bank_code || undefined,
      payer_card_key: rowObj.payer_card_key || undefined,
      verify_type: rowObj.verify_type || undefined,
      init_time_ms: rowObj.init_time_ms ? parseInt(rowObj.init_time_ms, 10) : undefined,
      verify_time_ms: rowObj.verify_time_ms ? parseInt(rowObj.verify_time_ms, 10) : undefined,
      created_at: rowObj.created_at,
      try_created_at: rowObj.try_created_at || undefined,
      verified_at: rowObj.verified_at || undefined,
      settled_at: rowObj.settled_at || undefined,
      expire_in: rowObj.expire_in || undefined,
    };

    chunkBuffer.push(record);
    totalProcessed++;

    if (chunkBuffer.length >= CHUNK_SIZE) {
      insertAttemptsBatch(chunkBuffer);
      chunkBuffer = [];

      const elapsedSec = (Date.now() - startTime) / 1000;
      const processedInThisRun = totalProcessed - startLineToSkip;
      const speed = elapsedSec > 0 ? Math.round(processedInThisRun / elapsedSec) : 0;
      const remainingRows = totalLinesCount - totalProcessed;
      const estimatedSec = speed > 0 ? Math.round(remainingRows / speed) : 0;

      updateCheckpoint({
        job_id: jobId,
        file_name: fileName,
        status: 'RUNNING',
        total_lines: totalLinesCount,
        last_processed_line: dataLineNumber,
        processed_count: totalProcessed,
        speed_rows_per_sec: speed,
        estimated_remaining_sec: estimatedSec,
      });

      console.log(
        `[ETL Progress] چانک پردازش شد. کل: ${totalProcessed}/${totalLinesCount} (${Math.round(
          (totalProcessed / totalLinesCount) * 100
        )}%) | سرعت: ${speed} سطر/ثانیه`
      );
    }
  }

  // Insert remaining buffer
  if (chunkBuffer.length > 0) {
    insertAttemptsBatch(chunkBuffer);
    chunkBuffer = [];
  }

  console.log(`[ETL Worker] بازسازی پیش‌محاسبه جداول تجمیعی (Rollups)...`);
  rebuildAggregations();

  updateCheckpoint({
    job_id: jobId,
    file_name: fileName,
    status: 'COMPLETED',
    total_lines: totalLinesCount,
    last_processed_line: totalLinesCount,
    processed_count: totalProcessed,
    speed_rows_per_sec: 0,
    estimated_remaining_sec: 0,
  });

  console.log(`[ETL Worker] پردازش فایل ${fileName} با موفقیت به پایان رسید!`);
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' || char === "'") {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

// CLI Direct Execution Support
if (require.main === module) {
  const targetFile = process.argv[2] || path.join(process.cwd(), 'data', 'samples', 'sample_transactions.csv');
  const jobId = process.argv[3] || 'cli_ingest';
  processCSVFile(targetFile, jobId).catch((err) => {
    console.error('[ETL Worker Error]', err);
    process.exit(1);
  });
}
