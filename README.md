# GRSize
A simple browser extension that adds a repository size breakdown to the GitHub sidebar, so you have a better idea of how much you're about to clone.

| Light                                     | Dark                                   |
| ----------------------------------------- | -------------------------------------- |
| ![light theme example](example_light.png) | ![dark mode example](example_dark.png) |

## Installation
[![Moailla Add-on Badge](https://blog.mozilla.org/addons/files/2020/04/get-the-addon-fx-apr-2020.svg)](https://addons.mozilla.org/en-US/firefox/addon/grsize/)


## Size accuracy
The numbers come directly from GitHub's API. Expect 10-20% increase in actual disk usage due to filesystem block allocation and Git metadata.

## Privacy
The extension does not collect any data. It communicates directly with `api.github.com`, and all information stays within your browser.

## Attributions
- [Cool icons](https://www.flaticon.com/free-icons/cool) created by BZZRINCANTATION - Flaticon
- [Pico CSS](https://picocss.com/)
