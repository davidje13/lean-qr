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

const webFrontendTarget = (path) => ({
  input: `web/static/${path}.mjs`,
  output: { file: `web/build/static/${path}.min.mjs`, format: 'esm' },
  plugins,
  filter: 'web-frontend',
});

const webBackendTarget = (path) => ({
  input: `web/server/${path}.mjs`,
  external: ['web-listener'],
  output: { file: `web/build/server/${path}.mjs`, format: 'esm' },
  plugins: [nodeResolve(), minify],
});

const targets = [
  // library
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

  // demo page
  webFrontendTarget('index'),
  webBackendTarget('generate-code'),

  // research tool
  webFrontendTarget('research/index'),
  webFrontendTarget('research/client'),
  webFrontendTarget('research/analyse/index'),
  webBackendTarget('research/communication'),
  webBackendTarget('research/submit'),
  webBackendTarget('research/diagnostics'),
];

const filteredTargets = process.env['BUILD_FILTER']
  ? targets.filter((c) => c.filter === process.env['BUILD_FILTER'])
  : targets;

for (const target of filteredTargets) {
  delete target.filter; // avoid warnings from rollup
}

export default filteredTargets;
