// 找一个能用的无头浏览器：装了 playwright 就用它自带的 chromium；只有 playwright-core 时用系统里的 Chrome。
//   没有的话：npm install --no-save playwright-core   （只有导出/截图工具需要，播放器和测试不需要）
//   CHROME=/path/to/chrome 可以指定浏览器
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url);
function lib() { for (const m of ['playwright', 'playwright-core']) { try { return require(m); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } } throw new Error('缺 playwright：npm install --no-save playwright-core'); }
export async function launch() {
  const { chromium } = lib();
  const exe = [process.env.CHROME, chromium.executablePath?.(), '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && fs.existsSync(p));
  return chromium.launch(exe ? { executablePath: exe } : {});
}
