const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const inputDir = path.join(__dirname, 'frames');
const outputDir = path.join(__dirname, 'diff_frames');
fs.mkdirSync(outputDir, { recursive: true });

/**
 * Compares two frames and creates a diff frame with only changed blocks
 */
async function createDiffFrame(prevPath, currPath, outputPath, blockSize = 8) {
  const prevImg = sharp(prevPath).ensureAlpha();
  const currImg = sharp(currPath).ensureAlpha();

  const [meta, bufPrev, bufCurr] = await Promise.all([
    currImg.metadata(),
    prevImg.raw().toBuffer(),
    currImg.raw().toBuffer(),
  ]);

  const { width, height } = meta;
  const channels = 4;
  const diffBuffer = Buffer.from(bufCurr); // clone current frame

  const threshold = 30; // tune this: 0 = very sensitive, 50 = less sensitive

  for (let y = 0; y < height; y += blockSize) {
    for (let x = 0; x < width; x += blockSize) {
      let totalDiff = 0;
      let pixelCount = 0;

      for (let dy = 0; dy < blockSize && y + dy < height; dy++) {
        for (let dx = 0; dx < blockSize && x + dx < width; dx++) {
          const px = (y + dy) * width + (x + dx);
          const offset = px * channels;

          for (let c = 0; c < 3; c++) {
            // Only RGB (ignore alpha)
            totalDiff += Math.abs(bufPrev[offset + c] - bufCurr[offset + c]);
          }

          pixelCount++;
        }
      }

      const avgDiff = totalDiff / (pixelCount * 3); // per-channel average

      if (avgDiff < threshold) {
        // Not changed — zero this block
        for (let dy = 0; dy < blockSize && y + dy < height; dy++) {
          for (let dx = 0; dx < blockSize && x + dx < width; dx++) {
            const px = (y + dy) * width + (x + dx);
            const offset = px * channels;

            diffBuffer[offset + 0] = 0;
            diffBuffer[offset + 1] = 0;
            diffBuffer[offset + 2] = 0;
            diffBuffer[offset + 3] = 0;
          }
        }
      }
    }
  }

  await sharp(diffBuffer, {
    raw: {
      width,
      height,
      channels,
    },
  }).toFile(outputPath);

  console.log(`🖼️ Diff frame saved: ${path.basename(outputPath)}`);
}

/**
 * Iterates over all frames in input folder and generates diff frames
 */
async function generateDiffFrames() {
  const files = fs
    .readdirSync(inputDir)
    .filter(f => f.endsWith('.png'))
    .sort(); // Ensure correct order

  // ✅ Copy the keyframe as the first frame
  const keyFrame = path.join(inputDir, files[0]);
  const keyOut = path.join(outputDir, `diff_${files[0]}`);
  fs.copyFileSync(keyFrame, keyOut);
  console.log(`🧷 Copied keyframe: ${path.basename(keyOut)}`);

  // Start delta from frame 1
  for (let i = 1; i < files.length; i++) {
    const prev = path.join(inputDir, files[i - 1]);
    const curr = path.join(inputDir, files[i]);
    const output = path.join(outputDir, `diff_${files[i]}`);

    await createDiffFrame(prev, curr, output, 10);
  }
}

generateDiffFrames();
