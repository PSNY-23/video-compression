const fs = require('fs-extra');
const path = require('path');

const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
const ffmpeg = require('fluent-ffmpeg');

// Tell fluent-ffmpeg to use the installed binary
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

async function extractFrames(inputPath, outputDir, fps = 30) {
  try {
    await fs.ensureDir(outputDir);

    console.log('🎬 Starting frame extraction...');

    await new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([`-vf fps=${fps}`])
        .output(path.join(outputDir, 'frame_%04d.png'))
        .on('start', cmdLine => {
          console.log('▶️ FFmpeg command:', cmdLine);
        })
        .on('progress', progress => {
          process.stdout.write(`📸 Frames extracted: ${progress.frames}\r`);
        })
        .on('end', () => {
          console.log('\n✅ Frame extraction complete!');
          resolve();
        })
        .on('error', err => {
          reject(new Error(`FFmpeg failed: ${err.message}`));
        })
        .run();
    });
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

// 🧪 Example usage
const inputVideo = path.join(__dirname, 'inputs', 'input.mp4');
const outputFrames = path.join(__dirname, 'frames');

extractFrames(inputVideo, outputFrames, 30);
