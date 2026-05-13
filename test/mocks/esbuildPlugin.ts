import { build, type BuildOptions } from "esbuild";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve, extname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface MockModule {
  namespace: string;
  exports: Record<string, unknown>;
}

export interface BuildWithMocksOptions {
  entryPoint: string;
  mocks?: Record<string, MockModule>;
  external?: string[];
  define?: Record<string, string>;
}

export async function buildWithMocks(options: BuildWithMocksOptions) {
  const { entryPoint, mocks = {}, external = [], define = {} } = options;

  const mockModules = new Map<string, MockModule>();
  for (const [key, value] of Object.entries(mocks)) {
    mockModules.set(key, value);
  }

  const stdlibMockPlugin = {
    name: "stdlib-mock",
    setup(build) {
      build.onResolve({ filter: /^observablehq:stdlib\/(.+)$/ }, (args) => {
        const path = args.path.slice("observablehq:stdlib/".length);
        if (mockModules.has(args.path)) {
          return {
            path: args.path,
            namespace: "mock-module"
          };
        }
        const filePath = resolve(__dirname, "..", "..", "src", "client", "stdlib", `${path}.js`);
        return {
          path: filePath,
          namespace: "file"
        };
      });

      build.onResolve({ filter: /^npm:(.+)$/ }, (args) => {
        if (mockModules.has(args.path)) {
          return {
            path: args.path,
            namespace: "mock-module"
          };
        }
        return {
          path: args.path,
          namespace: "mock-module"
        };
      });

      build.onLoad({ filter: /.*/, namespace: "mock-module" }, (args) => {
        const mock = mockModules.get(args.path);
        if (mock) {
          const exports = mock.exports;
          const keys = Object.keys(exports);
          const contents = keys
            .map((key) => {
              if (key === "default") {
                return `export default ${JSON.stringify(exports[key])};`;
              }
              return `export const ${key} = ${JSON.stringify(exports[key])};`;
            })
            .join("\n");
          return {
            contents,
            loader: "js"
          };
        }
        const pkg = args.path.slice(4);
        return {
          contents: `export default {};`,
          loader: "js"
        };
      });
    }
  };

  const result = await build({
    entryPoints: [entryPoint],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
    plugins: [stdlibMockPlugin],
    external,
    define,
    logLevel: "silent"
  });

  return result.outputFiles[0].text;
}
