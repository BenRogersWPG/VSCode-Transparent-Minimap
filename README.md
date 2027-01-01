# Transparent Minimap

This extension makes your VS Code minimap transparent. You can adjust the level of transparency using the extension settings and even make your minimap a different color if you wish.

![Animation demonstrating the VSCode transparent minimap fading as its opacity decreases, showing code behind](https://raw.githubusercontent.com/BenRogersWPG/VSCode-Transparent-Minimap/master/images/Transparent-Minimap.gif)

## Features ✨

- Turns your minimap transparent out-of-the-box
- Gives you more horizontal space when coding, as the code displays behind the minimap (*excellent for vertical monitors or smaller screens*)
- Adjust minimap transparency or minimap color
- Runs on Visual Studio Code for the Web (vscode.dev)
- Walkthrough to help you get started using the extension
- Keyboard shortcut to refresh minimap settings <kbd>Alt</kbd>+<kbd>M</kbd>
- Control minimap shadow border transparency as well
- Lots of extension settings for your own customizations

## How To Use 👇

*I have coded a walkthrough for this extension. It will display when you first install the extension, and will walk you through a quick initial setup to get your minimap as you like it. (access it anytime by running `Get Started: Open Walkthrough` from the Command Palette)*

## Extension Settings ⚙️

### `TransparentMinimap.transparencyLevel`

Transparency level / opacity of the minimap.
`00` is full transparent, `88` would be half-transparent and colored, `FF` would be no transparency and full color.
Remember to run the `Refresh Minimap Transparency Settings` command to apply the changes

### `TransparentMinimap.minimapColor`

Color of the minimap.
For example, `000000` is no color, `FF0000` would be fully red, `111111` would be dark grey

![Animation of the transparent VS Code minimap cycling through changing colors from blue to green then red](https://raw.githubusercontent.com/BenRogersWPG/VSCode-Transparent-Minimap/master/images/Transparent-Minimap-Color.gif)

**NOTE** *In order for you to theme your minimap with a custom color, the transparency level cannot be `00`. Try setting your transparency level to about `88` and play around with the values to achieve your desired color.*

### `TransparentMinimap.enableTransparentMinimap`

Enable the extension to change the minimap to be transparent.

### `TransparentMinimap.settingsScope`

Controls where `workbench.colorCustomizations` entries for the minimap are written (`global` or `workspace`). Defaults to `global` (User settings) so `.vscode/settings.json` is not created in every workspace unless you explicitly set this to `workspace` or define workspace-level `TransparentMinimap.*` overrides.

## Future To-dos and Development Ideas 📝

- Introduce localization and/or translation to add extension in more languages
- Add a user setting to color minimap shadow border or remove it entirely
- Update extension logo to look better on light themes
- Improve project animations and add screenshots

> ➕ Have a suggestion for a feature you'd like me to improve? [Submit a feature request on the Repo's Issues page](https://github.com/BenRogersWPG/VSCode-Transparent-Minimap/issues)!

## Completed To-dos ✔️

- ~~Add some descriptions that *you need to select a somewhat opaque transparency in order to colorize (theme) your minimap*~~
- ~~Audit 'when' clauses in package.json in response to upcoming changes noted in VS Code v1.76.~~
- ~~Allow user to quickly turn on/off minimap transparency using extension setting checkbox~~
- ~~Analyze code performance to find potential refactoring or optimization opportunities~~
- ~~Consider removing extension walkthrough, as it works out-of-the-box~~
- ~~Add button on "minimap settings reverted" information message~~
- ~~Consider adding a command to prevent need to restart VS Code~~
- ~~Warn user if minimap is disabled when first installing extension~~
- ~~Add keyboard shortcut to refresh minimap setting changes~~
- ~~Test oldest supported version of VS Code for compatibility~~
- ~~Switch keybinding in documentation to use uppercase <kbd>M</kbd>~~
- ~~Create and add social preview image to GitHub project~~
- ~~Make minimap shadow border also transparent~~
- ~~Create discussion board for project on GitHub~~
- ~~Convert images and GIFs to smaller size~~
- ~~Add GIFs to demo the extension usage~~
- ~~Add subheadings to extension settings~~
- ~~Test on different operating systems~~
- ~~Make a better extension icon~~
- ~~Test having minimap on left~~
- ~~Write more tests~~

## Requirements 📦

- Visual Studio Code / Visual Studio Code for the Web running on any operating system
- Will work with Visual Studio Code 1.120.0 or later (more recent)

## Known Issues 🐛

- Minimap needs to be set to display on the right (*VS Code default*)

## Sponsor This Project ❤️

I spend a lot of time maintaining and enhancing this extension. If you'd like to help me out with this project, please visit [my GitHub Sponsor page](https://github.com/sponsors/BenRogersWPG/) to learn more.

*One of the reward levels of being a sponsor is that your name will even show up on this very README page!*

## Release Notes 🆕

See [CHANGELOG](https://github.com/BenRogersWPG/VSCode-Transparent-Minimap/blob/master/CHANGELOG.md) file.

## Software Details 💿

* **Author:** Ben Rogers
* **Date Published:** 9/30/2022, 11:25:56 AM
* **Publisher:** Ben Rogers
* **Software Version:** 3.6.16
* **Last Updated:** 12/30/2026, 7:16:00 AM
* **Average Rating:** 4.0
* **Rating Count:** 2
* **Category:** DeveloperApplication
* **Unique Identifier:** BenRogersWPG.transparent-minimap
* **Install URL:** [https://marketplace.visualstudio.com/items?itemName=BenRogersWPG.transparent-minimap](https://marketplace.visualstudio.com/items?itemName=BenRogersWPG.transparent-minimap)
* **Project URL:** [https://github.com/BenRogersWPG/VSCode-Transparent-Minimap](https://github.com/BenRogersWPG/VSCode-Transparent-Minimap)
* **Pages URL:** [https://benrogerswpg.github.io/VSCode-Transparent-Minimap/](https://benrogerswpg.github.io/VSCode-Transparent-Minimap/)
* [![marketplace rating](https://img.shields.io/badge/dynamic/regex?url=https%3A%2F%2Fraw.githubusercontent.com%2FBenRogersWPG%2FVSCode-Transparent-Minimap%2Fmaster%2FREADME.md&search=Average%20Rating%3A%5C*%5C*%20(%5B%5Cd.%5D%2B)&replace=%241&label=Marketplace%20rating)](https://marketplace.visualstudio.com/items?itemName=BenRogersWPG.transparent-minimap&ssr=false#review-details)
* [![code checks](https://img.shields.io/github/check-runs/BenRogersWPG/VSCode-Transparent-Minimap/master)](https://github.com/BenRogersWPG/VSCode-Transparent-Minimap)

<!-- JSON-LD markup generated by Google Structured Data Markup Helper. -->
<details>
<summary>Structured data (JSON-LD)</summary>
<script type="application/ld+json">
{
  "@context": "http://schema.org",
  "@type": "SoftwareApplication",
  "name": "Transparent Minimap",
  "image": "https://benrogerswpg.github.io/VSCode-Transparent-Minimap/images/Transparent-Minimap.gif",
  "url": "https://github.com/BenRogersWPG/VSCode-Transparent-Minimap",
  "author": {
    "@type": "Person",
    "name": "Ben Rogers"
  },
  "datePublished": "2022-09-30T11:25:56",
  "publisher": {
    "@type": "Organization",
    "name": "Ben Rogers"
  },
  "offers": {
  "@type": "Offer",
  "price": 0
},
  "applicationCategory": "DeveloperApplication",
  "downloadUrl": "https://marketplace.visualstudio.com/items?itemName=BenRogersWPG.transparent-minimap",
  "operatingSystem": "Visual Studio Code",
  "requirements": "1.120.0 or later",
  "screenshot": "https://benrogerswpg.github.io/VSCode-Transparent-Minimap/images/Transparent-Minimap.gif",
  "softwareVersion": "3.6.16",
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.0",
    "ratingCount": "2"
  }
}
</script>
</details>
