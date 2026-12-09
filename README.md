<div align="center"><img src="https://raw.githubusercontent.com/Leftium/multi-launch/refs/heads/main/static/logo.svg" alt="logo" width="200" />

# MultiLaunch
</div>



## Developing

```bash
# Clone the repo:
> git clone https://github.com/Leftium/multi-search.git

# Install dependencies:
> npm install # (or `pnpm install` or `yarn`),

# Start a development server:
> npm run dev
```

## MultiLaunch: <small>Bookmarks/Start Page for Power Users!</small>

<br />

### First, Check Out Some Sample Launch Plans:

<br />

#### [Shopping][10]

- Search multiple shopping sites at once.

#### [Svelte Launch Plans][2]

| QUERY         | The blue Svelte button...                                                                 |
| ------------- | ----------------------------------------------------------------------------------------- |
| *Empty*       | Opens all the Svelte "news" pages (Discord, Reddit, StackOverflow).                       |
| `search term` | Opens all the searchable pages (Reddit and StackOverflow) with results for `search term`. |

The SvelteKit documentation links are neither frequently-updated "news" nor URL-searchable, so they are _excluded_.
-   Directly clicking still opens them, though.
-   The Svelte and SvelteKit documentation have search, but lack a URL interface.
-   (If the documentation supported URL searches, it could be included here. Imagine searching both the Svelte and SvelteKit documentation at the same time!)

#### [Translate Korean-English][1]

- The Translate buttons automatically detect Korean/English QUERY input.
- Support for other language could be added, too.
- Notice Papago also accepts URL's as input (to translate the whole page).

#### [Multi-Translate from English][8]

- Useful for translating app release notes into multiple languages.
- Tabs are reused across multiple searches. (When possible. Some sites like Google.com prevent tab re-use.)

#### [Image Search][9]

- Some of the image buttons support reverse image search. Just enter the URL of an image like [this][5].

#### [News: FOMO][3]

- A collection of social news sites I check regularly because there is no reverse-chronological feed (or it is limited).

#### [News: No FOMO][4]

- A collection of social news sites with a reverse-chronological feed (so there is no need to check often).

---

### Launch Buttons Quick Tour

1. Open a MultiLaunch page like [Svelte Launch Plans][2].
2. Click the "Reddit" button.
    - The Svelte Reddit page is opened.
3. Enter "hackathon" into the query input. Click the "Reddit" button again.
    - This time the Svelte Reddit search results are opened.
4. Clear the query input (<kbd>SHIFT</kbd>-<kbd>DEL</kbd>), then click the blue 'Svelte' button (<kbd>ENTER</kbd>).
    - Three tabs are opened (Discord, Reddit, and Stackoverflow)
    - The blue buttons contain the name of the group, and simultaneously open all the dark gray buttons.
    - The light gray buttons are _excluded_ from the group open, but may be opened manually by clicking.
    - <kbd>SHIFT</kbd>-<kbd>DEL</kbd> and <kbd>ENTER</kbd> are keyboard shortcuts.
5. Enter "auth" into the query input. Click the blue 'Svelte' button, again.
    - This time, only two tabs are opened (Reddit and Stackoverflow). Both tabs show the results of searching for 'auth'.
    - Notice the Discord button became light gray to indicate it is not part of the group open. Discord does not support searching via URL.

---

### Launch Plan Editor Quick Tour

1. Open a MultiLaunch page like [Svelte Launch Plans][2].
2. Click "Edit"
    - This opens the launch plan editor. You can edit/save/share this launch plan.
3. Edit "Svelte Launch Plans" to "My Personal Launch Plans".
    - The changes appear live, in real-time!
4. Click "Save".
    - This saved the launch plans to your browser cookies.
    - The launch plans stored in the cookies will be used by default if the URL does not contain a launch plan.
5. Open another MultiLaunch page like [News: Sorted by Time][4].
6. Click "Edit", then "Add"
    - The "News: Sorted by Time" launch plans have been added to the end of your saved launch plans.
    - This is only a preview!
7. Click "Save" to save the new launch plans to your browser cookies.
    - Create your own custom launch plans by adding and saving launch plans shared by other people!
