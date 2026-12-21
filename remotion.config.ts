/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";
import { existsSync } from "node:fs";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// En entornos sin acceso a remotion.media (p. ej. Claude Code en la nube) se usa
// el Chromium preinstalado. En cualquier otra máquina Remotion usa su navegador.
// Se puede forzar otra ruta con REMOTION_BROWSER_EXECUTABLE.
const browser =
  process.env.REMOTION_BROWSER_EXECUTABLE ?? "/opt/pw-browsers/chromium";
if (existsSync(browser)) {
  Config.setBrowserExecutable(browser);
}
