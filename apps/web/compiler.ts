import { createReadStream, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Plugin } from "vite";
// Keep the toolchain out of the startup bundle. The same worker runs on both servers.
export function compiler(): Plugin {
  const root = resolve(
    import.meta.dirname,
    "../../node_modules/@chriskoch/cpp-wasm",
  );
  const assets = ["memfs", "clang", "lld", "sysroot.tar", "LICENSE.txt"];
  const worker = readFileSync(resolve(root, "shared.js"), "utf8")
    .replace(
      "window.CPP_READY = false;",
      "/* Adapted for a local, single-use C worker */\nconst window = {};",
    )
    .replaceAll(
      /https:\/\/cdn\.jsdelivr\.net\/npm\/@chriskoch\/cpp-wasm(?:@1\.0\.1)?\//g,
      "./",
    )
    .replace("'-internal-isystem', '/include/c++/v1',", "")
    .replace("'c++', input", "'c', input")
    .replace("'-lc++', '-lc++abi',", "")
    .replace("test.cc", "scheduler.c")
    .replace(
      "window.CPP = new API(apiOptions);",
      `
 self.onmessage = async ({data}) => {
  let stage='Compile'
  try {
    const api=new API(apiOptions)
    api.memfs.hostWrite=str=>{
      if ((window.CPP_OUTPUT||'').length+str.length>32000) throw Error("Output limit exceeded")
      window.CPP_OUTPUT=(window.CPP_OUTPUT||'')+str
    }
    await api.compile({input:'scheduler.c',contents:data,obj:'main.o'})
    await api.link('main.o','main.wasm')
    const mod=await WebAssembly.compile(api.memfs.getFileContents('main.wasm'))
    stage='Run'
    self.postMessage({running:true,diagnostics:window.CPP_OUTPUT||''})
    window.CPP_OUTPUT=''
    await api.run(mod,'main.wasm')
    self.postMessage({output:window.CPP_OUTPUT})
  }catch(e){self.postMessage({error:stage+' failed. '+String(e),output:window.CPP_OUTPUT||''})}
 }`,
    );
  return {
    name: "local-c-compiler",
    configureServer(server) {
      server.middlewares.use("/compiler", (req, res, next) => {
        const file = req.url?.slice(1) ?? "";
        if (file === "run.js") {
          res.setHeader("Content-Type", "text/javascript");
          res.end(worker);
        } else if (assets.includes(file))
          createReadStream(resolve(root, file)).pipe(res);
        else next();
      });
    },
    generateBundle() {
      for (const file of assets)
        this.emitFile({
          type: "asset",
          fileName: "compiler/" + file,
          source: readFileSync(resolve(root, file)),
        });
      this.emitFile({
        type: "asset",
        fileName: "compiler/run.js",
        source: worker,
      });
    },
  };
}