8. Click "Share" to share a link with the current launch plan.
    - The link is automatically pasted to your system clipboard.

---

### Tips

1. JavaScript is not required! MultiLaunch uses progressively enhanced forms.

2. Control where the links are opened (just like regular browser links):

    | Input                            | Opens in          |
    | -------------------------------- | ----------------- |
    | _No modifier keys_               | Current tab       |
    | <kbd>CTRL</kbd>                  | Background tab(s) |
    | <kbd>CTRL</kbd>+<kbd>SHIFT</kbd> | Foreground tab(s) |
    | <kbd>SHIFT</kbd>                 | New window(s)     |

    Works with both <kbd>ENTER</kbd> and button clicks.

3. Each button will try to reuse its own tab. (When possible. Some sites like Google.com prevent tab re-use.)

4. You don't need to close all the tabs one at a time; close multiple tabs at once:
    - Right-click a tab, then "Close other tabs" or "Close tabs to the right".
    - Or just close the entire browser window while another browser window is open.
5. You can paste a query even when focus is outside the text box.

6. Toggle the QUERY input fullscreen mode by clicking the fullscreen icon.
    - (Fullscreen mode has a word/char count!)

7. Secret keyboard shortcut for fullscreen QUERY edit mode:
   <kbd>CTRL</kbd>+<kbd>ALT</kbd>+<kbd>SHIFT</kbd> - <kbd>ENTER</kbd>

8. Launch plans can even be [nested in other launch plans][7]!

9. Source code at: https://github.com/Leftium/multi-search

---

### The Launch Plan Format

Launch Plans use a quote-free, Markdown- and RFC 822–inspired format ([Sample Launch Plan annotated with comments][6]; legacy TOML plans also continue to work):

