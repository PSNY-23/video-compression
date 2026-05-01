const ffmpeg = require('fluent-ffmpeg');
const path = require('path');

const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
ffmpeg.setFfmpegPath(ffmpegInstaller.path);


const keyframePath = path.join(__dirname, 'frames', 'frame_0001.png');
const diffPattern = path.join(__dirname, 'diff_frames', 'diff_frame_%04d.png');
const outputPath = path.join(__dirname, 'final_overlay_video.mp4');

// Set number of frames and frame rate to calculate duration
const frameCount = 463; // update based on your actual count
const fps = 30;
const duration = frameCount / fps;

ffmpeg()
  .input(keyframePath)
  .loop() // loop the base keyframe
  .inputOptions(['-framerate ' + fps])
  .input(diffPattern)
  .inputOptions(['-framerate ' + fps])
  .complexFilter(['[0:v][1:v]overlay=format=auto'])
  .videoCodec('libx264')
  .outputOptions([
    '-pix_fmt yuv420p',
    `-t ${duration}`, // stop after N seconds
    '-shortest', // stops when shortest input ends
  ])
  .output(outputPath)
  .on('start', cmd => console.log('Running FFmpeg:', cmd))
  .on('end', () => console.log('✅ Video created successfully!'))
  .on('error', err => console.error('❌ Error:', err.message))
  .run();
