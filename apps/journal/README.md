# Daily Plate

From the extracted Daily-Plate folder run

    python3 -m http.server 8000 --bind 127.0.0.1 --directory dist

Open http://127.0.0.1:8000/ in your browser. No build, dependencies or API keys are required.

Edit dist/index.html for the app, including inline CSS, JavaScript and the food catalogue. Edit dist/strategy.html for product research. Deploy the contents of dist to any static host.

Journal entries are stored in localStorage for each browser and origin. The live site's saved data does not transfer to localhost. The source includes the initial 21 December meals and 80 kg starting weight. Remove these defaults before sharing publicly. The hosting project identifier is omitted.

Source revision f809c929051666394f45aadc1d9deee863941394
