// Adds TF Post Maker's own native parts to the generated Android project (run after "npx cap add android"):
//  - TFUpdater: downloads a new APK inside the app and opens Android's "Update" screen (updates install over the old app)
//  - TFWork:    keeps a video export running with the screen off / app minimised (foreground service + wake lock)
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(readFileSync(join(here, 'capacitor.config.json'), 'utf8'));
const main = join(here, 'android', 'app', 'src', 'main');
const pkgDir = join(main, 'java', ...cfg.appId.split('.'));
for (const f of ['TFUpdaterPlugin.java', 'TFWorkPlugin.java', 'TFWorkService.java']) {
  const src = readFileSync(join(here, 'native', f), 'utf8');
  if (!src.startsWith('package ' + cfg.appId + ';')) throw new Error(f + ': package line does not match appId ' + cfg.appId);
  copyFileSync(join(here, 'native', f), join(pkgDir, f));
}

const actPath = join(pkgDir, 'MainActivity.java');
let act = readFileSync(actPath, 'utf8');
if (!act.includes('TFUpdaterPlugin')) {
  if (!/public class MainActivity extends BridgeActivity \{\s*\}/.test(act)) throw new Error('MainActivity is not the default one');
  act = act.replace(/public class MainActivity extends BridgeActivity \{\s*\}/,
    'public class MainActivity extends BridgeActivity {\n' +
    '    @Override\n' +
    '    public void onCreate(android.os.Bundle savedInstanceState) {\n' +
    '        registerPlugin(TFUpdaterPlugin.class);\n' +
    '        registerPlugin(TFWorkPlugin.class);\n' +
    '        super.onCreate(savedInstanceState);\n' +
    '    }\n' +
    '}');
  writeFileSync(actPath, act);
}

const manPath = join(main, 'AndroidManifest.xml');
let man = readFileSync(manPath, 'utf8');
const want = ['android.permission.REQUEST_INSTALL_PACKAGES', 'android.permission.FOREGROUND_SERVICE', 'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
  'android.permission.WAKE_LOCK', 'android.permission.POST_NOTIFICATIONS'];
const add = want.filter(x => !man.includes('"' + x + '"')).map(x => '    <uses-permission android:name="' + x + '" />');
add.push('    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />');
add.push('    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />');
man = man.replace('<uses-permission android:name="android.permission.INTERNET" />', '<uses-permission android:name="android.permission.INTERNET" />\n' + add.join('\n'));
if (!man.includes('TFWorkService')) man = man.replace('</application>', '        <service android:name=".TFWorkService" android:exported="false" android:foregroundServiceType="dataSync" />\n    </application>');
if (!man.includes('REQUEST_INSTALL_PACKAGES') || !man.includes('TFWorkService')) throw new Error('manifest not updated');
if (!man.includes('androidx.core.content.FileProvider')) throw new Error('FileProvider missing from the manifest');
writeFileSync(manPath, man);

const fpPath = join(main, 'res', 'xml', 'file_paths.xml');
let fp = existsSync(fpPath) ? readFileSync(fpPath, 'utf8') : '<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n</paths>';
if (!fp.includes('tf-update')) { fp = fp.replace('</paths>', '    <cache-path name="tf_update" path="tf-update/" />\n</paths>'); writeFileSync(fpPath, fp); }
console.log('native parts added: updater + background export');
