import { Config } from "@remotion/cli/config";

// Output an H.264 MP4 by default.
Config.setVideoImageFormat("jpeg");
Config.setCodec("h264");
Config.setOverwriteOutput(true);

// Render at full quality.
Config.setConcurrency(null); // auto (use all available cores)
