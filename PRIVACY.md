# Privacy

Sokoban Web is a static browser game. It has no application server or user accounts.

The game stores the following data in your browser's `localStorage`:

- Theme preference under `sokoban-theme`
- Saved game state under keys beginning with `sokoban:v1:`

The selected level is also placed in the page URL so it can be bookmarked or shared. The game's own code does not send this data to the project maintainer; the Google services below do receive the page URL, including the selected level. You can remove stored data at any time through your browser's site-data controls.

The deployed site also loads two Google services. Each can be turned off in [`site.config.json`](site.config.json):

- **Google Analytics** measures visits. The [shared script](https://doctorlai.github.io/ga.js) from `doctorlai.github.io` loads Google Tag Manager from `www.googletagmanager.com` on HTTPS pages.
- **Google AdSense** shows ads using Google's script from `pagead2.googlesyndication.com`.

Google may receive your IP address, browser and device details, and the page URL. It may use cookies or similar technologies to measure visits and to deliver, measure, and personalize ads, subject to applicable consent choices. See [how Google uses information from sites or apps that use its services](https://policies.google.com/technologies/partner-sites), [Google's advertising privacy information](https://policies.google.com/technologies/ads), and the [Google Privacy Policy](https://policies.google.com/privacy).

Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and other sites on the Internet. To opt out:

- **Personalized Google ads:** turn them off in [Ads Settings](https://adssettings.google.com/).
- **Personalized ads from other vendors:** opt out at [aboutads.info](https://www.aboutads.info/choices/) or, in Europe, [youronlinechoices.eu](https://www.youronlinechoices.eu/).
- **Google Analytics:** install the [opt-out browser add-on](https://tools.google.com/dlpage/gaoptout).

Links to GitHub and donation providers leave the application and are governed by those services' privacy policies. GitHub Pages may process standard request metadata as described in GitHub's own privacy statement.

Privacy questions can be submitted through the project's [issue tracker](https://github.com/doctorlai/sokoban-web/issues), without including sensitive personal information.