- **Title (optional)**: The first non-comment line is the plan title (or start directly with `# Group` for an untitled plan; prefix with `\` or `title:` if a title literally starts with `# `, `//`, etc.).
- **Groups and Buttons**: `# Group` defines a blue group button, and `## Engine` defines a search button inside that group.
- **Rules (`key: value`)**: Plain-string settings split on the first `:` (leave empty after `:` for an empty value; wrap long URLs onto indented continuation lines).
- **Comments**: Full-line comments start with `//` (so `#fragments` inside URLs work untouched).

```
// First non-comment line is the plan title (displayed in the editor bar at top).
// Start directly with `# Group` if the plan is untitled.
Sample Launch Plan

// `# Group` starts a group; `## Engine` starts a button inside it.
// All settings are optional, except for `default`.
# GROUP

## BUTTON
// When `true`, the blue group button skips this button when opening all links.
exclude: true

// URL if the query input has a value. `QUERY` is replaced with the value of the query input.
ifquery: https://example.com?q=QUERY

// URL if the query value is a link.
iflink: https://example.com

// URL if the query value is Korean text.
lang_ko: https://example.com

// The default, when previous URLs did not match.
// Long URLs may fold across indented continuation lines.
default: https://example.com


// Same group
## BUTTON_B
default: https://example.com


// Different group
# GROUP_B

## BUTTON_B
default: https://example.com
```

<br /><br />

[10]: /?p=MoCw9gDhCWB2DmAoRBiABKSMHJeg4mGPADYCmiAJmQGYCGAriQC4BcaIzzEAzqwPT8A7iIB08IqTKiAxmAC2-HmToAnGSAD8ARwC8ARQCqAUQBKATQBkzAEbzdPcBFzoAgvLoAvMLCq1GLOyc3HyCIkKidB7esLIKSpoA1gYmFpaqtLqwNgD6PLmwYDw8LmjGNnQAnn70TGwcXLwCwmJkFZVxijwa-NCinPIkmjmwiUIpZuZAA
[9]: /?p=JIWwhg5gpgBAylMAnAxgCwFAYMQ1JKAZy21wHEB7CiAGygwEsAzGhgOwGsAuGNAFz4AHQlwD0oum0IA6CFVpRpKCiFEBXQTQpgAJgCMAnmqQ0A-MZoBeAIoBVAKIAlAJoYdUJmDU0+PfkJFxAHcQ2Xk6JRVRQkRUNFM+PRBLBkJ0ADIARxsHFxJcADkwADcoJEYWdm43Dy8fPwFhMWjY9Gk2ErLI1RjkNo7SpFMgtDKoFPBoLLUygxynVxxcABEvEArWTi4az29fXkbAlr60aR019qg+Y7jhiYgs+bylmAAhdggNqoaA5pCg6R6D7dUQMSZEG7oUzFBhQIKWdx8MAMGjFABM6VShEshCBjzBEAsXDsCx2dX2-iawVCQLYEBBYIIhEh8WyJOepBgzjAbHcAA8vlsDr9xAYefyGeDmb1bkhBHwJgQYXD0hYnq53Lt6sKqaIxbyoHzJUyWQlDQr2YtObYpJowIRMMxNtVNeSfrq1LaaPbTsoeqJBGgKHwKMzLfkYAAFBh8sB6MAGQUu2p7d1HQQxuMJ43QaWtNCicMvSOGqA0YhO75k1M6o7-aSCUvlkEy9CF3LOUQRuAhlAcG2sEAMPhQHRJ7aumuUuuhQi9jiewfD0cg0ooENIAC0jOgomGFCQOnVEe5BnwufH1e10+aYoMO6ILfzCQMjcsm4AjOlA0h7eNLUAA&q=dogs
[8]: /?p=LIVwNgLglgtAKgJwIYDsDOYkQKYAIBmCA9gLa4CiKA5mFGgBYBQjAxLgOJFE3bMtsBlAA6o6TACbZ8ScBABcuehAhC0cgPTqIydJhwA6Klx76AxqXUB+DAF5sKAGQQwdtE+wAPCDYCKAVXIAJQBNByIhG21UDCxeVjYABSIECBAqEGw0XklpWQUlFTVNKN1Yw2MwbDMLaxd7JxchCHcvXwCQsIiSmJw+NgAxBHtTCSkZSHzlVQ0tHR6qo25K6pIrW3rnG0IW738g0PDIub04-g5sBBJURhzx+UUpotnok-KlqvNV2rtHTckdtr7TpHF6xPq4ABqUGwEBQSBImWyYzyD0KM26r0WJk+azqvxcADcoAC9h1DhiwfFcIEQGg0FBrrcUQVpsVjmUscscd8Ni4ECASe0Dl12b1WLgEkgREZwcJRAwbsiJqjWeoRNKiPo4QSLitcT8nABrVwONC7IXgpIpNIZLKK3LKllPdVIIxapA6hB6nm-Y1NU3m-bgwbDUYO+5OmYut3a3Xc9a+rYIAOAkLg9gXK4oe13SZozTRzWxr3xvFGmz-M2p4LgqEwuEIu1Mx2PKNS11Fj1xmoJ8tElOkmtUml0hnZ5sR1sF9sxrslntliDG-kDoVAA
[7]: /?p=HIUwzgLiAmAEAyBDArgOwMYAtYAUA2iqYAUMQMS4FGlkUAqAToWAVLANID2DIhAtAFFUAczwBLMJmLQQAMxR4IALlgB6APwAHALwBhTgCkA7pmHRhAL2HAAtgEFkAITp3HdxAEUcATQDWALTsIOwBVD2EACQBZb0d4djtdI11MdkcxfxCAZQB1RwAlRBtkYXQADTKcg38ASQARYCyBO2BvByzUXRrHAE4akEwIgwBPAA4QOzt0ThrhHHyGABZFxAjdDzsANg88AA8AVk27XZLdACZEOeGjOwA3Ou7fUYBxeHQPD1QxVwB2XYAjOz5Dy6ACOE0cCQMnAA8psBKCzjlOMNNvBJjYxBFdsI7OxFkZRhEauxhqDOIgAAyMKKOXzeIxidjeHIARlQ-mQdDEmxhWWA+wA1MJVphfP88FEsuxdpTJpphFkbLpnngcMN9Ld2NrkJpQQBmaBnZ4DRy456bGo1ABiMJqL04dh+nFx+Twdl8WWtDM2un8wkKP2QIRhACsDDVdIgahAxKgjPD9sIrfl4LsjD9UPBIo5+uwPJhgKSPKy8PlkFEQCVNAwBWIAGrwOreTA+H63OzefL14aORyAuzPRy7DwRIyyELsEKOAwGRuaOwCUN1FzDf50GHeeBREeguw1HoWIxnAQwgzPTg9Z7eQWcTA1OwAMlB2kwEAgmjASlUqlQRWQAB0jK+GIqhGKoWS3CAiggDQFA1DYlwgLAWS8AwWDSHICjKGoWjaBGOQmMISYKm4wySnYqDHMISTWp2UQlgYCT+MMZyskYEQCI4Py6N8zzDMIRgCGAdgWM8pgwkYzwicgzzAHY1oWIsdgRDsRh1JSnDIDYlIPr61r1po+SaOwvHWlxZQeHQHgKnYBg0VElE2KCHhynwUT+JwjgTDUXn1niD7utC3jQCEBg2HUISUoKOCyL4BjWrsKnvGcZS+JsBjdsCvj5CEwDWlEMX5HEdIGHKDxArsYARIlBjoHYdS+DcdTTAYAgstANiLPqdRjLIOBGNamBRDkobeFevgngw8A1Ky+Shr4wCcD8WSaAVwgQHUXDWjgjicPA8AhAJuzDKg9a7Ls9WOAItzNAwOTcisFhnD0shpYCeAMJslKIPklKsj0oLCIK3g-KGmBiN4whgIK-zkfYdiYOY1jkogdj7JoujCJs+SbHUPyhR4Ur+AIzzOiEFjWo4mAeCSOTQLsoyOVEzyhnRjhRJs9ZZJgwmYLojihhY112GAZR1GAui7Gc0BlGcfBiIgRj1us8DeFxjjeFavOYKMOTDAYMIgJoZoWKGdj-BE9V2KMtx4GAdQMD0SXeHIwwmnUNj-Ky-y+JgjhjvZHjeOLlKYN4qCgvs+rwBAmxgOwoLRgCwycBEFgGEdOQ7HUHgMGc3gQDC-zeJo0JGDU+RRDuwAQPWoBZLIDCgqySCIDg65gJwICggYjjPMI7BjuwUQWPAcVtAp1OjGAjibI5zweCEyBnJoBOsqpHgnFEBjdR4iA5BAwC8egUS3FkMLPHulItjCPz7L4rKc8tfCIFkughHbvgCMMPS6NaMcYRhHLIjd06BnhnDAM0KIOAaYRHyAYH4KBijL2QDTMQPRQxiBAOODS6BhCaU4AIYAD5dCUlDDCYQnAbDPGtOsGEZ0BAgH2I4eMyBZARFZCAVk0VEDeE4FEOENRx4WHWFEUM6AwBdTsBQ90YcfggGAIdSYz5Xzvk-N+VQmgCDoBACBd8IBUAAWmDYVQoxKSUlUPsCxcEUJQRgggFAGBsD4GYJheQyBFAqA0DoKInBgBGAVMAYQ8B7DNF7HUOwDBhCSRiEENok5gAeGePVTgUNvB4DwAITAeAZpeS4vADwPQ7A4N0PVOg3gcRRCEtAek5gBCjDsGUKIIR9iYBAOwRAclIacBCJMeESVDH0y9tmOonAzh2ByPqes3gwRZBqGUPpOQ8RGEcBM4w-dFw3GeDCfU-gQATAiHUWQIl-jWn+KCCAjgNhKjKWcd0jTfDsDEKMTgnAk6aEdEGPAmwfgGHgY4UEYkfgwlBAIRYwAzQKQPpgZ4XQfjWlDHuHAFhGnwBuGIGie52AGEwHZUEWRKQMAMB4MQIRQSgmeMgBgep-AcjZroIUIcCowjKFHUEfsWEuBCDUUMjpWg22QBLW4jhdBgFBP8SkwxhjEnzMMGw1obAWGQLPSk6BUBREWPWeu-pgChhBItYQor8jQA8EYYAYBNChh6EcQFEQfh8BAP6EI1oNqgmgBEGsyz3BKmqtwVSBhImTB6JSPsvhrQGH2FTE8Bh+G4rtBYW4rJHBgByg7BUugOicExkEAwoYZq7BCLoOgVRdi+EoTMXYOR2A0yMt3MQMJ0D5HQLIUMug8iKyyEYGEdBFh4FWjCaA8BfB4EwJ8mwLgcjLLOP4btfTbGgCMF+WAS0ICwC7gwKAcA4awG5DYWCMgPFeNwjoYkIQMyWGEGUVwUQ6gTLKLQxYuhoACBogydqDSSZxEmUlMZdhODsGEN4UMVFTACAEP8f4Rx8hQ3QGcTYoIkqiX3LEa9dRECxsSJSeZDVggaSyGAC8mhXb6ixnJRYZcpkMCiA+RAOI7LeHVIigwUR2GAZpbM5A7ABBlk0GUWQoIciUjwN4Og4jniuAIGUQSWRIHXQ8L4TQtDw0sXrGUaAlIehiG9qMSJswaiSzsAunBy6sjcC3bAHde6D1YU8ThHx2gz0XqsNesiwgcHgscO8Dmsyoi6BAI5PceAQlQ2uYEXYW1A2LhqDkRZdgsjUWALUOooIYv+HhA1RyphrT1WAGIYLdh4B0NxDCOUOA6DsH8G0VSdBUgeBsHaRAZxdDeHFf8PpLoJbozEOV7OCR0A4GtHQfwoxND1gMsIWQzxfB1H+NVcyeqjp6hyMITAvo6ACACKyCNv1iL5G7HgCI-03h2Ghs8fMCnhh2CAA
[6]: /?p=PTAEDEEsCcGcBdQDsD2SC0BjFBbHBTJRAG0iX1EllHgAsKAHYgQyRsnmIoAoATKpswCe+XpTZ0KojimigARsznNE8FAwCUAOgBQIUAGV4SxP2j5MnIaADuHWqAAGAYlABxaCgCuDR5QBmNPSggmxUoF5EHFy8ugbMOEwUADLMkZgOAAosSDp6YC7unj5+CCbUzKAA5sUMANxOzq4AokhVZPilxtDwFQpe8GphSLCQvBQcuvoAgsTEoLD4g2RVFeag6vCQaMzEADSg+AAemPgMiP6yTuP+acTwjrqubgBKAPIAqpl5TaAAQh8ACqAt4AOXyoAA6vQ2I54NAvJ0DpIFMREdVav1BmgFgBrSAMah0cLyAZDWwwjYMQgrUC7eakJC42C6Y6YNHjABcNAR+Dy+g+L2SASCFAAjojoNYyAwBqBaMw+gA3XaIrROACKH2aLwAmn5wuZBKcxHY6KLQCq0RQUIEURL8FLxLL4LpIP4HVLubRBoTOSBjgkklpsDgAPxigC8Wp1uv5YEFwvdFs91it6PClUZuLd-mz3t9sH9wEDiS4Idw8dAiZF9sladVE2oAGlZPhWDRjq6dDkqgB9XEoAvwP0Bo5B8uhquA4I3O7wA42SkMcxK7ZeaiJ6j8MSoRA4FQZKZgZJoKrVoXUA-WS7EMTMTCeWDUMjjIiiUDYKJILwqbZsRl8BZHQ5y8e5h1HEtxzLfAKxwPIIXiAgMW8BgdF+AFgTBPs-hA-BbjA+AIKLMcJ1gqcqwAEXdfxHUIRAalQ9D3HeL4cJ+VxMJBUF2NA8D5ULYtS2DUMgA
[5]: /?p=JIWwhg5gpgBAylMAnAxgCwFAYMQ1JKAZy21wHEB7CiAGygwEsAzGhgOwGsAuGNAFz4AHQlwD0oum0IA6CFVpRpKCiFEBXQTQpgAJgCMAnmqQ0A-MZoBeAIoBVAKIAlAJoYdUJmDU0+PfkJFxAHcQ2Xk6JRVRQkRUNFM+PRBLBkJ0ADIARxsHFxJcADkwADcoJEYWdm43Dy8fPwFhMWjY9Gk2ErLI1RjkNo7SpFMgtDKoFPBoLLUygxynVxxcABEvEArWTi4az29fXkbAlr60aR019qg+Y7jhiYgs+bylmAAhdggNqoaA5pCg6R6D7dUQMSZEG7oUzFBhQIKWdx8MAMGjFABM6VShEshCBjzBEAsXDsCx2dX2-iawVCQLYEBBYIIhEh8WyJOepBgzjAbHcAA8vlsDr9xAYefyGeDmb1bkhBHwJgQYXD0hYnq53Lt6sKqaIxbyoHzJUyWQlDQr2YtObYpJowIRMMxNtVNeSfrq1LaaPbTsoeqJBGgKHwKMzLfkYAAFBh8sB6MAGQUu2p7d1HQQxuMJ43QaWtNCicMvSOGqA0YhO75k1M6o7-aSCUvlkEy9CF3LOUQRuAhlAcG2sEAMPhQHRJ7aumuUuuhQi9jiewfD0cg0ooENIAC0jOgomGFCQOnVEe5BnwufH1e10+aYoMO6ILfzCQMjcsm4AjOlA0h7eNLUAA&q=https://placekitten.com/800/500
[4]: /?p=HIUw7gzgXABMD2MBiB5AsigUJgxHcEMAQtjngBIDGA1gE4DqIARpgCYgBmAhgK4A2AF1gALAQIAO0APRThYAHR9OAgJY8AtvMrx1U0ngCiAOwDmXViZAC2nXoJFjJUGWFfyQp85YFade3HigkER8PLQ23PxCMKIS0lKuCkYETKG0vrpAA
[3]: /?p=HIUw7gzgXABAYgeQLIIFCoMQ1JGBBdDLAEQEsBzc1AExADMBDAVwBsAXWACzbYAdoA9ALAiAdNQrlRAYwD2AWwGEseCAGsYACWA16zdlx68oQzmFEt6bUk3kyFAjAIbrlMAMqdZYLTtqNWDhhuPhMBMwsrGzs5RScILzAgA
[2]: /?p=MoNwpgNgLmAEAyBDArgOwMYAtYAUKNQGcAoYgYllEhlLIoBEBLQ9AewCcATYxgMwEdkYdgE8AXMU5heKaGNiYoUAA6ExAenWdmbLgDo2AW3VYCqSIXUAWAKwB2AJwBGAEwAGO3ZeeAHDfsAbFbqtBQASmCc2lA8AkKi8ooqapoA7ul67JHRBqzG7OqE4NBgAFaWhGCI7FjqAPz8ALwAigCqAKJhAJqS0rJQiUqqGurpqZnZjFC5+YXFMOXq5qkh5BTAUIjoANYA8uDsvBCsqb0yyHIKQymFmzusB0cnM4VVNZgNjQCkNgBCRdQwNspj96ABqH7-eZgUFgtqdHprWAAaSmsHorHQJDAAA90BBkFJ5FB2EJYoJhOIzv1BskRsDpgCSnopCAtJjLIxUCTWJxkOgoIxWKhQpRoeiOcRcfjCWBiaSwOT4lSpOdLklhpomTAWWA2ZwOUA
[1]: /?p=CoJwhgdgzgNmAuBTABAaQPYkZAtAUQgHMYBLKACwChKBiZUSWBRamugcXXWJZIDNSEANYAuSnCIB9IehHJy8eAAcoIgPRr44aHCQA6Qlx56AxugC2agPywAvDIBk8GLcQQniAB7xbARQCqeABKAJoO6Eq2Woy6LAAmiHxgAK4w8HIKyqoa0TrMBkYwiKYW1nZuTi6OSN5+gaHhkblMSKx0AApgSmCGlPyCovKKKupq3d2GehBgAG6IIFOI8GoA7ogARlAkSFYw6CZgRa7uUOjJICaItinw6E5gIIRLxw7nLgHBIeKQhNKyQ1lRuMeugprN5iVLDYhPY7vAYRVyBBbAAGBxQHwfUKUBJJVLpAEjDTAybTOYLMxQqAI9zw2EOJGo9GY+ohIA&q=https://namu.wiki/w/Svelte
