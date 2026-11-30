# Telugu word lists

These files power the English → Telugu converter's dictionary matching. Each maps a
"sounds-alike" key (how a word is typed casually in English letters) to real Telugu words.

| File | Source | Licence |
|---|---|---|
| `lexicon-common.json` | ~11,000 most frequent Telugu words, ordered by frequency, from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave (OpenSubtitles 2016/2018 Telugu) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `lexicon-extra.json` | ~115,000 further words from the Hunspell Telugu dictionary `te_IN` (Arjuna Rao Chavala, IndLinux / Khadir), via [LibreOffice/dictionaries](https://github.com/LibreOffice/dictionaries/tree/master/te_IN) | [GNU GPL v2 or later](https://www.gnu.org/licenses/old-licenses/gpl-2.0.html) |

The files were adapted (Unicode-normalised, filtered to Telugu script and indexed by typing key).
They keep their original licences above. They are **not** covered by the app's all-rights-reserved licence.
