import {join} from 'node:path';
import {prepareReleaseAssets} from './lib/release-assets.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  agentRules: false,
  outputFileTracingRoot: process.cwd(),
  turbopack: {
    root: process.cwd(),
  },
};

export default function config(phase) {
  return {
    ...nextConfig,
    env: {
      NEXT_PUBLIC_BIDAYAAT_ASSET_ROOT: phase === 'phase-production-build'
        ? prepareReleaseAssets(join(process.cwd(), 'public'))
        : '',
    },
  };
}
