const fs = require('fs');
const fetch = require('fetch-base64');
const path = require('path');

module.exports.load = function() {
    this.fonts = '';

    fs.readdir('assets/fonts', (err, names) => {
        if (err || !names) {
            this.resources += "window.App.resources.fonts = 'Arial.ttf';";
            this.fontsLoaded = true;
            this.loadChunck();
            return;
        }

        const validExtensions = ['.ttf', '.woff2', '.woff', '.otf'];
        let fontFiles = [];

        for (const title of names) {
            const ext = path.extname(title).toLowerCase();
            if (validExtensions.includes(ext)) {
                const nameWithoutExt = path.parse(title).name;
                if (this.isCurrentVersionAsset(nameWithoutExt, 'fonts')) {
                    fontFiles.push(title);
                }
            }
        }

        if (fontFiles.length === 0) {
            this.resources += "window.App.resources.fonts = 'Arial.ttf';";
            this.fontsLoaded = true;
            this.loadChunck();
            return;
        }

        let loadedCount = 0;
        let currentVersionFonts = [];

        for (let i = 0; i < fontFiles.length; i++) {
            const file = fontFiles[i];
            const ext = path.extname(file).toLowerCase();
            const rawName = path.parse(file).name;
            const fontName = rawName.toLowerCase();

            let format = 'truetype';
            let mime = 'font/ttf';
            if (ext === '.woff2') {
                format = 'woff2';
                mime = 'font/woff2';
            } else if (ext === '.woff') {
                format = 'woff';
                mime = 'font/woff';
            } else if (ext === '.otf') {
                format = 'opentype';
                mime = 'font/otf';
            }

            fetch.local('assets/fonts/' + file).then((data) => {
                const base64Data = data[0];
                const fontCss = `<style media='screen' type='text/css'>
@font-face {
    font-family: '${fontName}';
    src: url('data:${mime};charset=utf-8;base64,${base64Data}') format('${format}');
    font-weight: normal;
    font-style: normal;
}
@font-face {
    font-family: '${rawName}';
    src: url('data:${mime};charset=utf-8;base64,${base64Data}') format('${format}');
    font-weight: normal;
    font-style: normal;
}
</style>
<div style='font-family: "${fontName}"; position:absolute; left:-1000px; visibility:hidden;'>.</div>
<div style='font-family: "${rawName}"; position:absolute; left:-1000px; visibility:hidden;'>.</div>`;
                this.fonts += fontCss;

                loadedCount++;
                if (loadedCount === fontFiles.length) {
                    this.fontsLoaded = true;
                    this.loadChunck();
                }
            }).catch((reason) => {
                console.error(`[Fonts] Error loading font ${file}:`, reason);
                loadedCount++;
                if (loadedCount === fontFiles.length) {
                    this.fontsLoaded = true;
                    this.loadChunck();
                }
            });

            currentVersionFonts.push(file);
        }

        currentVersionFonts.push('Arial.ttf');
        this.resources += 'window.App.resources.fonts = ' + "'" + currentVersionFonts + "'" + ';';
    });
};