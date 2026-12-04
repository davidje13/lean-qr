import terser from '@rollup/plugin-terser';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import { strip } from './tools/rollup-plugin-strip.mjs';

const commonTerserOptions = {
  ecma: 2015,
  format: { ascii_only: true },
};

const plugins = [];
if (process.env['TEST'] === 'true') {
  plugins.push(nodeResolve());
}
const minify = terser({
  ...commonTerserOptions,
  mangle: { properties: { regex: /^_/ } },
});
if (process.env['NO_MINIFY'] !== 'true') {
  plugins.push(minify);
}

const target = (path) => ({
  input: `src/${path}.mjs`,
  output: [
    { file: `build/${path}.mjs`, format: 'esm' },
    { file: `build/${path}.js`, format: 'cjs' },
  ],
  external: [/^node:/],
  plugins,
});

const targets = [
  target('index'),
  target('extras/svg'),
  target('extras/node_export'),
  target('extras/react'),
  target('extras/vue'),
  target('extras/errors'),
  {
    input: 'src/web-component/LeanQRElement.mjs',
    output: { file: 'build/webcomponent.mjs', format: 'esm' },
    plugins: [
      strip('exclude-webcomponent'),
      terser({
        ...commonTerserOptions,
        mangle: {
          properties: {
            keep_quoted: 'strict',
            regex:
              /^_|^(toCanvas|toImageData|auto|numeric|alphaNumeric|ascii|iso8859_1|shift_jis|utf8|(min|max)(CorrectionLevel|Version)|mask|modes|on|off|pad[XY])$/,
          },
        },
      }),
    ],
  },
  {
    input: 'src/nano.mjs',
    output: { file: 'build/nano.mjs', format: 'esm' },
    plugins: [
      strip('exclude-nano'),
      terser({
        ...commonTerserOptions,
        mangle: {
          properties: {
            keep_quoted: 'strict',
            regex: /^_|^(toImageData)$/,
          },
        },
      }),
    ],
  },
  {
    input: 'src/bin/cli.mjs',
    external: [/\/src\/(?!bin\/)/],
    output: {
      file: 'build/cli.mjs',
      format: 'esm',
      paths: (p) => p.replace(/.+\/src\//, './'),
    },
    plugins,
  },
  {
    input: 'web/static/research/index.mjs',
    output: { file: 'web/build/static/research/index.min.mjs', format: 'esm' },
    plugins,
    filter: 'web-frontend',
  },
  {
    input: 'web/static/research/client.mjs',
    output: {
      file: 'web/build/static/research/client.min.mjs',
      format: 'esm',
    },
    plugins,
    filter: 'web-frontend',
  },
  {
    input: 'web/static/index.mjs',
    output: { file: 'web/build/static/index.min.mjs', format: 'esm' },
    plugins,
    filter: 'web-frontend',
  },
  {
    input: 'web/server/generate-code.mjs',
    external: ['web-listener'],
    output: { file: 'web/build/server/generate-code.mjs', format: 'esm' },
    plugins: [nodeResolve(), minify],
  },
  {
    input: 'web/server/research/communication.mjs',
    external: ['web-listener'],
    output: {
      file: 'web/build/server/research/communication.mjs',
      format: 'esm',
    },
    plugins: [nodeResolve(), minify],
  },
  {
    input: 'web/server/research/submit.mjs',
    external: ['web-listener'],
    output: {
      file: 'web/build/server/research/submit.mjs',
      format: 'esm',
    },
    plugins: [nodeResolve(), minify],
  },
  {
    input: 'web/server/research/diagnostics.mjs',
    external: ['web-listener'],
    output: {
      file: 'web/build/server/research/diagnostics.mjs',
      format: 'esm',
    },
    plugins: [nodeResolve(), minify],
  },
];

const filteredTargets = process.env['BUILD_FILTER']
  ? targets.filter((c) => c.filter === process.env['BUILD_FILTER'])
  : targets;

for (const target of filteredTargets) {
  delete target.filter; // avoid warnings from rollup
}

export default filteredTargets;
