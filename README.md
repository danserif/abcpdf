# ABC.PDF

![An invoice from Ada Lovelace to Charles Babbage, made with ABC.PDF](abcpdf.png)

A minimal invoice generator that runs in your browser.

A) Add your details.\
B) Bill your work.\
C) Export a PDF.

Try it at [dan.newman.is/building/abcpdf](https://dan.newman.is/building/abcpdf/).

## Run it

Download the ZIP, unzip it, and open `index.html`. There's nothing to install, and it works offline.

## Host it

ABC.PDF is a folder of static files, so it runs on any web host. Upload the folder to your site, in the root or a subfolder. There's no build step or database.

To use GitHub Pages, fork this repo, then go to **Settings → Pages** and deploy from the `main` branch.

Everyone who visits ABC.PDF gets their own invoices, saved in their own browser. You can't see theirs, and they can't see yours.

## Your data

Invoices and settings are saved in your browser, on your device. There's no account and no server.

- **Back up:** open **Data** and download a backup. It's one JSON file.
- **Move your invoices:** download a backup, then open ABC.PDF somewhere else and restore it. This replaces any invoices already there.
- **Keep the folder in one place:** some browsers tie saved data to the file's location, so back up before you move or rename it.

## Features

- **Live preview:** see the A4 page as you type and update fields
- **Saved defaults:** your details, currency, due date, and notes
- **Status:** mark invoices as draft, sent, or paid
- **Totals:** tax and discounts applied to the invoice
- **Currencies:** USD, NZD, AUD, EUR, GBP, and CAD
- **Notes:** Markdown for bold, lists, links, and code
- **Footer:** your initials and contact details on every invoice
- **PDF colour:** white or black
- **Dark and light mode:** in the menu, or press `M`

If an invoice uses characters Commit Mono doesn't have, such as Japanese, Export PDF opens the print window instead.

## Files

| File         | What it does                                  |
| ------------ | --------------------------------------------- |
| `index.html` | The page                                      |
| `app.js`     | The app: invoices, settings, backups, preview |
| `pdf.js`     | The PDF layout                                |
| `abcpdf.css` | The app and preview styles                    |
| `base.css`   | Fonts, colours, and reset                     |
| `mode.js`    | Dark and light mode                           |

The preview and the PDF are separate layouts, so change both: section 6 of `abcpdf.css`, and `pdf.js`.

## Credits

Built by [Dan Newman](https://dan.newman.is) and Claude Code.

- [Commit Mono](https://commitmono.com) by Eigil Nikolajsen (SIL Open Font License, see `fonts/LICENSE-OFL.txt`)
- [pdfmake](https://github.com/bpampuch/pdfmake) (MIT)
- [marked](https://github.com/markedjs/marked) (MIT)
- [DOMPurify](https://github.com/cure53/DOMPurify) (Apache 2.0 or MPL 2.0)

## Licence

[MIT](LICENSE). The font and libraries keep their own licences.
